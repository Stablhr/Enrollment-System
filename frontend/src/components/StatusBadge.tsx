import {STATUS_LABELS} from '../lib/enrollment';
import type {ApplicationStatus} from '../lib/enrollment';

const STYLES: Record<ApplicationStatus, string> = {
  pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  qualified: 'bg-green-50 text-green-700 ring-green-200',
  not_qualified: 'bg-red-50 text-red-700 ring-red-200'
};

export function StatusBadge({status}: {status: ApplicationStatus}) {
  return (
    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${STYLES[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}
