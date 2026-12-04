import {useEffect, useState} from 'react';
import {useNavigate} from 'react-router-dom';
import {getStats} from '../../api/applicationsApi';
import type {ApplicationStats} from '../../api/applicationsApi';
import {Alert, cardClass} from '../../components/FormField';
import {LoadingRegion, Skeleton} from '../../components/Spinner';
import {ProgramBreakdown} from '../../components/ProgramBreakdown';
import type {ApplicationStatus, Program} from '../../lib/enrollment';
import {getFriendlyErrorMessage} from '../../lib/errors';
import {useApplicantFilterStore} from '../../stores/applicantFilterStore';
import {useAuthStore} from '../../stores/authStore';

const CARDS: {key: ApplicationStatus | 'all'; label: string; tone: string}[] = [
  {key: 'all', label: 'Total applicants', tone: 'text-brand-700'},
  {key: 'pending', label: 'Pending review', tone: 'text-amber-400'},
  {key: 'qualified', label: 'Qualified', tone: 'text-green-400'},
  {key: 'not_qualified', label: 'Not qualified', tone: 'text-red-400'}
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
  if (!stats) {
    return (
      <LoadingRegion label="Loading dashboard">
        <div className="space-y-6">
          <div className="space-y-2">
            <Skeleton className="h-7 w-56" />
            <Skeleton className="h-4 w-80 max-w-full" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map(i => (
              <div key={i} className="rounded-2xl border border-edge bg-card p-6 space-y-3">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-8 w-12" />
              </div>
            ))}
          </div>
          <div className="rounded-2xl border border-edge bg-card p-6 space-y-5">
            <Skeleton className="h-5 w-48" />
            {[90, 70, 55, 35, 20, 10].map(w => (
              <div key={w} className="grid grid-cols-[1fr_2.5rem] items-center gap-3 sm:grid-cols-[12rem_1fr_3rem]">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="hidden h-3 sm:block" style={{width: `${w}%`}} />
                <Skeleton className="h-4 w-6 justify-self-end" />
              </div>
            ))}
          </div>
        </div>
      </LoadingRegion>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Faculty dashboard</h1>
        <p className="text-sm text-mist">Welcome back, {user?.firstName}. Here is the current enrollment status.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {CARDS.map(card => (
          <button
            key={card.key}
            type="button"
            onClick={() => openList(card.key)}
            className={`${cardClass} lift text-left hover:border-brand-600`}
          >
            <p className="text-sm text-mist">{card.label}</p>
            <p className={`mt-2 text-3xl font-bold ${card.tone}`}>
              {card.key === 'all' ? stats.total : stats.byStatus[card.key]}
            </p>
            <p className="mt-2 text-xs font-medium text-brand-600">View list</p>
          </button>
        ))}
      </div>

      <ProgramBreakdown byProgram={stats.byProgram} onOpen={openList} />
    </div>
  );
}
