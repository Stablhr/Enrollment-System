import {useEffect, useState} from 'react';
import {Link} from 'react-router-dom';
import {listApplications} from '../../api/applicationsApi';
import type {ApplicationList} from '../../api/applicationsApi';
import {Alert, inputClass, secondaryButtonClass} from '../../components/FormField';
import {Spinner} from '../../components/Spinner';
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
        <h1 className="text-2xl font-bold text-slate-900">Applicants</h1>
        <p className="text-sm text-slate-500">Review applications and decide who qualifies.</p>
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
              status === tab ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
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
      {!data && !error && <Spinner label="Loading applicants…" />}

      {data && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {data.items.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">No applicants match these filters.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Program</th>
                    <th className="hidden px-4 py-3 sm:table-cell">Average</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="hidden px-4 py-3 md:table-cell">Submitted</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.items.map(app => (
                    <tr key={app._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <Link to={`/faculty/applicants/${app._id}`} className="font-medium text-brand-700 hover:underline">
                          {fullName(app)}
                        </Link>
                        <p className="text-xs text-slate-500">{app.email}</p>
                      </td>
                      <td className="px-4 py-3">{app.program}</td>
                      <td className="hidden px-4 py-3 sm:table-cell">{app.generalAverage}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={app.status} />
                      </td>
                      <td className="hidden px-4 py-3 text-slate-500 md:table-cell">{formatDate(app.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-sm text-slate-500">
            <span>
              {data.total} applicant{data.total === 1 ? '' : 's'} · page {page} of {totalPages}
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
