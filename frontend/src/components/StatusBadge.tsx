import {STATUS_LABELS} from '../lib/enrollment';
import type {ApplicationStatus} from '../lib/enrollment';

const STYLES: Record<ApplicationStatus, string> = {
  pending: 'bg-amber-500/10 text-amber-300 ring-amber-500/30',
  qualified: 'bg-green-500/10 text-green-300 ring-green-500/30',
  not_qualified: 'bg-red-500/10 text-red-300 ring-red-500/30'
};

export function StatusBadge({status}: {status: ApplicationStatus}) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${STYLES[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}
