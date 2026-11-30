import {Link} from 'react-router-dom';
import {PROGRAMS, PROGRAM_NAMES} from '../../lib/enrollment';
import {homePathFor, useAuthStore} from '../../stores/authStore';

const HERO_BUTTON = 'inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold';
const HERO_PRIMARY = `${HERO_BUTTON} bg-white text-brand-900 hover:bg-brand-50`;
const HERO_SECONDARY = `${HERO_BUTTON} border border-white/40 text-white hover:bg-white/10`;

const STEPS = [
  {title: 'Create an account', text: 'Sign up and verify your email.'},
  {title: 'Fill in the form', text: 'Enter your details and upload your requirements.'},
  {title: 'Wait for the result', text: 'Faculty review your application.'},
  {title: 'Get your letter', text: 'Your confirmation letter arrives by email.'}
];

export default function HomePage() {
  const user = useAuthStore(s => s.user);

  return (
    <div className="space-y-12">
      <section className="rounded-3xl bg-brand-900 px-6 py-12 text-white sm:px-12 sm:py-16">
        <p className="text-sm font-semibold uppercase tracking-wider text-brand-100">Admissions are open</p>
        <h1 className="mt-3 max-w-2xl text-3xl font-bold leading-tight sm:text-4xl">
          Start your college journey with us.
        </h1>
        <p className="mt-4 max-w-xl text-brand-100">
          Apply online in minutes. Submit your requirements, track your application, and receive your result without
          visiting the campus.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          {user ? (
            <Link to={homePathFor(user)} className={HERO_PRIMARY}>
              Go to my page
            </Link>
          ) : (
            <>
              <Link to="/sign-up" className={HERO_PRIMARY}>
                Apply now
              </Link>
              <Link to="/sign-in" className={HERO_SECONDARY}>
                Sign in
              </Link>
            </>
          )}
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold text-slate-900">How it works</h2>
        <ol className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, i) => (
            <li key={step.title} className="rounded-2xl border border-slate-200 bg-white p-5">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-50 text-sm font-bold text-brand-700">
                {i + 1}
              </span>
              <h3 className="mt-3 font-semibold text-slate-900">{step.title}</h3>
              <p className="mt-1 text-sm text-slate-500">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h2 className="text-xl font-semibold text-slate-900">Programs offered</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {PROGRAMS.map(program => (
            <li key={program} className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="font-semibold text-brand-700">{program}</p>
              <p className="mt-1 text-xs text-slate-500">{PROGRAM_NAMES[program]}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
