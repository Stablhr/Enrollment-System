import type {CSSProperties, ReactNode} from 'react';

export function Spinner({label = 'Loading…'}: {label?: string}) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-16 text-mist">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-edge border-t-brand-600" />
      <span>{label}</span>
    </div>
  );
}

/** Small spinner for inside a button while it works, e.g. <Busy>Signing in…</Busy>. Takes the button's text color. */
export function Busy({children}: {children: ReactNode}) {
  return (
    <span className="inline-flex items-center gap-2">
      <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-current/30 border-t-current" />
      {children}
    </span>
  );
}

/** One pulsing placeholder shape; size it with className (e.g. "h-4 w-32"). */
export function Skeleton({className = '', style}: {className?: string; style?: CSSProperties}) {
  return <div aria-hidden="true" className={`animate-pulse rounded-lg bg-edge ${className}`} style={style} />;
}

/** Wraps a page's skeleton so screen readers hear what is loading. */
export function LoadingRegion({label, children}: {label: string; children: ReactNode}) {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}
