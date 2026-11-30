// shortcut: duplicated from backend/api/constants/enrollment.ts, move to a shared package if they drift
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

export const PROGRAM_NAMES: Record<Program, string> = {
  BSIT: 'BS Information Technology',
  BSCS: 'BS Computer Science',
  BSBA: 'BS Business Administration',
  BSBM: 'BS Business Management',
  HRM: 'Hotel and Restaurant Management',
  Education: 'Bachelor of Education',
  'Multimedia Arts': 'BA Multimedia Arts',
  'Contemporary Music': 'Bachelor of Contemporary Music',
  Accounting: 'BS Accountancy',
  Criminology: 'BS Criminology'
};

export const STATUSES = ['pending', 'qualified', 'not_qualified'] as const;
export type ApplicationStatus = (typeof STATUSES)[number];

export const STATUS_LABELS: Record<ApplicationStatus, string> = {
  pending: 'Pending',
  qualified: 'Qualified',
  not_qualified: 'Not qualified'
};

export const DOCUMENT_KINDS = ['report_card', 'birth_certificate', 'good_moral', 'photo'] as const;
export type DocumentKind = (typeof DOCUMENT_KINDS)[number];

export const DOCUMENT_LABELS: Record<DocumentKind, string> = {
  report_card: 'Form 138 / Report card',
  birth_certificate: 'PSA birth certificate',
  good_moral: 'Certificate of good moral',
  photo: '2x2 photo'
};

export const MAX_FILE_BYTES = 1024 * 1024;
export const ALLOWED_MIME = ['image/jpeg', 'image/png', 'application/pdf'];
export const CONTACT_NUMBER_PATTERN = /^09\d{9}$/;

export type ApplicationFileEntry = {
  kind: DocumentKind;
  file: string;
  originalName: string;
  mimeType: string;
  size: number;
};

export type Application = {
  _id: string;
  student: string;
  email: string;
  program: Program;
  firstName: string;
  middleName?: string;
  lastName: string;
  birthDate: string;
  sex: 'male' | 'female';
  address: string;
  contactNumber: string;
  previousSchool: string;
  yearGraduated: number;
  generalAverage: number;
  documents: ApplicationFileEntry[];
  status: ApplicationStatus;
  remarks?: string;
  reviewedAt?: string;
  letterSent: boolean;
  createdAt: string;
};

/** Same wording as backend/api/templates/decisionLetterEmail.ts. */
export function decisionLetterParagraphs(app: Pick<Application, 'program' | 'status' | 'remarks'>) {
  if (app.status === 'qualified') {
    return [
      `Congratulations! We are pleased to inform you that you have qualified for the ${app.program} program.`,
      'Please wait for further enrollment instructions from the Registrar’s Office.'
    ];
  }
  return [
    `Thank you for your interest in the ${app.program} program. After reviewing your application, we regret to inform you that you did not qualify at this time.`,
    ...(app.remarks ? [`Remarks from the faculty: ${app.remarks}`] : []),
    'You are welcome to submit a new application.'
  ];
}

export function fullName(a: Pick<Application, 'firstName' | 'middleName' | 'lastName'>) {
  return [a.firstName, a.middleName, a.lastName].filter(Boolean).join(' ');
}

export function formatDate(value: string) {
  return new Date(value).toLocaleDateString('en-PH', {year: 'numeric', month: 'short', day: 'numeric'});
}
