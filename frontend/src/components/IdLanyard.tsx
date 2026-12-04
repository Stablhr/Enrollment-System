import {useEffect, useRef, useState} from 'react';
import type {PointerEvent as ReactPointerEvent, ReactNode} from 'react';
import {LogoMark} from './LogoMark';
import samplePhoto from '../assets/sample-student.jpg';

/** What the ID shows. The home page passes a qualified student's own card; otherwise the sample is shown. */
export type IdCardData = {
  isSample: boolean;
  firstName: string;
  lastName: string;
  program: string;
  idNumber: string;
  schoolYear: string;
  /** Photo URL; when missing the card shows the student's initials. */
  photoUrl?: string;
  /** "Label : value" rows on the back. */
  backRows: [string, string][];
  contactNumber: string;
};

// Sample student shown on the card (fictional name and details).
const SAMPLE_CARD: IdCardData = {
  isSample: true,
  firstName: 'Maria',
  lastName: 'Santos',
  program: 'BSIT',
  idNumber: '2026-00142',
  schoolYear: '2026–2027',
  photoUrl: samplePhoto,
  backRows: [
    ['Date of birth', 'May 14, 2008'],
    ['Blood type', 'O+'],
    ['Address', '123 Rizal Street, Brgy. San Isidro, Quezon City'],
    ['Emergency', 'Rosa Santos']
  ],
  contactNumber: '0917 555 0142'
};

const NAVY = '#0f2a4a';
const CYAN = '#1ea7ff';

// Pendulum tuning: stiffness pulls it back to center, damping makes a flick settle.
const STIFFNESS = 18;
const DAMPING = 1.2;
const IDLE_SWAY_DEG = 3.5;
const MAX_DEG = 35;
// A press that moves less than this is a tap (flip), not a drag (swing).
const TAP_SLOP_PX = 6;

function Straps() {
  // Each strap gets "CVUS" printed along it, like a branded school lanyard.
  const label = 'CVUS   '.repeat(6);
  return (
    <svg
      viewBox="0 0 120 200"
      className="h-[5.5rem] w-[3.3rem] [mask-image:linear-gradient(to_bottom,transparent,black_45%)] sm:h-52 sm:w-[7.8rem]"
      aria-hidden="true"
    >
      <defs>
        <path id="strap-left" d="M27 -40 L59 200" />
        <path id="strap-right" d="M93 -40 L61 200" />
        <pattern id="weave" width="3" height="3" patternUnits="userSpaceOnUse">
          <path d="M0 3L3 0" stroke="#000" strokeOpacity="0.12" strokeWidth="0.8" />
        </pattern>
      </defs>
      {/* back strap (darker) then front strap, meeting at the clip */}
      <polygon points="82,0 104,0 66,200 56,200" fill="#0f7fc8" />
      <polygon points="82,0 104,0 66,200 56,200" fill="url(#weave)" />
      <text fontSize="8.5" fontWeight="800" letterSpacing="1" fill="#ffffff" fillOpacity="0.55">
        <textPath href="#strap-right">{label}</textPath>
      </text>
      <polygon points="16,0 38,0 64,200 54,200" fill="#1ea7ff" />
      <polygon points="16,0 38,0 64,200 54,200" fill="url(#weave)" />
      <text fontSize="8.5" fontWeight="800" letterSpacing="1" fill="#ffffff" fillOpacity="0.9">
        <textPath href="#strap-left">{label}</textPath>
      </text>
    </svg>
  );
}

/** Metal swivel hook: ring on the strap, clasp that goes through the holder's slot. */
function Clip() {
  return (
    <svg viewBox="0 0 28 40" className="-mt-2 h-8 w-6 sm:h-10 sm:w-7" aria-hidden="true">
      <defs>
        <linearGradient id="metal" x1="0" x2="1">
          <stop offset="0" stopColor="#8d949c" />
          <stop offset="0.45" stopColor="#f2f4f6" />
          <stop offset="1" stopColor="#7d848c" />
        </linearGradient>
      </defs>
      <circle cx="14" cy="7" r="5" fill="none" stroke="url(#metal)" strokeWidth="2.6" />
      <rect x="9.5" y="12" width="9" height="6" rx="1.5" fill="url(#metal)" />
      <path d="M11 18v13a3 3 0 0 0 6 0V18" fill="none" stroke="url(#metal)" strokeWidth="3" />
      <rect x="12.5" y="21" width="3" height="8" rx="1.5" fill="#5f666e" />
    </svg>
  );
}

