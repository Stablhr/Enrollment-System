import {httpClient} from '../lib/httpClient';
import type {Me} from '../lib/types';

export type RegisterRequest = {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  password: string;
};

type Message = {message: string};

export async function registerStudent(data: RegisterRequest) {
  return (await httpClient.post<{id: string; email: string}>('/auth/register', data)).data;
}

export async function verifyEmail(params: {email: string; code: string}) {
  return (await httpClient.post<Message>('/auth/verify', params)).data;
}

export async function resendVerificationCode(params: {email: string}) {
  return (await httpClient.post<Message>('/auth/resend-verification', params)).data;
}

export async function login(params: {email: string; password: string}) {
  return (await httpClient.post('/auth/login', params)).data;
}

export async function logout() {
  return (await httpClient.post<Message>('/auth/logout')).data;
}

export async function sendPasswordResetCode(params: {email: string}) {
  return (await httpClient.post<Message>('/auth/forgot-password', params)).data;
}

export async function resendPasswordResetCode(params: {email: string}) {
  return (await httpClient.post<Message>('/auth/resend-reset-code', params)).data;
}

export async function verifyPasswordResetCode(params: {email: string; code: string}) {
  return (await httpClient.post<Message>('/auth/verify-reset-code', params)).data;
}

export async function resetPassword(params: {email: string; code: string; newPassword: string}) {
  return (await httpClient.post<Message>('/auth/reset-password', params)).data;
}

export async function getMe() {
  return (await httpClient.get<{user: Me}>('/auth/me')).data.user;
}
