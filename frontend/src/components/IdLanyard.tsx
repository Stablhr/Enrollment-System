import {useEffect, useRef} from 'react';
import type {PointerEvent as ReactPointerEvent} from 'react';
import {LogoMark} from './LogoMark';

// Sample student shown on the card (fictional).
const SAMPLE = {
  name: 'Maria Santos',
  program: 'BS Information Technology',
  idNumber: '2026-00142',
  schoolYear: 'S.Y. 2026–2027'
};

// Pendulum tuning: stiffness pulls it back to center, damping makes a flick settle.
const STIFFNESS = 18;
const DAMPING = 1.2;
const IDLE_SWAY_DEG = 3.5;
const MAX_DEG = 35;

/** Barcode stripes derived from the ID number so they look fixed, not random each render. */
const BARS = SAMPLE.idNumber
  .replace(/\D/g, '')
  .split('')
  .flatMap(d => [1 + (Number(d) % 3), 1 + ((Number(d) * 7) % 2)]);

function Straps() {
  return (
    <svg
      viewBox="0 0 120 200"
      preserveAspectRatio="none"
      className="h-24 w-24 [mask-image:linear-gradient(to_bottom,transparent,black_45%)] sm:h-52 sm:w-28"
      aria-hidden="true"
    >
      {/* back strap (darker) then front strap, meeting at the clip */}
      <polygon points="82,0 104,0 66,200 56,200" fill="#0f7fc8" />
      <polygon points="16,0 38,0 64,200 54,200" fill="#1ea7ff" />
      <polygon points="16,0 22,0 56,200 54,200" fill="#ffffff" opacity="0.25" />
    </svg>
  );
}

function CardFront() {
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl bg-[#f3f5f8] text-[#14161a]">
      {/* slot where the lanyard clip goes through */}
      <div className="relative bg-brand-600 px-4 pb-3 pt-5 sm:pt-6">
        <span className="absolute left-1/2 top-2 h-1.5 w-10 -translate-x-1/2 rounded-full bg-[#0d4f7a]" />
        <p className="flex items-center gap-1.5 text-sm font-bold text-brand-900 sm:text-base">
          {/* inverted mark so it shows on the cyan band */}
          <LogoMark className="h-5 w-5" tile="#0a1620" ink="#1ea7ff" />
          CVUS
        </p>
        <p className="text-[10px] font-medium text-brand-900/80 sm:text-xs">Student identification</p>
      </div>

      <div className="flex flex-1 flex-col items-center px-4 pt-4 text-center">
        <div className="grid h-20 w-20 place-items-center overflow-hidden rounded-xl bg-[#d9dee5] sm:h-24 sm:w-24">
          <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
            <circle cx="32" cy="24" r="12" fill="#9aa3ae" />
            <path d="M8 64c2-14 12-22 24-22s22 8 24 22Z" fill="#9aa3ae" />
          </svg>
        </div>
        <p className="mt-3 text-base font-bold leading-tight sm:text-lg">{SAMPLE.name}</p>
        <p className="mt-0.5 text-[11px] text-[#5b6370] sm:text-xs">{SAMPLE.program}</p>

        <dl className="mt-3 grid w-full grid-cols-2 gap-2 text-left text-[10px] sm:text-[11px]">
          <div>
            <dt className="text-[#7a828e]">ID number</dt>
            <dd className="font-semibold">{SAMPLE.idNumber}</dd>
          </div>
          <div>
            <dt className="text-[#7a828e]">Valid for</dt>
            <dd className="font-semibold">{SAMPLE.schoolYear}</dd>
          </div>
        </dl>

        <div className="mt-auto flex h-8 w-full items-stretch justify-center gap-[2px] pb-4" aria-hidden="true">
          {BARS.map((w, i) => (
            <span key={i} className="bg-[#14161a]" style={{width: w * 2, opacity: i % 3 === 2 ? 0 : 1}} />
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * A lanyard with a sample student ID that sways on its own and can be dragged and flicked.
 * Pure CSS 3D + a small spring loop; transforms are written to the DOM directly so React doesn't re-render per frame.
 */
export function IdLanyard() {
  const swingRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const state = useRef({angle: 0, velocity: 0, dragging: false, startX: 0, startAngle: 0, lastAngle: 0, lastTime: 0});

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

  function onPointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    const s = state.current;
    s.dragging = true;
    s.startX = e.clientX;
    s.startAngle = s.angle;
    s.lastAngle = s.angle;
    s.lastTime = performance.now();
    s.velocity = 0;
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    const s = state.current;
    if (!s.dragging) return;
    const now = performance.now();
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

  return (
    <div className="[perspective:1100px]" role="img" aria-label={`Sample student ID card for ${SAMPLE.name}, ${SAMPLE.program}`}>
      <div ref={swingRef} className="flex origin-top flex-col items-center [transform-style:preserve-3d] will-change-transform">
        <Straps />
        {/* clip joining the strap to the card */}
        <div className="-mt-1 h-5 w-7 rounded-md bg-gradient-to-b from-[#e8ebef] to-[#aeb5bd] shadow" aria-hidden="true" />
        <div className="-mt-1 h-3 w-3 rounded-b-sm bg-[#c9ced5]" aria-hidden="true" />

        <div
          ref={cardRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          className="relative -mt-1 aspect-[54/86] w-40 cursor-grab touch-pan-y select-none [transform-style:preserve-3d] active:cursor-grabbing sm:w-56"
        >
          <div className="absolute inset-0 [backface-visibility:hidden] [transform:translateZ(2px)]">
            <CardFront />
            {/* light sheen that slides across as the card turns */}
            <div
              className="pointer-events-none absolute inset-0 rounded-2xl"
              style={{
                background:
                  'linear-gradient(105deg, transparent calc(var(--sheen, 50%) - 25%), rgba(255,255,255,0.45) var(--sheen, 50%), transparent calc(var(--sheen, 50%) + 25%))'
              }}
            />
          </div>
          {/* back and side edges give the card real thickness when it turns */}
          <div className="absolute inset-0 rounded-2xl bg-[#c7ccd3] [transform:rotateY(180deg)_translateZ(2px)]" />
          <div className="absolute inset-y-3 -left-[2px] w-1 bg-[#b9bfc7] [transform:rotateY(90deg)]" />
          <div className="absolute inset-y-3 -right-[2px] w-1 bg-[#b9bfc7] [transform:rotateY(90deg)]" />
        </div>
      </div>
    </div>
  );
}
