import {z} from 'zod';
import {CONTACT_NUMBER_PATTERN, PROGRAMS, STATUSES} from '../constants/enrollment';

const MIN_AGE_YEARS = 15;

function yearsAgo(years: number) {
  const d = new Date();
  d.setFullYear(d.getFullYear() - years);
  return d;
}

const required = (label: string, max = 150) =>
  z.string({required_error: `${label} is required`}).trim().min(1, `${label} is required`).max(max);

export const createApplicationDto = z.object({
  program: z.enum(PROGRAMS, {errorMap: () => ({message: 'Choose a valid program'})}),
  firstName: required('First name', 80),
  middleName: z.string().trim().max(80).optional(),
  lastName: required('Last name', 80),
  birthDate: z.coerce
    .date({errorMap: () => ({message: 'Enter a valid birth date'})})
    .refine(d => d <= yearsAgo(MIN_AGE_YEARS), `You must be at least ${MIN_AGE_YEARS} years old`),
  sex: z.enum(['male', 'female'], {errorMap: () => ({message: 'Choose male or female'})}),
  address: required('Address', 250),
  contactNumber: z
    .string({required_error: 'Contact number is required'})
    .trim()
    .regex(CONTACT_NUMBER_PATTERN, 'Contact number must look like 09XXXXXXXXX'),
  previousSchool: required('Previous school'),
  yearGraduated: z.coerce
    .number({invalid_type_error: 'Year graduated must be a number'})
    .int()
    .min(1980, 'Year graduated must be 1980 or later')
    .max(new Date().getFullYear(), 'Year graduated cannot be in the future'),
  generalAverage: z.coerce
    .number({invalid_type_error: 'General average must be a number'})
    .min(75, 'General average must be between 75 and 100')
    .max(100, 'General average must be between 75 and 100')
});

export type CreateApplicationInput = z.infer<typeof createApplicationDto>;

export const decisionDto = z
  .object({
    status: z.enum(['qualified', 'not_qualified'], {
      errorMap: () => ({message: 'Choose qualified or not qualified'})
    }),
    remarks: z.string().trim().max(500).optional()
  })
  .superRefine((val, ctx) => {
    if (val.status === 'not_qualified' && !val.remarks) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['remarks'],
        message: 'Remarks are required when not qualified'
      });
    }
  });

export type DecisionInput = z.infer<typeof decisionDto>;

export const listQueryDto = z.object({
  status: z.enum(STATUSES).optional(),
  program: z.enum(PROGRAMS).optional(),
  search: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1)
});

export type ListQueryInput = z.infer<typeof listQueryDto>;