/** Clear plastic holder around a card face, with the slot the clip goes through and a moving glare. */
function Holder({children}: {children: ReactNode}) {
  return (
    <div className="absolute inset-0 rounded-[7%/4.5%] border border-white/70 bg-white/15 px-[4%] pb-[4%] pt-[11%] shadow-[0_24px_40px_-12px_rgba(0,0,0,0.7)]">
      <span className="absolute left-1/2 top-[3.5%] h-[3%] w-[30%] -translate-x-1/2 rounded-full bg-[#1b1c1f]/80 shadow-[inset_0_1px_2px_rgba(0,0,0,0.6)]" />
      <div className="relative h-full overflow-hidden rounded-[5%/3.2%] bg-[#f7f8fa] [container-type:inline-size]">
        {children}
      </div>
      {/* glare on the plastic; --sheen is set from the swing angle */}
      <div
        className="pointer-events-none absolute inset-0 rounded-[7%/4.5%]"
        style={{
          background:
            'linear-gradient(115deg, transparent calc(var(--sheen, 50%) - 20%), rgba(255,255,255,0.5) var(--sheen, 50%), transparent calc(var(--sheen, 50%) + 12%))'
        }}
      />
    </div>
  );
}

/** "Label : value" rows with the colons lined up, as printed on school IDs. */
function InfoRows({rows, className = ''}: {rows: [string, ReactNode][]; className?: string}) {
  return (
    <dl className={`grid grid-cols-[auto_auto_1fr] gap-x-[1.6cqw] gap-y-[1.2cqw] ${className}`}>
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt>{label}</dt>
          <dd>:</dd>
          <dd className="font-semibold">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Signature({className}: {className: string}) {
  return (
    <svg viewBox="0 0 72 22" className={className} aria-hidden="true">
      <path
        d="M3 17C5 8 7 3 9 9c1 4 2-3 4-5 1 6 2 12 4 8 2-4 4-2 5 1 1 3 3-4 5-4s1 5 3 5c3 0 4-8 7-6 2 2 0 7 3 6 3-1 4-5 7-4 2 1 1 5 4 4 4-1 7-4 10-3M15 20c14-3 32-3 54-6"
        fill="none"
        stroke={NAVY}
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CardFront({card}: {card: IdCardData}) {
  return (
    <div className="relative h-full bg-white text-[#14161a]">
      {/* navy top with a curved edge, cyan swoosh under it, gray corner bottom-left */}
      <svg viewBox="0 0 100 154" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <path d="M0 0H100V30C78 27 60 40 36 49 22 54 10 53 0 49Z" fill={NAVY} />
        <path d="M0 52C10 56 22 57 36 52 60 43 78 31 100 34V39C79 37 61 49 38 58 22 63 10 62 0 58Z" fill={CYAN} />
        <path d="M100 30C96 29.6 92 29.8 88 30.6 92 32 96 33 100 34Z" fill={CYAN} opacity="0.5" />
        <path d="M0 154V128L26 154Z" fill="#e9edf2" />
      </svg>

      <div className="absolute left-[6cqw] top-[6cqw] flex items-center gap-[3cqw]">
        <LogoMark className="h-[13cqw] w-[13cqw] shrink-0" />
        <div className="leading-none">
          <p className="text-[9cqw] font-extrabold tracking-tight text-white">CVUS</p>
          <p className="mt-[1.2cqw] text-[3.8cqw] font-medium text-white/80">Office of the Registrar</p>
        </div>
      </div>

      <div className="absolute left-1/2 top-[33cqw] h-[44cqw] w-[44cqw] -translate-x-1/2 rounded-full bg-white p-[1.8cqw] shadow-[0_0_0_0.8cqw_#1ea7ff]">
        {card.photoUrl ? (
          <img src={card.photoUrl} alt="" draggable={false} className="h-full w-full rounded-full object-cover" />
        ) : (
          <span className="grid h-full w-full place-items-center rounded-full bg-[#e9edf2] text-[14cqw] font-extrabold" style={{color: NAVY}}>
            {card.firstName[0]}
            {card.lastName[0]}
          </span>
        )}
      </div>

      <div className="absolute inset-x-0 top-[82cqw] text-center">
        <p className="text-[4.4cqw] text-[#6b7480]">Student ID Card</p>
        <p className="mt-[1.5cqw] text-[8.6cqw] font-extrabold uppercase leading-none tracking-tight">
          <span style={{color: NAVY}}>{card.firstName}</span> <span style={{color: CYAN}}>{card.lastName}</span>
        </p>
      </div>

      <InfoRows
        className="absolute left-[12cqw] top-[104cqw] text-[4.8cqw] leading-tight"
        rows={[
          ['Program', card.program],
          ['ID no.', card.idNumber],
          ['S.Y.', card.schoolYear]
        ]}
      />

      <div className="absolute bottom-[5cqw] right-[7cqw] text-center">
        <Signature className="mx-auto h-[8cqw] w-[28cqw]" />
        <p className="text-[4.6cqw] font-bold" style={{color: CYAN}}>
          Registrar
        </p>
      </div>
    </div>
  );
}

/** Flat drawing of a school building for the back of the card. */
function SchoolBuilding({className}: {className: string}) {
  return (
    <svg viewBox="0 0 140 62" className={className} aria-hidden="true">
      <rect x="0" y="56" width="140" height="2" fill="#cfd6de" />
      {/* wings */}
      <rect x="14" y="27" width="32" height="29" fill="#e9edf2" stroke="#b7c0ca" strokeWidth="0.6" />
      <rect x="94" y="27" width="32" height="29" fill="#e9edf2" stroke="#b7c0ca" strokeWidth="0.6" />
      {[18, 26, 34].flatMap(x => [32, 42].map(y => <rect key={`l${x}${y}`} x={x} y={y} width="5" height="6" fill={CYAN} opacity="0.55" />))}
      {[98, 106, 114].flatMap(x => [32, 42].map(y => <rect key={`r${x}${y}`} x={x} y={y} width="5" height="6" fill={CYAN} opacity="0.55" />))}
      {/* main hall with columns and pediment */}
      <rect x="46" y="20" width="48" height="36" fill="#f4f6f9" stroke="#b7c0ca" strokeWidth="0.6" />
      <polygon points="43,20 70,7 97,20" fill={NAVY} />
      <rect x="44" y="19" width="52" height="2.5" fill="#cfd6de" />
      {[50, 58, 78, 86].map(x => (
        <rect key={x} x={x} y="24" width="3" height="28" fill="#dfe4ea" />
      ))}
      <rect x="64" y="38" width="12" height="18" rx="6" fill={NAVY} />
      <rect x="44" y="52" width="52" height="4" fill="#cfd6de" />
      {/* flag */}
      <line x1="70" y1="7" x2="70" y2="0" stroke="#8d949c" strokeWidth="0.6" />
      <rect x="70" y="0" width="6" height="3.5" fill={CYAN} />
      {/* trees */}
      <circle cx="8" cy="49" r="6" fill="#4fae9c" />
      <rect x="7.4" y="53" width="1.2" height="4" fill="#6b5a45" />
      <circle cx="132" cy="49" r="6" fill="#4fae9c" />
      <rect x="131.4" y="53" width="1.2" height="4" fill="#6b5a45" />
    </svg>
  );
}

function CardBack({card}: {card: IdCardData}) {
  return (
    <div className="relative h-full bg-white text-[#14161a]">
      <InfoRows
        className="px-[7cqw] pt-[8cqw] text-[4.4cqw] leading-snug"
        rows={card.backRows}
      />
      <p className="mt-[3cqw] px-[7cqw] text-[4.4cqw]">
        Contact no. : <span className="text-[6.2cqw] font-extrabold tracking-tight">{card.contactNumber}</span>
      </p>

      <SchoolBuilding className="absolute left-1/2 top-[78cqw] w-[80cqw] -translate-x-1/2" />

      {/* navy and cyan wave along the bottom */}
      <div className="absolute inset-x-0 bottom-0 h-[44cqw]">
        <svg viewBox="0 0 100 44" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <path d="M0 10C30 2 60 14 100 4V44H0Z" fill={CYAN} />
          <path d="M0 16C32 8 62 20 100 10V44H0Z" fill={NAVY} />
        </svg>
        <div className="relative px-[7cqw] pt-[15cqw] text-[3.8cqw] leading-relaxed text-white">
          <p className="font-semibold">If found, please return to the CVUS Registrar’s Office.</p>
          <p className="text-white/75">This card is not transferable. Wear it visibly inside the campus.</p>
        </div>
      </div>
    </div>
  );
}

/**
 * A lanyard with a sample student ID that sways on its own, can be dragged and flicked, and flips on tap.
 * Pure CSS 3D + a small spring loop; transforms are written to the DOM directly so React doesn't re-render per frame.
 */
export function IdLanyard({card = SAMPLE_CARD}: {card?: IdCardData}) {
  const swingRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLButtonElement>(null);
  const [flipped, setFlipped] = useState(false);
  const state = useRef({angle: 0, velocity: 0, dragging: false, startX: 0, startAngle: 0, lastAngle: 0, lastTime: 0, moved: 0});

  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const apply = (angle: number) => {
      // Hanging from the top: a positive (rightward) angle is a counter-clockwise turn.
      if (swingRef.current) swingRef.current.style.transform = `rotateZ(${-angle}deg) rotateY(${angle * 0.6}deg)`;
      if (cardRef.current) {
        cardRef.current.style.transform = `rotateY(${angle * 0.5 - 8}deg)`;
        cardRef.current.style.setProperty('--sheen', `${50 + angle * 2.5}%`);
      }
    };

    if (reduceMotion) {
      apply(0);
      return;
    }

    let frame = 0;
    let previous = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - previous) / 1000, 1 / 30);
      previous = now;
      const s = state.current;
      if (!s.dragging) {
        const target = IDLE_SWAY_DEG * Math.sin(now / 900);
        s.velocity += (-STIFFNESS * (s.angle - target) - DAMPING * s.velocity) * dt;
        s.angle += s.velocity * dt;
      }
      apply(s.angle);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  function onPointerDown(e: ReactPointerEvent<HTMLButtonElement>) {
    const s = state.current;
    s.dragging = true;
    s.startX = e.clientX;
    s.startAngle = s.angle;
    s.lastAngle = s.angle;
    s.lastTime = performance.now();
    s.velocity = 0;
    s.moved = 0;
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: ReactPointerEvent<HTMLButtonElement>) {
    const s = state.current;
    if (!s.dragging) return;
    const now = performance.now();
    s.moved = Math.max(s.moved, Math.abs(e.clientX - s.startX));
    s.angle = Math.max(-MAX_DEG, Math.min(MAX_DEG, s.startAngle + (e.clientX - s.startX) * 0.25));
    const dt = (now - s.lastTime) / 1000;
    if (dt > 0) s.velocity = (s.angle - s.lastAngle) / dt;
    s.lastAngle = s.angle;
    s.lastTime = now;
  }

  function onPointerUp() {
    const s = state.current;
    s.dragging = false;
    s.velocity = Math.max(-300, Math.min(300, s.velocity));
  }

  // Runs for taps and for Enter/Space; a real drag is not a flip.
  function onClick() {
    if (state.current.moved < TAP_SLOP_PX) setFlipped(f => !f);
    state.current.moved = 0;
  }

  return (
    <div className="[perspective:1100px]">
      <div ref={swingRef} className="flex origin-top flex-col items-center [transform-style:preserve-3d] will-change-transform">
        <Straps />
        <Clip />

        <button
          ref={cardRef}
          type="button"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onClick={onClick}
          aria-pressed={flipped}
          aria-label={`${card.isSample ? 'Sample student ID' : 'Your student ID'} of ${card.firstName} ${card.lastName}, ${card.program}. Press to flip the card.`}
          className="relative -mt-3 aspect-[60/100] w-44 cursor-grab touch-pan-y select-none rounded-[7%/4.5%] text-left [transform-style:preserve-3d] active:cursor-grabbing sm:w-60"
        >
          <div
            className="absolute inset-0 transition-transform duration-700 [transform-style:preserve-3d] motion-reduce:transition-none"
            style={{transform: `rotateY(${flipped ? 180 : 0}deg)`}}
          >
            <div className="absolute inset-0 [backface-visibility:hidden] [transform:translateZ(2px)]">
              <Holder>
                <CardFront card={card} />
              </Holder>
            </div>
            <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)_translateZ(2px)]">
              <Holder>
                <CardBack card={card} />
              </Holder>
            </div>
            {/* side edges give the holder real thickness when it turns */}
            <div className="absolute inset-y-[6%] -left-[2px] w-1 bg-white/40 [transform:rotateY(90deg)]" />
            <div className="absolute inset-y-[6%] -right-[2px] w-1 bg-white/40 [transform:rotateY(90deg)]" />
          </div>
        </button>
      </div>
    </div>
  );
}
