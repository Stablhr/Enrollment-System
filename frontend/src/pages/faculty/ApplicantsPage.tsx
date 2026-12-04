import {useEffect, useState} from 'react';
import {Link} from 'react-router-dom';
import {listApplications} from '../../api/applicationsApi';
import type {ApplicationList} from '../../api/applicationsApi';
import {Alert, inputClass, secondaryButtonClass} from '../../components/FormField';
import {LoadingRegion, Skeleton} from '../../components/Spinner';
import {StatusBadge} from '../../components/StatusBadge';
import {PROGRAMS, STATUS_LABELS, STATUSES, formatDate, fullName} from '../../lib/enrollment';
import type {Program} from '../../lib/enrollment';
import {getFriendlyErrorMessage} from '../../lib/errors';
import {useApplicantFilterStore} from '../../stores/applicantFilterStore';

const TABS = ['all', ...STATUSES] as const;

export default function ApplicantsPage() {
  const {status, program, search, page, setStatus, setProgram, setSearch, setPage} = useApplicantFilterStore();
  const [searchInput, setSearchInput] = useState(search);
  const [data, setData] = useState<ApplicationList | null>(null);
  const [error, setError] = useState('');

  // Debounce typing so we don't query on every keystroke.
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput.trim() !== search) setSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput, search, setSearch]);

  useEffect(() => {
    let cancelled = false;
    listApplications({
      page,
      status: status === 'all' ? undefined : status,
      program: program === 'all' ? undefined : program,
      search: search || undefined
    })
      .then(result => {
        if (cancelled) return;
        setData(result);
        setError('');
      })
      .catch(err => !cancelled && setError(getFriendlyErrorMessage(err, 'Could not load applicants.')));
    return () => {
      cancelled = true;
    };
  }, [status, program, search, page]);

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Applicants</h1>
        <p className="text-sm text-mist">Review applications and decide who qualifies.</p>
      </div>

      <div role="tablist" aria-label="Filter by status" className="flex flex-wrap gap-2">
        {TABS.map(tab => (
          <button
            key={tab}
            role="tab"
            type="button"
            aria-selected={status === tab}
            onClick={() => setStatus(tab)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium ${
              status === tab ? 'bg-brand-600 text-brand-900' : 'bg-card text-mist ring-1 ring-edge hover:bg-raised'
            }`}
          >
            {tab === 'all' ? 'All' : STATUS_LABELS[tab]}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-[1fr_14rem]">
        <label className="sr-only" htmlFor="search">
          Search by name or email
        </label>
        <input
          id="search"
          type="search"
          placeholder="Search by name or email"
          className={inputClass}
          value={searchInput}
          onChange={e => setSearchInput(e.target.value)}
        />
        <label className="sr-only" htmlFor="program">
          Program
        </label>
        <select
          id="program"
          className={inputClass}
          value={program}
          onChange={e => setProgram(e.target.value as Program | 'all')}
        >
          <option value="all">All programs</option>
          {PROGRAMS.map(p => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
      </div>

      {error && <Alert>{error}</Alert>}
      {!data && !error && (
        <LoadingRegion label="Loading applicants">
          <div className="overflow-hidden rounded-2xl border border-edge bg-card">
            {[0, 1, 2, 3, 4].map(i => (
              <div key={i} className="flex items-center gap-4 border-b border-edge px-4 py-4 last:border-0">
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-3 w-56 max-w-full" />
                </div>
                <Skeleton className="h-4 w-12" />
                <Skeleton className="h-5 w-20 rounded-full" />
                <Skeleton className="hidden h-4 w-20 md:block" />
              </div>
            ))}
          </div>
        </LoadingRegion>
      )}

      {data && (
        <div className="overflow-hidden rounded-2xl border border-edge bg-card shadow-sm">
          {data.items.length === 0 ? (
            <p className="p-8 text-center text-sm text-mist">No applicants match these filters.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-edge text-sm">
                <thead className="bg-raised text-left text-xs font-semibold uppercase tracking-wide text-mist">
                  <tr>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Program</th>
                    <th className="hidden px-4 py-3 sm:table-cell">Average</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="hidden px-4 py-3 md:table-cell">Submitted</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-edge">
                  {data.items.map(app => (
                    <tr key={app._id} className="hover:bg-raised">
                      <td className="px-4 py-3">
                        <Link to={`/faculty/applicants/${app._id}`} className="font-medium text-brand-700 hover:underline">
                          {fullName(app)}
                        </Link>
                        <p className="text-xs text-mist">{app.email}</p>
                      </td>
                      <td className="px-4 py-3">{app.program}</td>
                      <td className="hidden px-4 py-3 sm:table-cell">{app.generalAverage}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={app.status} />
                      </td>
                      <td className="hidden px-4 py-3 text-mist md:table-cell">{formatDate(app.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-edge px-4 py-3 text-sm text-mist">
            <span>
              {data.total} applicant{data.total === 1 ? '' : 's'}, page {page} of {totalPages}
            </span>
            <div className="flex gap-2">
              <button type="button" className={secondaryButtonClass} disabled={page <= 1} onClick={() => setPage(page - 1)}>
                Previous
              </button>
              <button
                type="button"
                className={secondaryButtonClass}
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
