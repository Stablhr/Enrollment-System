import {useEffect, useState} from 'react';
import type {ChangeEvent, FormEvent, ReactNode} from 'react';
import {Navigate, useNavigate} from 'react-router-dom';
import {getMyApplications, submitApplication} from '../../api/applicationsApi';
import {Alert, FormField, buttonClass, cardClass, inputClass} from '../../components/FormField';
import {Spinner} from '../../components/Spinner';
import {
  ALLOWED_MIME,
  CONTACT_NUMBER_PATTERN,
  DOCUMENT_KINDS,
  DOCUMENT_LABELS,
  MAX_FILE_BYTES,
  PROGRAMS,
  PROGRAM_NAMES
} from '../../lib/enrollment';
import type {DocumentKind} from '../../lib/enrollment';
import {getFriendlyErrorMessage} from '../../lib/errors';
import {hasErrors} from '../../lib/validation';
import type {Errors} from '../../lib/validation';
import {useAuthStore} from '../../stores/authStore';

type TextField =
  | 'program'
  | 'firstName'
  | 'middleName'
  | 'lastName'
  | 'birthDate'
  | 'sex'
  | 'address'
  | 'contactNumber'
  | 'previousSchool'
  | 'yearGraduated'
  | 'generalAverage';
type Field = TextField | DocumentKind;

const CURRENT_YEAR = new Date().getFullYear();
const MIN_AGE = 15;

function latestBirthDate() {
  const d = new Date();
  d.setFullYear(d.getFullYear() - MIN_AGE);
  return d.toISOString().slice(0, 10);
}

/** Mirrors createApplicationDto in backend/api/dtos/application.dto.ts. */
function validate(form: Record<TextField, string>, files: Partial<Record<DocumentKind, File>>): Errors<Field> {
  const required = (v: string, label: string) => (v.trim() ? undefined : `${label} is required`);
  const year = Number(form.yearGraduated);
  const avg = Number(form.generalAverage);
  const errors: Errors<Field> = {
    program: form.program ? undefined : 'Choose a program',
    firstName: required(form.firstName, 'First name'),
    lastName: required(form.lastName, 'Last name'),
    birthDate: !form.birthDate
      ? 'Birth date is required'
      : form.birthDate > latestBirthDate()
        ? `You must be at least ${MIN_AGE} years old`
        : undefined,
    sex: form.sex ? undefined : 'Choose male or female',
    address: required(form.address, 'Address'),
    contactNumber: CONTACT_NUMBER_PATTERN.test(form.contactNumber.trim())
      ? undefined
      : 'Contact number must look like 09XXXXXXXXX',
    previousSchool: required(form.previousSchool, 'Previous school'),
    yearGraduated:
      Number.isInteger(year) && year >= 1980 && year <= CURRENT_YEAR
        ? undefined
        : `Year graduated must be between 1980 and ${CURRENT_YEAR}`,
    generalAverage:
      form.generalAverage.trim() && avg >= 75 && avg <= 100 ? undefined : 'General average must be between 75 and 100'
  };
  for (const kind of DOCUMENT_KINDS) {
    errors[kind] = fileError(files[kind]);
  }
  return errors;
}

function fileError(file: File | undefined) {
  if (!file) return 'This document is required';
  if (!ALLOWED_MIME.includes(file.type)) return 'Only JPG, PNG or PDF files are allowed';
  if (file.size > MAX_FILE_BYTES) return 'Each file must be 1 MB or smaller';
  return undefined;
}

