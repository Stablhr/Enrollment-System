import {useCallback, useEffect, useState} from 'react';
import {Link, useLocation} from 'react-router-dom';
import {getMyApplications, withdrawApplication} from '../../api/applicationsApi';
import {Alert, buttonClass, cardClass, secondaryButtonClass} from '../../components/FormField';
import {Busy, LoadingRegion, Skeleton} from '../../components/Spinner';
import {StatusBadge} from '../../components/StatusBadge';
import {decisionLetterParagraphs, formatDate, fullName, PROGRAM_NAMES} from '../../lib/enrollment';
import type {Application} from '../../lib/enrollment';
import {getFriendlyErrorMessage} from '../../lib/errors';
import {useAuthStore} from '../../stores/authStore';

function Letter({application}: {application: Application}) {
  return (
    <div className="rounded-xl border border-edge bg-raised p-5 text-sm leading-relaxed text-fog">
      <p>
        Dear {application.firstName} {application.lastName},
      </p>
      {decisionLetterParagraphs(application).map(p => (
        <p key={p} className="mt-3">
          {p}
        </p>
      ))}
      <p className="mt-4">
        Sincerely,
        <br />
        The CVUS Admissions Faculty
      </p>
    </div>
  );
}

function Summary({application}: {application: Application}) {
  const rows = [
    ['Program', `${application.program} — ${PROGRAM_NAMES[application.program]}`],
    ['Name', fullName(application)],
    ['Previous school', application.previousSchool],
    ['General average', String(application.generalAverage)],
    ['Submitted', formatDate(application.createdAt)]
  ];
  return (
    <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt className="text-mist">{label}</dt>
          <dd className="font-medium text-white">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export default function StudentHomePage() {
  const user = useAuthStore(s => s.user);
  const location = useLocation();
  const justSubmitted = (location.state as {submitted?: boolean} | null)?.submitted;

  const [applications, setApplications] = useState<Application[] | null>(null);
  const [error, setError] = useState('');
  const [withdrawing, setWithdrawing] = useState(false);

  const load = useCallback(
    () =>
      getMyApplications()
        .then(apps => {
          setApplications(apps);
          setError('');
        })
        .catch(err => setError(getFriendlyErrorMessage(err, 'Could not load your applications.'))),
    []
  );

  useEffect(() => {
    void load();
  }, [load]);

  async function handleWithdraw(id: string) {
    if (!window.confirm('Withdraw this application? Your uploaded documents will be deleted.')) return;
    setWithdrawing(true);
    try {
      await withdrawApplication(id);
      await load();
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Could not withdraw the application.'));
    } finally {
      setWithdrawing(false);
    }
  }

  if (!applications && !error) {
    return (
      <LoadingRegion label="Loading your application">
        <div className="mx-auto max-w-3xl space-y-6">
          <div className="space-y-2">
            <Skeleton className="h-7 w-48" />
            <Skeleton className="h-4 w-72 max-w-full" />
          </div>
          <div className="rounded-2xl border border-edge bg-card p-6 space-y-5">
            <div className="flex justify-between">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-5 w-20 rounded-full" />
            </div>
            <Skeleton className="h-16 w-full" />
            <div className="grid gap-4 sm:grid-cols-2">
              {[0, 1, 2, 3].map(i => (
                <div key={i} className="space-y-2">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="h-4 w-44" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </LoadingRegion>
    );
  }

  const [latest, ...history] = applications ?? [];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Hi, {user?.firstName}!</h1>
        <p className="text-sm text-mist">Track your enrollment application here.</p>
      </div>

      {error && <Alert>{error}</Alert>}
      {justSubmitted && latest?.status === 'pending' && (
        <Alert kind="success">Your application was submitted successfully.</Alert>
      )}

      {applications && !latest && (
        <section className={`${cardClass} text-center`}>
          <h2 className="text-lg font-semibold text-white">You have not applied yet</h2>
          <p className="mt-1 text-sm text-mist">Fill in the enrollment form and upload your requirements.</p>
          <Link to="/student/apply" className={`${buttonClass} mt-5`}>
            Start your application
          </Link>
        </section>
      )}

      {latest && (
        <section className={`${cardClass} space-y-5`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-white">Your application</h2>
            <StatusBadge status={latest.status} />
          </div>

          {latest.status === 'pending' ? (
            <Alert kind="info">
              <strong>Application received.</strong> Please wait for the result. We will email you a confirmation letter
              once the faculty has reviewed your application.
            </Alert>
          ) : (
            <Letter application={latest} />
          )}

          <Summary application={latest} />

          <div className="flex flex-wrap gap-3">
            {latest.status === 'pending' && (
              <button
                type="button"
                className={secondaryButtonClass}
                disabled={withdrawing}
                onClick={() => handleWithdraw(latest._id)}
              >
                {withdrawing ? <Busy>Withdrawing…</Busy> : 'Withdraw application'}
              </button>
            )}
            {latest.status === 'not_qualified' && (
              <Link to="/student/apply" className={buttonClass}>
                Apply again
              </Link>
            )}
          </div>
        </section>
      )}

      {history.length > 0 && (
        <section className={cardClass}>
          <h2 className="text-lg font-semibold text-white">Previous applications</h2>
          <ul className="mt-4 divide-y divide-edge">
            {history.map(app => (
              <li key={app._id} className="flex items-center justify-between py-3 text-sm">
                <span>
                  <span className="font-medium text-white">{app.program}</span>
                  <span className="text-mist"> · {formatDate(app.createdAt)}</span>
                </span>
                <StatusBadge status={app.status} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
