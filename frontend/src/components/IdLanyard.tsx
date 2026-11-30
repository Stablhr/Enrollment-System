import {useEffect, useRef, useState} from 'react';
import type {PointerEvent as ReactPointerEvent, ReactNode} from 'react';
import {LogoMark} from './LogoMark';
import samplePhoto from '../assets/sample-student.jpg';

// Sample student shown on the card (fictional name and details).
const SAMPLE = {
  firstName: 'Maria',
  middleInitial: 'L.',
  lastName: 'Santos',
  program: 'BS Information Technology',
  yearLevel: '1st Year',
  idNumber: '2026-00142',
  validUntil: 'May 2027',
  emergencyName: 'Rosa Santos',
  emergencyPhone: '0917 555 0142'
};

// Pendulum tuning: stiffness pulls it back to center, damping makes a flick settle.
const STIFFNESS = 18;
const DAMPING = 1.2;
const IDLE_SWAY_DEG = 3.5;
const MAX_DEG = 35;
// A press that moves less than this is a tap (flip), not a drag (swing).
const TAP_SLOP_PX = 6;

/** Barcode stripes derived from the ID number so they look fixed, not random each render. */
const BARS = SAMPLE.idNumber
  .replace(/\D/g, '')
  .split('')
  .flatMap(d => [1 + (Number(d) % 3), 1 + ((Number(d) * 7) % 2)]);

/**
 * QR-style code for the sample card: real finder squares and timing lines, filler modules seeded from the ID.
 * shortcut: decorative only, not a scannable QR code; use a QR library if it ever needs to scan.
 */
const QR_PATH = (() => {
  const n = 25;
  let seed = Number(SAMPLE.idNumber.replace(/\D/g, ''));
  const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const inFinder = (x: number, y: number) => (x < 8 && y < 8) || (x >= n - 8 && y < 8) || (x < 8 && y >= n - 8);
  const finder = (x: number, y: number) => {
    const fx = x >= n - 8 ? x - (n - 7) : x;
    const fy = y >= n - 8 ? y - (n - 7) : y;
    if (fx < 0 || fy < 0 || fx > 6 || fy > 6) return false;
    return fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx >= 2 && fx <= 4 && fy >= 2 && fy <= 4);
  };
  let d = '';
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const on = inFinder(x, y) ? finder(x, y) : x === 6 || y === 6 ? (x + y) % 2 === 0 : rand() > 0.52;
      if (on) d += `M${x} ${y}h1v1h-1z`;
    }
  }
  return d;
})();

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

