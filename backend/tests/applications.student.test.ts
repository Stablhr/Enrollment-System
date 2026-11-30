import request from 'supertest';
import app from '../app';
import {applicationRepository} from '../api/repositories/application.repository';
import {applicationFileRepository} from '../api/repositories/applicationFile.repository';
import {userRepository} from '../api/repositories/user.repository';
import {DOCUMENT_KINDS} from '../api/constants/enrollment';
import {OTHER_STUDENT_ID, STUDENT_ID, csrf, tokenFor} from './helpers';

jest.mock('../api/repositories/application.repository', () => ({
  applicationRepository: {
    create: jest.fn(),
    findById: jest.fn(),
    findActiveByStudent: jest.fn(),
    listByStudent: jest.fn(),
    deletePendingByStudent: jest.fn()
  }
}));
jest.mock('../api/repositories/applicationFile.repository', () => ({
  applicationFileRepository: {
    createMany: jest.fn(),
    findById: jest.fn(),
    deleteMany: jest.fn()
  }
}));
jest.mock('../api/repositories/user.repository', () => ({
  userRepository: {findById: jest.fn()}
}));
jest.mock('../api/services/email.service', () => ({
  emailService: {sendEmail: jest.fn()}
}));

const apps = jest.mocked(applicationRepository);
const files = jest.mocked(applicationFileRepository);
const users = jest.mocked(userRepository);

const APP_ID = '64b0000000000000000000a1';
const FILE_ID = '64b0000000000000000000f1';

const fields: Record<string, string> = {
  program: 'BSIT',
  firstName: 'Juan',
  lastName: 'Dela Cruz',
  birthDate: '2006-05-01',
  sex: 'male',
  address: '123 Rizal St, Manila',
  contactNumber: '09123456789',
  previousSchool: 'Manila Science High School',
  yearGraduated: '2024',
  generalAverage: '90'
};

const PDF = Buffer.from('%PDF-1.4 test');

function submit(opts: {
  token?: string;
  overrides?: Record<string, string>;
  skip?: string;
  attach?: (r: request.Test) => request.Test;
} = {}) {
  const c = csrf();
  let r = request(app)
    .post('/api/applications')
    .set('Authorization', `Bearer ${opts.token ?? tokenFor('user')}`)
    .set('Cookie', c.cookie)
    .set('x-csrf-token', c.header);
  for (const [k, v] of Object.entries({...fields, ...opts.overrides})) r = r.field(k, v);
  for (const kind of DOCUMENT_KINDS) {
    if (kind === opts.skip) continue;
    r = r.attach(kind, PDF, {filename: `${kind}.pdf`, contentType: 'application/pdf'});
  }
  return opts.attach ? opts.attach(r) : r;
}

function storedApp(overrides: Record<string, unknown> = {}) {
  return {
    id: APP_ID,
    student: {toString: () => STUDENT_ID},
    status: 'pending',
    documents: [{kind: 'photo', file: {toString: () => FILE_ID}, originalName: 'photo.png', mimeType: 'image/png', size: 3}],
    ...overrides
  };
}

beforeEach(() => {
  jest.resetAllMocks();
  users.findById.mockResolvedValue({email: 'juan@example.com'} as never);
  files.createMany.mockImplementation(async (list: unknown[]) =>
    list.map((_, i) => ({_id: `64b0000000000000000000c${i}`})) as never
  );
  apps.create.mockImplementation(async (data: unknown) => ({id: APP_ID, ...(data as object)}) as never);
});

