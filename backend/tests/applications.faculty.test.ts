import request from 'supertest';
import app from '../app';
import {applicationRepository} from '../api/repositories/application.repository';
import {emailService} from '../api/services/email.service';
import {decisionLetterEmailTemplate} from '../api/templates/decisionLetterEmail';
import {PROGRAMS, STATUSES} from '../api/constants/enrollment';
import {csrf, tokenFor} from './helpers';

jest.mock('../api/repositories/application.repository', () => ({
  applicationRepository: {
    findById: jest.fn(),
    list: jest.fn(),
    count: jest.fn(),
    countByProgramAndStatus: jest.fn(),
    decide: jest.fn(),
    setLetterSent: jest.fn()
  }
}));
jest.mock('../api/services/email.service', () => ({
  emailService: {sendEmail: jest.fn()}
}));

const apps = jest.mocked(applicationRepository);
const email = jest.mocked(emailService);

const APP_ID = '64b0000000000000000000a1';

function faculty(method: 'get' | 'patch' | 'post', url: string) {
  const c = csrf();
  return request(app)
    [method](url)
    .set('Authorization', `Bearer ${tokenFor('admin')}`)
    .set('Cookie', c.cookie)
    .set('x-csrf-token', c.header);
}

function decided(overrides: Record<string, unknown> = {}) {
  return {
    id: APP_ID,
    email: 'juan@example.com',
    firstName: 'Juan',
    lastName: 'Dela Cruz',
    program: 'BSIT',
    status: 'qualified',
    remarks: undefined,
    letterSent: false,
    toJSON() {
      return {...this};
    },
    ...overrides
  };
}

beforeEach(() => jest.resetAllMocks());

describe('faculty access', () => {
  it('student token on GET /api/applications/stats → 403', async () => {
    const res = await request(app)
      .get('/api/applications/stats')
      .set('Authorization', `Bearer ${tokenFor('user')}`);
    expect(res.status).toBe(403);
  });
});

describe('GET /api/applications/stats', () => {
  it('returns per-program status breakdown and status totals, zero-filled', async () => {
    const zero = {pending: 0, qualified: 0, not_qualified: 0};
    apps.countByProgramAndStatus.mockResolvedValue(
      Object.fromEntries(
        PROGRAMS.map(p => [p, p === 'BSIT' ? {pending: 2, qualified: 1, not_qualified: 0} : p === 'BSCS' ? {...zero, not_qualified: 1} : zero])
      ) as never
    );
    const res = await faculty('get', '/api/applications/stats');
    expect(res.status).toBe(200);
    expect(res.body.stats.total).toBe(4);
    expect(res.body.stats.byStatus).toEqual({pending: 2, qualified: 1, not_qualified: 1});
    expect(Object.keys(res.body.stats.byStatus)).toEqual([...STATUSES]);
    expect(Object.keys(res.body.stats.byProgram)).toEqual([...PROGRAMS]);
    expect(res.body.stats.byProgram.BSIT).toEqual({pending: 2, qualified: 1, not_qualified: 0});
    expect(res.body.stats.byProgram.Accounting).toEqual(zero);
  });
});

describe('GET /api/applications', () => {
  it('passes status/program/search and page 2 → skip 10', async () => {
    apps.list.mockResolvedValue([] as never);
    apps.count.mockResolvedValue(11);
    const res = await faculty(
      'get',
      '/api/applications?status=pending&program=BSIT&search=juan&page=2'
    );
    expect(res.status).toBe(200);
    expect(apps.list).toHaveBeenCalledWith({status: 'pending', program: 'BSIT', search: 'juan'}, 10, 10);
    expect(res.body).toEqual({items: [], total: 11, page: 2, pageSize: 10});
  });

  it('invalid status query → 400 VALIDATION_ERROR', async () => {
    const res = await faculty('get', '/api/applications?status=nope');
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });
});

describe('PATCH /api/applications/:id/decision', () => {
  it('qualified → 200, emails the applicant once, letterSent true', async () => {
    apps.decide.mockResolvedValue(decided() as never);
    const res = await faculty('patch', `/api/applications/${APP_ID}/decision`).send({status: 'qualified'});
    expect(res.status).toBe(200);
    expect(email.sendEmail).toHaveBeenCalledTimes(1);
    expect(email.sendEmail.mock.calls[0][0].to).toBe('juan@example.com');
    expect(apps.setLetterSent).toHaveBeenCalledWith(APP_ID, true);
    expect(res.body.application.letterSent).toBe(true);
  });

  it('not_qualified without remarks → 400', async () => {
    const res = await faculty('patch', `/api/applications/${APP_ID}/decision`).send({status: 'not_qualified'});
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Remarks are required when not qualified');
  });

  it('already decided → 409 APPLICATION_NOT_PENDING', async () => {
    apps.decide.mockResolvedValue(null);
    apps.findById.mockResolvedValue(decided() as never);
    const res = await faculty('patch', `/api/applications/${APP_ID}/decision`).send({status: 'qualified'});
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('APPLICATION_NOT_PENDING');
  });

  it('email failure → 200, decision kept, letterSent false', async () => {
    apps.decide.mockResolvedValue(decided() as never);
    email.sendEmail.mockRejectedValue(new Error('smtp down'));
    const res = await faculty('patch', `/api/applications/${APP_ID}/decision`).send({status: 'qualified'});
    expect(res.status).toBe(200);
    expect(res.body.application.status).toBe('qualified');
    expect(res.body.application.letterSent).toBe(false);
  });
});

describe('POST /api/applications/:id/letter', () => {
  it('letter already sent → can be sent again (200, emailed once more)', async () => {
    apps.findById.mockResolvedValue(decided({letterSent: true}) as never);
    const res = await faculty('post', `/api/applications/${APP_ID}/letter`);
    expect(res.status).toBe(200);
    expect(email.sendEmail).toHaveBeenCalledTimes(1);
    expect(res.body.application.letterSent).toBe(true);
  });

  it('pending application → 409 APPLICATION_NOT_PENDING (no letter before a decision)', async () => {
    apps.findById.mockResolvedValue(decided({status: 'pending'}) as never);
    const res = await faculty('post', `/api/applications/${APP_ID}/letter`);
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('APPLICATION_NOT_PENDING');
    expect(email.sendEmail).not.toHaveBeenCalled();
  });

  it('resend after failure → 200 letterSent true', async () => {
    apps.findById.mockResolvedValue(decided() as never);
    const res = await faculty('post', `/api/applications/${APP_ID}/letter`);
    expect(res.status).toBe(200);
    expect(res.body.application.letterSent).toBe(true);
  });
});

describe('decisionLetterEmailTemplate', () => {
  it('escapes HTML in remarks', () => {
    const {html} = decisionLetterEmailTemplate({
      firstName: 'Juan',
      lastName: 'Dela Cruz',
      program: 'BSIT',
      status: 'not_qualified',
      remarks: '<script>x</script>'
    });
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
  });
});