/** Wavy security print behind the card text, as on printed IDs. */
function SecurityPattern() {
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
      <defs>
        <pattern id="guilloche" width="40" height="9" patternUnits="userSpaceOnUse">
          <path d="M0 4.5Q10 0 20 4.5T40 4.5" fill="none" stroke="#1ea7ff" strokeOpacity="0.16" strokeWidth="0.6" />
          <path d="M0 6Q10 9 20 6T40 6" fill="none" stroke="#0a1620" strokeOpacity="0.05" strokeWidth="0.5" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#guilloche)" />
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

function Field({label, value}: {label: string; value: string}) {
  return (
    <div>
      <dt className="text-[3.6cqw] uppercase tracking-wide text-[#7a828e]">{label}</dt>
      <dd className="text-[4.6cqw] font-semibold leading-tight text-[#14161a]">{value}</dd>
    </div>
  );
}

function CardFront() {
  return (
    <div className="relative flex h-full flex-col text-[#14161a]">
      <SecurityPattern />
      <LogoMark className="pointer-events-none absolute -right-[12%] bottom-[8%] h-[70cqw] w-[70cqw] opacity-[0.05]" tile="transparent" ink="#0a1620" />

      <header className="relative flex items-center gap-[3cqw] bg-[#0a1620] px-[5cqw] py-[3.5cqw]">
        <LogoMark className="h-[11cqw] w-[11cqw] shrink-0" />
        <div className="leading-none">
          <p className="text-[7cqw] font-extrabold tracking-tight text-white">CVUS</p>
          <p className="mt-[1cqw] text-[3.6cqw] font-medium text-brand-600">Student Identification Card</p>
        </div>
      </header>
      <div className="h-[1.6cqw] bg-brand-600" />

      <div className="relative flex flex-1 flex-col px-[6cqw] pt-[5cqw]">
        <div className="mx-auto h-[38cqw] w-[32cqw] overflow-hidden rounded-[1.5cqw] border-[0.8cqw] border-white shadow-[0_0_0_0.3cqw_#c9ced5]">
          <img src={samplePhoto} alt="" draggable={false} className="h-full w-full object-cover" />
        </div>

        <p className="mt-[4cqw] text-center text-[7.4cqw] font-extrabold uppercase leading-none tracking-tight">
          {SAMPLE.lastName}
        </p>
        <p className="mt-[1cqw] text-center text-[4.8cqw] font-medium leading-none text-[#3a414b]">
          {SAMPLE.firstName} {SAMPLE.middleInitial}
        </p>

        <dl className="mt-[4cqw] grid grid-cols-2 gap-x-[3cqw] gap-y-[2.5cqw]">
          <Field label="Student no." value={SAMPLE.idNumber} />
          <Field label="Year level" value={SAMPLE.yearLevel} />
          <div className="col-span-2">
            <Field label="Program" value={SAMPLE.program} />
          </div>
        </dl>

        <div className="mt-auto flex items-end justify-between gap-[3cqw] pb-[5cqw]">
          <div className="flex-1">
            <svg viewBox="0 0 72 22" className="h-[8cqw] w-[30cqw]" aria-hidden="true">
              <path
                d="M3 17C5 8 7 3 9 9c1 4 2-3 4-5 1 6 2 12 4 8 2-4 4-2 5 1 1 3 3-4 5-4s1 5 3 5c3 0 4-8 7-6 2 2 0 7 3 6 3-1 4-5 7-4 2 1 1 5 4 4 4-1 7-4 10-3M15 20c14-3 32-3 54-6"
                fill="none"
                stroke="#1b2a6b"
                strokeWidth="1.3"
                strokeLinecap="round"
              />
            </svg>
            <div className="border-t-[0.3cqw] border-[#9aa3ae] pt-[0.8cqw] text-[3.2cqw] text-[#7a828e]">
              Student’s signature
            </div>
          </div>
          <div className="text-right">
            <svg viewBox="0 0 25 25" className="ml-auto h-[17cqw] w-[17cqw]" shapeRendering="crispEdges" aria-hidden="true">
              <rect width="25" height="25" fill="#fff" />
              <path d={QR_PATH} fill="#14161a" />
            </svg>
            <p className="mt-[0.8cqw] text-[3.2cqw] text-[#7a828e]">Valid until {SAMPLE.validUntil}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function CardBack() {
  return (
    <div className="relative flex h-full flex-col text-[#14161a]">
      <SecurityPattern />
      <div className="relative bg-[#0a1620] px-[5cqw] py-[3.5cqw] text-center text-[4cqw] font-semibold text-white">
        If found, please return to the CVUS Registrar’s Office.
      </div>
      <div className="h-[1.6cqw] bg-brand-600" />

      <div className="relative flex flex-1 flex-col px-[6cqw] pt-[6cqw] text-[4cqw] leading-snug">
        <p className="text-[3.6cqw] uppercase tracking-wide text-[#7a828e]">In case of emergency, contact</p>
        <p className="mt-[1cqw] text-[5cqw] font-semibold">{SAMPLE.emergencyName}</p>
        <p className="text-[4.4cqw] text-[#3a414b]">{SAMPLE.emergencyPhone}</p>

        <ul className="mt-[5cqw] list-disc space-y-[1.5cqw] pl-[4cqw] text-[3.6cqw] text-[#3a414b]">
          <li>This card is the property of CVUS and is not transferable.</li>
          <li>Wear it visibly while inside the campus.</li>
          <li>Report a lost card to the Registrar’s Office right away.</li>
        </ul>

        <div className="mt-[6cqw] w-[55%]">
          <svg viewBox="0 0 72 22" className="h-[7cqw] w-full" aria-hidden="true">
            <path d="M3 15c5-9 9-11 12-3s6 5 9-2 6-2 7 4 5 1 8-4 4 6 9 3 8-5 18-2" fill="none" stroke="#14161a" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
          <div className="border-t-[0.3cqw] border-[#9aa3ae] pt-[0.8cqw] text-[3.2cqw] text-[#7a828e]">Registrar</div>
        </div>

        <div className="mt-auto pb-[5cqw] text-center">
          <div className="flex h-[11cqw] items-stretch justify-center gap-[0.6cqw]" aria-hidden="true">
            {BARS.map((w, i) => (
              <span key={i} className="bg-[#14161a]" style={{width: `${w * 0.7}cqw`, opacity: i % 3 === 2 ? 0 : 1}} />
            ))}
          </div>
          <p className="mt-[1cqw] font-mono text-[3.6cqw] tracking-[0.3em]">{SAMPLE.idNumber}</p>
        </div>
      </div>
    </div>
  );
}

/**
 * A lanyard with a sample student ID that sways on its own, can be dragged and flicked, and flips on tap.
 * Pure CSS 3D + a small spring loop; transforms are written to the DOM directly so React doesn't re-render per frame.
 */
export function IdLanyard() {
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
          aria-label={`Sample student ID of ${SAMPLE.firstName} ${SAMPLE.lastName}, ${SAMPLE.program}. Press to flip the card.`}
          className="relative -mt-3 aspect-[60/100] w-44 cursor-grab touch-pan-y select-none rounded-[7%/4.5%] text-left [transform-style:preserve-3d] active:cursor-grabbing sm:w-60"
        >
          <div
            className="absolute inset-0 transition-transform duration-700 [transform-style:preserve-3d] motion-reduce:transition-none"
            style={{transform: `rotateY(${flipped ? 180 : 0}deg)`}}
          >
            <div className="absolute inset-0 [backface-visibility:hidden] [transform:translateZ(2px)]">
              <Holder>
                <CardFront />
              </Holder>
            </div>
            <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)_translateZ(2px)]">
              <Holder>
                <CardBack />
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
