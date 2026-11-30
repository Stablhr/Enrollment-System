import {useCallback, useEffect, useState} from 'react';
import {Link, useLocation} from 'react-router-dom';
import {getMyApplications, withdrawApplication} from '../../api/applicationsApi';
import {Alert, buttonClass, cardClass, secondaryButtonClass} from '../../components/FormField';
import {Spinner} from '../../components/Spinner';
import {StatusBadge} from '../../components/StatusBadge';
import {decisionLetterParagraphs, formatDate, fullName, PROGRAM_NAMES} from '../../lib/enrollment';
import type {Application} from '../../lib/enrollment';
import {getFriendlyErrorMessage} from '../../lib/errors';
import {useAuthStore} from '../../stores/authStore';

function Letter({application}: {application: Application}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-sm leading-relaxed text-slate-700">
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
        The Enrollment System Faculty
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
          <dt className="text-slate-500">{label}</dt>
          <dd className="font-medium text-slate-900">{value}</dd>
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

  if (!applications && !error) return <Spinner label="Loading your application…" />;

  const [latest, ...history] = applications ?? [];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Hi, {user?.firstName}!</h1>
        <p className="text-sm text-slate-500">Track your enrollment application here.</p>
      </div>

      {error && <Alert>{error}</Alert>}
      {justSubmitted && latest?.status === 'pending' && (
        <Alert kind="success">Your application was submitted successfully.</Alert>
      )}

      {applications && !latest && (
        <section className={`${cardClass} text-center`}>
          <h2 className="text-lg font-semibold text-slate-900">You have not applied yet</h2>
          <p className="mt-1 text-sm text-slate-500">Fill in the enrollment form and upload your requirements.</p>
          <Link to="/student/apply" className={`${buttonClass} mt-5`}>
            Start your application
          </Link>
        </section>
      )}

      {latest && (
        <section className={`${cardClass} space-y-5`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-slate-900">Your application</h2>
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
                {withdrawing ? 'Withdrawing…' : 'Withdraw application'}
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
          <h2 className="text-lg font-semibold text-slate-900">Previous applications</h2>
          <ul className="mt-4 divide-y divide-slate-100">
            {history.map(app => (
              <li key={app._id} className="flex items-center justify-between py-3 text-sm">
                <span>
                  <span className="font-medium text-slate-900">{app.program}</span>
                  <span className="text-slate-500"> · {formatDate(app.createdAt)}</span>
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
