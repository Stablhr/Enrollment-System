export type Errors<K extends string> = Partial<Record<K, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function emailError(value: string) {
  if (!value.trim()) return 'Email is required';
  if (!EMAIL_PATTERN.test(value.trim())) return 'Enter a valid email address';
  return undefined;
}

/** Mirrors passwordSchema in backend/api/dtos/auth.dto.ts. */
export function passwordError(value: string) {
  if (value.length < 8) return 'Password must be at least 8 characters';
  if (!/[A-Z]/.test(value)) return 'Password must contain at least one uppercase letter';
  if (!/[a-z]/.test(value)) return 'Password must contain at least one lowercase letter';
  if (!/[0-9]/.test(value)) return 'Password must contain at least one digit';
  if (!/[^A-Za-z0-9]/.test(value)) return 'Password must contain at least one special character';
  return undefined;
}

export function codeError(value: string) {
  return /^\d{6}$/.test(value.trim()) ? undefined : 'Enter the 6-digit code from your email';
}

export function hasErrors<K extends string>(errors: Errors<K>) {
  return Object.values(errors).some(Boolean);
}
