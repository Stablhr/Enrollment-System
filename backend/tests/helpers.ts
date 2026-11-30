import jwt from 'jsonwebtoken';
import {env} from '../api/config/env';
import {CSRF_COOKIE} from '../api/constants/cookies';

export const STUDENT_ID = '64b000000000000000000001';
export const OTHER_STUDENT_ID = '64b000000000000000000002';
export const FACULTY_ID = '64b0000000000000000000aa';

export function tokenFor(type: 'user' | 'admin', userId = type === 'user' ? STUDENT_ID : FACULTY_ID) {
  return jwt.sign({userId, type}, env.JWT_SECRET, {expiresIn: '15m'});
}

export function csrf() {
  const token = 'test-csrf-token';
  return {cookie: `${CSRF_COOKIE}=${token}`, header: token};
}
