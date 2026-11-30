export type Errors<K extends string> = Partial<Record<K, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function emailError(value: string) {
  if (!value.trim()) return 'Email is required';
  if (!EMAIL_PATTERN.test(value.trim())) return 'Enter a valid email address';
  return undefined;
}

/** Mirrors passwordSchema in backend/api/dtos/auth.dto.ts. `label` is shown in the checklist, `error` on submit. */
export const PASSWORD_RULES = [
  {label: 'At least 8 characters', error: 'Password must be at least 8 characters', test: (v: string) => v.length >= 8},
  {label: 'One uppercase letter (A–Z)', error: 'Password must contain at least one uppercase letter', test: (v: string) => /[A-Z]/.test(v)},
  {label: 'One lowercase letter (a–z)', error: 'Password must contain at least one lowercase letter', test: (v: string) => /[a-z]/.test(v)},
  {label: 'One number (0–9)', error: 'Password must contain at least one digit', test: (v: string) => /[0-9]/.test(v)},
  {label: 'One symbol, like ! @ # or $', error: 'Password must contain at least one special character', test: (v: string) => /[^A-Za-z0-9]/.test(v)}
];

export function passwordError(value: string) {
  return PASSWORD_RULES.find(rule => !rule.test(value))?.error;
}

export function codeError(value: string) {
  return /^\d{6}$/.test(value.trim()) ? undefined : 'Enter the 6-digit code from your email';
}

export function hasErrors<K extends string>(errors: Errors<K>) {
  return Object.values(errors).some(Boolean);
}
