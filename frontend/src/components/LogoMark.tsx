/**
 * CVUS mark: an open "C" ring with a small diamond at its center (the top of a graduation cap).
 * Same shapes as public/favicon.svg — keep them in sync.
 */
export function LogoMark({
  className = 'h-8 w-8',
  tile = '#1ea7ff',
  ink = '#0a1620'
}: {
  className?: string;
  tile?: string;
  ink?: string;
}) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="9" fill={tile} />
      <path d="M21.3 10.7A7.5 7.5 0 1 0 21.3 21.3" fill="none" stroke={ink} strokeWidth="3.4" strokeLinecap="round" />
      <path d="M16 13.2 18.8 16 16 18.8 13.2 16Z" fill={ink} />
    </svg>
  );
}
