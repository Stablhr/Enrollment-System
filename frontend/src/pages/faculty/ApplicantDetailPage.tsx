import {useEffect, useState} from 'react';
import type {FormEvent} from 'react';
import {Link, useParams} from 'react-router-dom';
import {decideApplication, getApplication, openApplicationFile, resendLetter} from '../../api/applicationsApi';
import {Alert, FormField, buttonClass, cardClass, inputClass, secondaryButtonClass} from '../../components/FormField';
import {Busy, LoadingRegion, Skeleton} from '../../components/Spinner';
import {StatusBadge} from '../../components/StatusBadge';
import {DOCUMENT_LABELS, PROGRAM_NAMES, formatDate, fullName} from '../../lib/enrollment';
import type {Application} from '../../lib/enrollment';
import {getFriendlyErrorMessage} from '../../lib/errors';

type Decision = 'qualified' | 'not_qualified';

function DecisionPanel({application, onDecided}: {application: Application; onDecided: (a: Application) => void}) {
  const [decision, setDecision] = useState<Decision | ''>('');
  const [remarks, setRemarks] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!decision) return setFieldError('Choose qualified or not qualified');
    if (decision === 'not_qualified' && !remarks.trim()) return setFieldError('Remarks are required when not qualified');
    setFieldError('');

    const label = decision === 'qualified' ? 'QUALIFIED' : 'NOT QUALIFIED';
    if (!window.confirm(`Mark ${fullName(application)} as ${label}? The student will be emailed a confirmation letter.`)) {
      return;
    }

    setSaving(true);
    setError('');
    try {
      onDecided(await decideApplication(application._id, {status: decision, remarks: remarks.trim() || undefined}));
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Could not save the decision.'));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className={`${cardClass} space-y-4`} noValidate>
      <h2 className="text-lg font-semibold text-white">Decision</h2>
      {error && <Alert>{error}</Alert>}
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-fog">Is this student qualified?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {(
            [
              ['qualified', 'Qualified', 'peer-checked:border-green-500 peer-checked:bg-green-500/10'],
              ['not_qualified', 'Not qualified', 'peer-checked:border-red-500 peer-checked:bg-red-500/10']
            ] as const
          ).map(([value, label, checked]) => (
            <label key={value} className="cursor-pointer">
              <input
                type="radio"
                name="decision"
                value={value}
                className="peer sr-only"
                checked={decision === value}
                onChange={() => setDecision(value)}
              />
              <span className={`block rounded-lg border border-edge px-4 py-3 text-center text-sm font-semibold ${checked}`}>
                {label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <FormField
        id="remarks"
        label={decision === 'not_qualified' ? 'Remarks (shown to the student)' : 'Remarks (optional, shown to the student)'}
        error={fieldError}
      >
        <textarea
          id="remarks"
          rows={3}
          maxLength={500}
          className={inputClass}
          value={remarks}
          onChange={e => setRemarks(e.target.value)}
          aria-invalid={!!fieldError}
          aria-describedby="remarks-error"
        />
      </FormField>
      <button type="submit" className={`${buttonClass} w-full`} disabled={saving}>
        {saving ? <Busy>Saving…</Busy> : 'Save decision and send letter'}
      </button>
    </form>
  );
}

export default function ApplicantDetailPage() {
  const {id = ''} = useParams();
  const [application, setApplication] = useState<Application | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [resending, setResending] = useState(false);

  useEffect(() => {
    getApplication(id)
      .then(setApplication)
      .catch(err => setError(getFriendlyErrorMessage(err, 'Could not load this application.')));
  }, [id]);

  async function handleResend() {
    if (!application) return;
    if (application.letterSent && !window.confirm('The student already received this letter. Send it again?')) return;
    setResending(true);
    setError('');
    try {
      setApplication(await resendLetter(application._id));
      setNotice('The letter was sent.');
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Could not send the letter, try again.'));
    } finally {
      setResending(false);
    }
  }

  async function handleView(fileId: string) {
    try {
      await openApplicationFile(id, fileId);
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Could not open the document.'));
    }
  }

  if (!application) {
    return error ? (
      <div className="space-y-4">
        <Alert>{error}</Alert>
        <Link to="/faculty/applicants" className="text-sm font-medium text-brand-600 hover:underline">
          ← Back to applicants
        </Link>
      </div>
    ) : (
      <LoadingRegion label="Loading application">
        <div className="space-y-6">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-8 w-64" />
          <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
            <div className="rounded-2xl border border-edge bg-card p-6 grid gap-4 sm:grid-cols-2">
              {Array.from({length: 10}, (_, i) => (
                <div key={i} className="space-y-2">
                  <Skeleton className="h-3 w-20" />
                  <Skeleton className="h-4 w-40" />
                </div>
              ))}
            </div>
            <div className="rounded-2xl border border-edge bg-card p-6 space-y-4">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-11 w-full" />
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          </div>
        </div>
      </LoadingRegion>
    );
  }

  const details = [
    ['Program', `${application.program} — ${PROGRAM_NAMES[application.program]}`],
    ['Email', application.email],
    ['Birth date', formatDate(application.birthDate)],
    ['Sex', application.sex === 'male' ? 'Male' : 'Female'],
    ['Contact number', application.contactNumber],
    ['Address', application.address],
    ['Senior high school', application.previousSchool],
    ['Year graduated', String(application.yearGraduated)],
    ['General average', String(application.generalAverage)],
    ['Submitted', formatDate(application.createdAt)]
  ];

  return (
    <div className="space-y-6">
      <Link to="/faculty/applicants" className="text-sm font-medium text-brand-600 hover:underline">
        ← Back to applicants
      </Link>

      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold text-white">{fullName(application)}</h1>
        <StatusBadge status={application.status} />
      </div>

      {error && <Alert>{error}</Alert>}
      {notice && <Alert kind="success">{notice}</Alert>}

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <section className={cardClass}>
            <h2 className="text-lg font-semibold text-white">Application details</h2>
            <dl className="mt-4 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              {details.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-mist">{label}</dt>
                  <dd className="font-medium break-words text-white">{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className={cardClass}>
            <h2 className="text-lg font-semibold text-white">Requirements</h2>
            <ul className="mt-4 divide-y divide-edge">
              {application.documents.map(doc => (
                <li key={doc.kind} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <span>
                    <span className="font-medium text-white">{DOCUMENT_LABELS[doc.kind]}</span>
                    <span className="block text-xs text-mist">
                      {doc.originalName} · {Math.ceil(doc.size / 1024)} KB
                    </span>
                  </span>
                  <button type="button" className={secondaryButtonClass} onClick={() => handleView(doc.file)}>
                    View
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside>
          {application.status === 'pending' ? (
            <DecisionPanel
              application={application}
              onDecided={updated => {
                setApplication(updated);
                setNotice(updated.letterSent ? 'Decision saved and letter sent.' : 'Decision saved, but the letter could not be sent.');
              }}
            />
          ) : (
            <section className={`${cardClass} space-y-3 text-sm`}>
              <h2 className="text-lg font-semibold text-white">Decision</h2>
              <p>
                Marked <StatusBadge status={application.status} />
                {application.reviewedAt && <> on {formatDate(application.reviewedAt)}</>}.
              </p>
              {application.remarks && (
                <p>
                  <span className="text-mist">Remarks:</span> {application.remarks}
                </p>
              )}
              <div className="space-y-2">
                {application.letterSent ? (
                  <p className="text-green-300">Confirmation letter sent.</p>
                ) : (
                  <Alert>Letter not sent.</Alert>
                )}
                <button
                  type="button"
                  className={`${application.letterSent ? secondaryButtonClass : buttonClass} w-full`}
                  disabled={resending}
                  onClick={handleResend}
                >
                  {resending ? <Busy>Sending…</Busy> : application.letterSent ? 'Send letter again' : 'Resend letter'}
                </button>
              </div>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
