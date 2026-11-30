import type {NormalizedApiError} from './types';

function isApiError(error: unknown): error is NormalizedApiError {
  return (
    !!error &&
    typeof error === 'object' &&
    typeof (error as Record<string, unknown>).message === 'string' &&
    typeof (error as Record<string, unknown>).code === 'string'
  );
}

const MESSAGES: Record<string, string> = {
  EMAIL_EXISTS: 'Email already exists.',
  USERNAME_EXISTS: 'Username already taken.',
  ACCOUNT_EXISTS: 'An account already exists with this information.',
  INVALID_CREDENTIALS: 'Invalid email or password.',
  NOT_VERIFIED: 'Your email is not verified yet. Please verify your email to continue.',
  INVALID_CODE: 'Invalid verification code.',
  EXPIRED_CODE: 'Verification code expired or invalid. Please request a new code.',
  USER_NOT_FOUND: 'User not found.',
  RATE_LIMIT_EXCEEDED: 'Too many requests. Please wait a moment and try again.',
  NETWORK_ERROR: 'Network error. Please check your connection and try again.',
  UNAUTHORIZED: 'Your session has ended. Please sign in again.',
  FORBIDDEN: 'You do not have access to this page.',
  APPLICATION_EXISTS: 'You already have an active application.',
  APPLICATION_NOT_FOUND: 'Application not found.',
  APPLICATION_NOT_PENDING: 'This application has already been decided.',
  FILE_TOO_LARGE: 'Each file must be 1 MB or smaller.',
  INVALID_FILE: 'Only JPG, PNG or PDF files are allowed.',
  LETTER_ALREADY_SENT: 'The letter was already sent.'
};

// Server validation and business messages are written for people, so show them as-is.
const PASS_THROUGH = new Set(['VALIDATION_ERROR', 'INTERNAL_ERROR']);

export function getFriendlyErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.') {
  if (!isApiError(error)) return fallback;
  if (MESSAGES[error.code]) return MESSAGES[error.code];
  if (PASS_THROUGH.has(error.code) && error.message) return error.message;
  return fallback;
}
