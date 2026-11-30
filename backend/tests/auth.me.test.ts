import request from 'supertest';
import app from '../app';
import {userRepository} from '../api/repositories/user.repository';
import {adminRepository} from '../api/repositories/admin.repository';
import {FACULTY_ID, STUDENT_ID, tokenFor} from './helpers';

jest.mock('../api/repositories/user.repository', () => ({
  userRepository: {findById: jest.fn()}
}));
jest.mock('../api/repositories/admin.repository', () => ({
  adminRepository: {findById: jest.fn()}
}));

const users = jest.mocked(userRepository);
const admins = jest.mocked(adminRepository);

beforeEach(() => jest.resetAllMocks());

describe('GET /api/auth/me', () => {
  it('returns firstName, lastName, email for a student token', async () => {
    users.findById.mockResolvedValue({firstName: 'Juan', lastName: 'Dela Cruz', email: 'juan@example.com'} as never);
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${tokenFor('user')}`);
    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({
      id: STUDENT_ID,
      type: 'user',
      firstName: 'Juan',
      lastName: 'Dela Cruz',
      email: 'juan@example.com'
    });
  });

  it('returns profile fields for a faculty token', async () => {
    admins.findById.mockResolvedValue({firstName: 'Ana', lastName: 'Santos', email: 'ana@school.edu'} as never);
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${tokenFor('admin')}`);
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({id: FACULTY_ID, type: 'admin', firstName: 'Ana'});
  });

  it('deleted account → 401', async () => {
    users.findById.mockResolvedValue(null);
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${tokenFor('user')}`);
    expect(res.status).toBe(401);
  });
});
