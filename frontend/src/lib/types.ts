export type ApiErrorPayload = {
  success?: false;
  code?: string;
  message?: string;
  details?: unknown;
};

export type NormalizedApiError = {
  status: number | null;
  code: string;
  message: string;
  details?: unknown;
};

export type UserType = 'user' | 'admin';

export type Me = {
  id: string;
  type: UserType;
  firstName: string;
  lastName: string;
  email: string;
};
