export const PROGRAMS = [
  'BSIT',
  'BSCS',
  'BSBA',
  'BSBM',
  'HRM',
  'Education',
  'Multimedia Arts',
  'Contemporary Music',
  'Accounting',
  'Criminology'
] as const;
export type Program = (typeof PROGRAMS)[number];

export const STATUSES = ['pending', 'qualified', 'not_qualified'] as const;
export type ApplicationStatus = (typeof STATUSES)[number];

export const DOCUMENT_KINDS = [
  'report_card',
  'birth_certificate',
  'good_moral',
  'photo'
] as const;
export type DocumentKind = (typeof DOCUMENT_KINDS)[number];

export const MAX_FILE_BYTES = 1024 * 1024;
export const ALLOWED_MIME = ['image/jpeg', 'image/png', 'application/pdf'];

export const CONTACT_NUMBER_PATTERN = /^09\d{9}$/;
