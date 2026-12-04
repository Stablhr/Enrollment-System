import {PROGRAMS, PROGRAM_NAMES, STATUS_LABELS} from '../lib/enrollment';
import type {ApplicationStatus, Program} from '../lib/enrollment';
import {cardClass} from './FormField';

// Status colors checked for color-blind separation on the dark card (dataviz validator); always paired with text.
const SEGMENTS: {status: ApplicationStatus; color: string}[] = [
  {status: 'qualified', color: '#15803d'},
  {status: 'pending', color: '#facc15'},
  {status: 'not_qualified', color: '#f87171'}
];

type Props = {
  byProgram: Record<Program, Record<ApplicationStatus, number>>;
  onOpen: (status: ApplicationStatus | 'all', program: Program) => void;
};

/** Stacked bar per program: length = applicants (vs. the busiest program), segments = status mix. */
export function ProgramBreakdown({byProgram, onOpen}: Props) {
  const rows = PROGRAMS.map(program => {
    const counts = byProgram[program];
    return {program, counts, total: counts.pending + counts.qualified + counts.not_qualified};
  }).sort((a, b) => b.total - a.total);
  const maxTotal = Math.max(1, ...rows.map(r => r.total));

  return (
    <section className={cardClass}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">Applicants per program</h2>
          <p className="text-sm text-mist">Busiest programs first. Click a colored part to open those applicants.</p>
        </div>
        <ul className="flex flex-wrap gap-4 text-xs text-fog" aria-label="Legend">
          {SEGMENTS.map(seg => (
            <li key={seg.status} className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm" style={{background: seg.color}} aria-hidden="true" />
              {STATUS_LABELS[seg.status]}
            </li>
          ))}
        </ul>
      </div>

      <ul className="mt-6 space-y-4">
        {rows.map(({program, counts, total}) => (
          <li key={program} className="grid grid-cols-[1fr_2.5rem] items-center gap-x-3 gap-y-1.5 sm:grid-cols-[12rem_1fr_3rem]">
            <button
              type="button"
              onClick={() => onOpen('all', program)}
              className="truncate text-left text-sm font-medium text-fog hover:text-brand-700"
              title={`Open all ${PROGRAM_NAMES[program]} applicants`}
            >
              {program}
              <span className="hidden text-xs font-normal text-dim sm:block">{PROGRAM_NAMES[program]}</span>
            </button>

            <div className="order-3 col-span-2 sm:order-none sm:col-span-1">
              <div className="flex h-3 gap-[2px]" style={{width: `${(total / maxTotal) * 100}%`}}>
                {SEGMENTS.filter(seg => counts[seg.status] > 0).map(seg => (
                  <button
                    key={seg.status}
                    type="button"
                    onClick={() => onOpen(seg.status, program)}
                    aria-label={`${program}: ${counts[seg.status]} ${STATUS_LABELS[seg.status].toLowerCase()}. Open list.`}
                    className="group relative h-full rounded-[3px] outline-offset-2 transition-[filter] hover:brightness-110 focus-visible:brightness-110"
                    style={{flexGrow: counts[seg.status], flexBasis: 0, background: seg.color, minWidth: 6}}
                  >
                    <span
                      role="tooltip"
                      className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-md border border-edge bg-deep px-2 py-1 text-xs text-fog shadow-lg group-hover:block group-focus-visible:block"
                    >
                      {counts[seg.status]} {STATUS_LABELS[seg.status].toLowerCase()} ({Math.round((counts[seg.status] / total) * 100)}%)
                    </span>
                  </button>
                ))}
              </div>
              <p className="mt-1 text-xs text-dim">
                {total === 0
                  ? 'No applicants yet'
                  : SEGMENTS.map(seg => `${counts[seg.status]} ${STATUS_LABELS[seg.status].toLowerCase()}`).join(', ')}
              </p>
            </div>

            <span className="text-right text-sm font-semibold text-white">{total}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
