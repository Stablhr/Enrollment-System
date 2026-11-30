import type {ReactNode} from 'react';
import {Link} from 'react-router-dom';
import {SectionHeading} from '../../components/SectionHeading';
import {StatusBadge} from '../../components/StatusBadge';
import {buttonClass, secondaryButtonClass} from '../../components/FormField';
import {DOCUMENT_KINDS, DOCUMENT_LABELS, PROGRAMS, PROGRAM_NAMES} from '../../lib/enrollment';
import type {Program} from '../../lib/enrollment';
import {homePathFor, useAuthStore} from '../../stores/authStore';

const PROGRAM_CODES: Record<Program, string> = {
  BSIT: 'BSIT',
  BSCS: 'BSCS',
  BSBA: 'BSBA',
  BSBM: 'BSBM',
  HRM: 'HRM',
  Education: 'EDUC',
  'Multimedia Arts': 'MMA',
  'Contemporary Music': 'MUSIC',
  Accounting: 'ACCT',
  Criminology: 'CRIM'
};

// Each home section fills the screen below the sticky header (4rem + 1px border) and centers its content.
const SCREEN = "flex min-h-[calc(100svh-4rem-1px)] flex-col justify-center py-8 sm:py-12";

const icon = (path: ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7" aria-hidden="true">
    {path}
  </svg>
);

const STEPS = [
  {
    title: 'Create your account',
    text: 'Sign up with your email and confirm it with the 6-digit code we send you.',
    icon: icon(<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM19 8v6M22 11h-6" />)
  },
  {
    title: 'Fill in the form',
    text: 'Pick your program, enter your details, and upload your four requirements.',
    icon: icon(<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M12 18v-6M9 15l3-3 3 3" />)
  },
  {
    title: 'Faculty review',
    text: 'The admissions faculty checks your grades and documents. You can follow the status anytime.',
    icon: icon(<path d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM12 6v6l4 2" />)
  },
  {
    title: 'Get your letter',
    text: 'Your confirmation letter arrives by email and stays on your page.',
    icon: icon(<path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM22 6l-10 7L2 6" />)
  }
];

/** A sample result card: shows visitors what they will get, the way a product shot would. */
function ResultPreview() {
  return (
    <div className="relative w-60 rotate-[-4deg] rounded-2xl border border-edge bg-card p-4 shadow-2xl shadow-black/60 sm:w-80 sm:p-5">
      <div className="flex items-center justify-between">
        <span className="text-xs text-mist">Application result</span>
        <StatusBadge status="qualified" />
      </div>
      <p className="mt-4 text-lg font-semibold text-white">Maria Santos</p>
      <p className="text-sm text-mist">BS Information Technology</p>
      <div className="mt-4 space-y-2 border-t border-edge pt-4" aria-hidden="true">
        <span className="block h-2 w-full rounded-full bg-raised" />
        <span className="block h-2 w-5/6 rounded-full bg-raised" />
        <span className="block h-2 w-2/3 rounded-full bg-raised" />
      </div>
      <p className="mt-4 text-xs text-mist">Letter sent to your email</p>
    </div>
  );
}

export default function HomePage() {
  const user = useAuthStore(s => s.user);
  const applyTarget = user ? homePathFor(user) : '/sign-up';

  return (
    <div>
      {/* Hero */}
      <section className="relative grid min-h-[calc(100svh-4rem-1px)] content-center items-center gap-6 py-8 md:grid-cols-[1.1fr_1fr] md:gap-12">
        <div className="relative z-10">
          <h1 className="text-[2.5rem] font-bold leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-6xl">
            Apply to college without leaving home.
          </h1>
          <p className="mt-4 text-base text-mist sm:mt-5 sm:text-lg">First-year admissions for ten programs, from BSIT to Criminology.</p>
          <p className="mt-3 hidden max-w-md text-sm leading-relaxed text-mist sm:block">
            Send your application and requirements online, follow its status, and receive your confirmation letter by
            email once the faculty has decided.
          </p>
          <div className="mt-6 flex flex-wrap gap-3 sm:mt-8">
            <Link to={applyTarget} className={`${buttonClass} px-6 py-3`}>
              {user ? 'Go to my page' : 'Start my application'}
            </Link>
            {!user && (
              <Link to="/sign-in" className={`${secondaryButtonClass} px-6 py-3`}>
                I already applied
              </Link>
            )}
          </div>
        </div>

        <div className="relative flex min-h-[15rem] items-center justify-center sm:min-h-[22rem] md:justify-end">
          <span
            aria-hidden="true"
            className="vertical-word absolute right-0 top-1/2 -translate-y-1/2 select-none text-[4.25rem] font-extrabold leading-none tracking-tighter text-brand-600 sm:text-[7rem] lg:text-[8.5rem]"
          >
            ENROLL
          </span>
          <div className="relative mr-16 sm:mr-0 md:mr-24 lg:mr-36">
            <ResultPreview />
          </div>
        </div>
      </section>

      {/* Programs */}
      <section className={SCREEN}>
        <SectionHeading watermark="Programs" title="Which program are you applying for?">
          Ten undergraduate programs accept first-year applicants this school year.
        </SectionHeading>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
          {PROGRAMS.map(program => (
            <li key={program}>
              <Link
                to={applyTarget}
                className="group flex h-full flex-col justify-between rounded-2xl border border-edge bg-card px-4 py-3 transition-colors hover:border-brand-600 sm:p-5"
              >
                <span className="text-xl font-bold tracking-tight text-white group-hover:text-brand-600 sm:text-2xl">
                  {PROGRAM_CODES[program]}
                </span>
                <span className="mt-1 text-xs text-mist sm:mt-6 sm:text-sm">{PROGRAM_NAMES[program]}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Steps */}
      <section className={SCREEN}>
        <SectionHeading watermark="Process" title="Four steps from sign-up to result" />
        <ol className="grid gap-4 md:grid-cols-2">
          {STEPS.map((step, i) => (
            <li key={step.title} className="flex gap-4 rounded-2xl border border-edge bg-card p-4 sm:gap-5 sm:p-6">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600 sm:h-14 sm:w-14">
                {step.icon}
              </span>
              <div>
                <h3 className="font-semibold text-white">
                  <span className="mr-2 text-brand-600">{i + 1}.</span>
                  {step.title}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-mist">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Requirements */}
      <section className={SCREEN}>
        <SectionHeading watermark="Prepare" title="Have these ready before you start">
          Scan or take a clear photo of each one. JPG, PNG or PDF, up to 1 MB each.
        </SectionHeading>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {DOCUMENT_KINDS.map(kind => (
            <div key={kind} className="rounded-2xl border border-dashed border-edge p-4 text-center sm:p-5">
              <p className="font-medium text-fog">{DOCUMENT_LABELS[kind]}</p>
            </div>
          ))}
        </div>
        <div className="mt-10 text-center">
          <Link to={applyTarget} className={`${buttonClass} px-8 py-3`}>
            {user ? 'Go to my page' : 'Start my application'}
          </Link>
        </div>
      </section>
    </div>
  );
}