function Section({title, children}: {title: string; children: ReactNode}) {
  return (
    <fieldset className={cardClass}>
      <legend className="sr-only">{title}</legend>
      <h2 className="mb-4 text-lg font-semibold text-slate-900">{title}</h2>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

export default function ApplyPage() {
  const user = useAuthStore(s => s.user);
  const navigate = useNavigate();

  const [blocked, setBlocked] = useState<boolean | null>(null);
  const [form, setForm] = useState<Record<TextField, string>>({
    program: '',
    firstName: user?.firstName ?? '',
    middleName: '',
    lastName: user?.lastName ?? '',
    birthDate: '',
    sex: '',
    address: '',
    contactNumber: '',
    previousSchool: '',
    yearGraduated: '',
    generalAverage: ''
  });
  const [files, setFiles] = useState<Partial<Record<DocumentKind, File>>>({});
  const [errors, setErrors] = useState<Errors<Field>>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    getMyApplications()
      .then(apps => setBlocked(apps.some(a => a.status !== 'not_qualified')))
      .catch(() => setBlocked(false));
  }, []);

  if (blocked === null) return <Spinner />;
  if (blocked) return <Navigate to="/student" replace />;

  function update(e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    const field = e.target.name as TextField;
    setForm(f => ({...f, [field]: e.target.value}));
    if (errors[field]) setErrors(err => ({...err, [field]: undefined}));
  }

  function pickFile(e: ChangeEvent<HTMLInputElement>) {
    const kind = e.target.name as DocumentKind;
    const file = e.target.files?.[0];
    setFiles(f => ({...f, [kind]: file}));
    setErrors(err => ({...err, [kind]: file ? fileError(file) : undefined}));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const next = validate(form, files);
    setErrors(next);
    setServerError('');
    if (hasErrors(next)) {
      setServerError('Please fix the highlighted fields.');
      return;
    }

    const data = new FormData();
    for (const [key, value] of Object.entries(form)) {
      if (value.trim()) data.append(key, value.trim());
    }
    for (const kind of DOCUMENT_KINDS) data.append(kind, files[kind]!);

    setSubmitting(true);
    try {
      await submitApplication(data);
      navigate('/student', {replace: true, state: {submitted: true}});
    } catch (err) {
      setServerError(getFriendlyErrorMessage(err, 'Could not submit your application. Please try again.'));
      setSubmitting(false);
    }
  }

  const text = (name: TextField, label: string, props: Record<string, unknown> = {}, className = '') => (
    <FormField id={name} label={label} error={errors[name]} className={className}>
      <input
        id={name}
        name={name}
        className={inputClass}
        value={form[name]}
        onChange={update}
        aria-invalid={!!errors[name]}
        aria-describedby={`${name}-error`}
        {...props}
      />
    </FormField>
  );

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-bold text-slate-900">Enrollment application</h1>
      <p className="mt-1 text-sm text-slate-500">All fields are required unless marked optional.</p>

      <form className="mt-6 space-y-6" onSubmit={handleSubmit} noValidate>
        {serverError && <Alert>{serverError}</Alert>}

        <Section title="Program">
          <FormField id="program" label="Program you are applying for" error={errors.program} className="sm:col-span-2">
            <select
              id="program"
              name="program"
              className={inputClass}
              value={form.program}
              onChange={update}
              aria-invalid={!!errors.program}
              aria-describedby="program-error"
            >
              <option value="">Select a program</option>
              {PROGRAMS.map(p => (
                <option key={p} value={p}>
                  {p} — {PROGRAM_NAMES[p]}
                </option>
              ))}
            </select>
          </FormField>
        </Section>

        <Section title="Personal information">
          {text('firstName', 'First name', {autoComplete: 'given-name'})}
          {text('middleName', 'Middle name (optional)', {autoComplete: 'additional-name'})}
          {text('lastName', 'Last name', {autoComplete: 'family-name'})}
          {text('birthDate', 'Birth date', {type: 'date', max: latestBirthDate()})}
          <FormField id="sex" label="Sex" error={errors.sex}>
            <select
              id="sex"
              name="sex"
              className={inputClass}
              value={form.sex}
              onChange={update}
              aria-invalid={!!errors.sex}
              aria-describedby="sex-error"
            >
              <option value="">Select</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
            </select>
          </FormField>
          {text('contactNumber', 'Contact number', {type: 'tel', placeholder: '09XXXXXXXXX', maxLength: 11, autoComplete: 'tel'})}
          {text('address', 'Home address', {autoComplete: 'street-address'}, 'sm:col-span-2')}
        </Section>

        <Section title="Education">
          {text('previousSchool', 'Senior high school', {}, 'sm:col-span-2')}
          {text('yearGraduated', 'Year graduated', {type: 'number', min: 1980, max: CURRENT_YEAR})}
          {text('generalAverage', 'General average', {type: 'number', min: 75, max: 100, step: '0.01'})}
        </Section>

        <Section title="Requirements">
          <p className="text-sm text-slate-500 sm:col-span-2">Upload a clear scan or photo of each document. JPG, PNG or PDF, 1 MB or smaller each.</p>
          {DOCUMENT_KINDS.map(kind => (
            <FormField key={kind} id={kind} label={DOCUMENT_LABELS[kind]} error={errors[kind]}>
              <input
                id={kind}
                name={kind}
                type="file"
                accept=".jpg,.jpeg,.png,.pdf"
                onChange={pickFile}
                aria-invalid={!!errors[kind]}
                aria-describedby={`${kind}-error`}
                className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-brand-700 hover:file:bg-brand-100"
              />
            </FormField>
          ))}
        </Section>

        <div className="flex justify-end">
          <button type="submit" className={`${buttonClass} w-full sm:w-auto`} disabled={submitting}>
            {submitting ? 'Submitting…' : 'Submit application'}
          </button>
        </div>
      </form>
    </div>
  );
}
