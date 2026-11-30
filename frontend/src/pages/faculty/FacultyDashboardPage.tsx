import {useEffect, useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {getStats} from '../../api/applicationsApi';
import type {ApplicationStats} from '../../api/applicationsApi';
import {Alert, cardClass} from '../../components/FormField';
import {Spinner} from '../../components/Spinner';
import {PROGRAMS, PROGRAM_NAMES} from '../../lib/enrollment';
import type {ApplicationStatus, Program} from '../../lib/enrollment';
import {getFriendlyErrorMessage} from '../../lib/errors';
import {useApplicantFilterStore} from '../../stores/applicantFilterStore';
import {useAuthStore} from '../../stores/authStore';

const CARDS: {key: ApplicationStatus | 'all'; label: string; tone: string}[] = [
  {key: 'all', label: 'Total applicants', tone: 'text-brand-700'},
  {key: 'pending', label: 'Pending review', tone: 'text-amber-600'},
  {key: 'qualified', label: 'Qualified', tone: 'text-green-600'},
  {key: 'not_qualified', label: 'Not qualified', tone: 'text-red-600'}
];

export default function FacultyDashboardPage() {
  const user = useAuthStore(s => s.user);
  const {setStatus, setProgram} = useApplicantFilterStore();
  const navigate = useNavigate();
  const [stats, setStats] = useState<ApplicationStats | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getStats()
      .then(setStats)
      .catch(err => setError(getFriendlyErrorMessage(err, 'Could not load the dashboard.')));
  }, []);

  function openList(status: ApplicationStatus | 'all', program: Program | 'all' = 'all') {
    setStatus(status);
    setProgram(program);
    navigate('/faculty/applicants');
  }

  if (error) return <Alert>{error}</Alert>;
  if (!stats) return <Spinner label="Loading dashboard…" />;

  const maxProgram = Math.max(1, ...Object.values(stats.byProgram));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Faculty dashboard</h1>
        <p className="text-sm text-slate-500">Welcome back, {user?.firstName}. Here is the current enrollment status.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {CARDS.map(card => (
          <button
            key={card.key}
            type="button"
            onClick={() => openList(card.key)}
            className={`${cardClass} text-left transition hover:border-brand-600 hover:shadow-md`}
          >
            <p className="text-sm text-slate-500">{card.label}</p>
            <p className={`mt-2 text-3xl font-bold ${card.tone}`}>
              {card.key === 'all' ? stats.total : stats.byStatus[card.key]}
            </p>
            <p className="mt-2 text-xs font-medium text-brand-600">View list →</p>
          </button>
        ))}
      </div>

      <section className={cardClass}>
        <h2 className="text-lg font-semibold text-slate-900">Applicants per program</h2>
        <ul className="mt-4 space-y-3">
          {PROGRAMS.map(program => (
            <li key={program}>
              <button
                type="button"
                onClick={() => openList('all', program)}
                className="grid w-full grid-cols-[7rem_1fr_2.5rem] items-center gap-3 text-left text-sm hover:text-brand-700 sm:grid-cols-[14rem_1fr_3rem]"
              >
                <span className="truncate font-medium" title={PROGRAM_NAMES[program]}>
                  {program}
                </span>
                <span className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                  <span
                    className="block h-full rounded-full bg-brand-600"
                    style={{width: `${(stats.byProgram[program] / maxProgram) * 100}%`}}
                  />
                </span>
                <span className="text-right font-semibold text-slate-700">{stats.byProgram[program]}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