describe('POST /api/applications', () => {
  it('faculty token → 403', async () => {
    const res = await submit({token: tokenFor('admin')});
    expect(res.status).toBe(403);
  });

  it('valid fields and 4 files → 201 and stores 4 files', async () => {
    const res = await submit();
    expect(res.status).toBe(201);
    expect(files.createMany).toHaveBeenCalledTimes(1);
    expect(files.createMany.mock.calls[0][0]).toHaveLength(4);
    expect(apps.create).toHaveBeenCalledWith(
      expect.objectContaining({email: 'juan@example.com', generalAverage: 90, program: 'BSIT'})
    );
  });

  it('active application exists → 409 APPLICATION_EXISTS', async () => {
    apps.findActiveByStudent.mockResolvedValue(storedApp() as never);
    const res = await submit();
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('APPLICATION_EXISTS');
    expect(files.createMany).not.toHaveBeenCalled();
  });

  it('concurrent submit hits the unique index → 409 APPLICATION_EXISTS and its files are removed', async () => {
    apps.create.mockRejectedValue(Object.assign(new Error('E11000 duplicate key'), {code: 11000}));
    const res = await submit();
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('APPLICATION_EXISTS');
    expect(files.deleteMany).toHaveBeenCalledTimes(1);
  });

  it('missing photo → 400 "All four documents are required"', async () => {
    const res = await submit({skip: 'photo'});
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('All four documents are required');
  });

  it('file over 1 MB → 400 FILE_TOO_LARGE', async () => {
    const res = await submit({
      skip: 'photo',
      attach: r => r.attach('photo', Buffer.alloc(1024 * 1024 + 1), {filename: 'big.png', contentType: 'image/png'})
    });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('FILE_TOO_LARGE');
  });

  it('.txt file → 400 INVALID_FILE', async () => {
    const res = await submit({
      skip: 'photo',
      attach: r => r.attach('photo', Buffer.from('hi'), {filename: 'a.txt', contentType: 'text/plain'})
    });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('INVALID_FILE');
  });

  it("generalAverage '70' → 400 VALIDATION_ERROR", async () => {
    const res = await submit({overrides: {generalAverage: '70'}});
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });
});

describe('GET /api/applications/me', () => {
  it("returns the student's applications", async () => {
    apps.listByStudent.mockResolvedValue([storedApp()] as never);
    const res = await request(app)
      .get('/api/applications/me')
      .set('Authorization', `Bearer ${tokenFor('user')}`);
    expect(res.status).toBe(200);
    expect(res.body.applications).toHaveLength(1);
    expect(apps.listByStudent).toHaveBeenCalledWith(STUDENT_ID);
  });
});

describe('DELETE /api/applications/:id', () => {
  function withdraw() {
    const c = csrf();
    return request(app)
      .delete(`/api/applications/${APP_ID}`)
      .set('Authorization', `Bearer ${tokenFor('user')}`)
      .set('Cookie', c.cookie)
      .set('x-csrf-token', c.header);
  }

  it('withdraw own pending application → 200 and files deleted', async () => {
    apps.deletePendingByStudent.mockResolvedValue(storedApp() as never);
    const res = await withdraw();
    expect(res.status).toBe(200);
    expect(files.deleteMany).toHaveBeenCalledWith([FILE_ID]);
  });

  it('withdraw decided application → 409 APPLICATION_NOT_PENDING', async () => {
    apps.deletePendingByStudent.mockResolvedValue(null);
    apps.findById.mockResolvedValue(storedApp({status: 'qualified'}) as never);
    const res = await withdraw();
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('APPLICATION_NOT_PENDING');
  });
});

describe('GET /api/applications/:id/files/:fileId', () => {
  it('malformed ids → 404 APPLICATION_NOT_FOUND', async () => {
    const res = await request(app)
      .get('/api/applications/abc/files/def')
      .set('Authorization', `Bearer ${tokenFor('user')}`);
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('APPLICATION_NOT_FOUND');
  });

  it("student requesting another student's file → 404", async () => {
    apps.findById.mockResolvedValue(storedApp() as never);
    const res = await request(app)
      .get(`/api/applications/${APP_ID}/files/${FILE_ID}`)
      .set('Authorization', `Bearer ${tokenFor('user', OTHER_STUDENT_ID)}`);
    expect(res.status).toBe(404);
  });

  it('faculty requesting a file → 200 with its Content-Type', async () => {
    apps.findById.mockResolvedValue(storedApp() as never);
    files.findById.mockResolvedValue({data: Buffer.from('png'), mimeType: 'image/png'} as never);
    const res = await request(app)
      .get(`/api/applications/${APP_ID}/files/${FILE_ID}`)
      .set('Authorization', `Bearer ${tokenFor('admin')}`);
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toBe('image/png');
  });
});
