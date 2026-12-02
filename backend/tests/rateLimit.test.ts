import request from 'supertest';
import app from '../app';
import {authService} from '../api/services/auth.service';
import {ApiError} from '../api/utils/error';
import {ErrorCodes} from '../api/constants/errorCodes';
import {csrf} from './helpers';

jest.mock('../api/services/auth.service', () => ({
  authService: {login: jest.fn(), forgotPassword: jest.fn()}
}));

const auth = jest.mocked(authService);

function login(email: string, ip = '203.0.113.7') {
  const c = csrf();
  return request(app)
    .post('/api/auth/login')
    .set('Cookie', c.cookie)
    .set('x-csrf-token', c.header)
    .set('x-real-ip', ip)
    .send({email, password: 'Secret1!'});
}

function failLogins() {
  auth.login.mockRejectedValue(new ApiError(401, ErrorCodes.INVALID_CREDENTIALS, 'Invalid email or password'));
}

describe('sign-in rate limit', () => {
  it('successful sign-ins are not counted', async () => {
    auth.login.mockResolvedValue({
      accessToken: 'a',
      refreshToken: 'r',
      user: {_id: 'u1', email: 'ok@example.com'},
      userType: 'user'
    } as never);
    for (let i = 0; i < 12; i++) {
      const res = await login('ok@example.com');
      expect(res.status).toBe(200);
    }
  });

  it('blocks after 10 failed attempts for the same email, with a wait time in the message', async () => {
    failLogins();
    for (let i = 0; i < 10; i++) {
      expect((await login('victim@example.com')).status).toBe(401);
    }
    const blocked = await login('victim@example.com');
    expect(blocked.status).toBe(429);
    expect(blocked.body.code).toBe('RATE_LIMIT_EXCEEDED');
    expect(blocked.body.message).toMatch(/15 minutes/);
  });

  it('failed attempts on one email do not block a different email from the same network', async () => {
    failLogins();
    for (let i = 0; i < 11; i++) await login('someone-else@example.com');
    expect((await login('other-student@example.com')).status).toBe(401);
  });
});

describe('email code rate limit', () => {
  it('is counted separately from sign-in', async () => {
    failLogins();
    for (let i = 0; i < 11; i++) await login('shared@example.com');
    auth.forgotPassword.mockResolvedValue(undefined as never);
    const c = csrf();
    const res = await request(app)
      .post('/api/auth/forgot-password')
      .set('Cookie', c.cookie)
      .set('x-csrf-token', c.header)
      .set('x-real-ip', '203.0.113.7')
      .send({email: 'shared@example.com'});
    expect(res.status).not.toBe(429);
  });
});
