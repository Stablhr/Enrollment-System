import {useState} from 'react';
import type {ReactNode} from 'react';
import {Link, NavLink, Outlet, useLocation, useNavigate} from 'react-router-dom';
import {PROGRAMS} from '../lib/enrollment';
import {LogoMark} from './LogoMark';
import {useAuthStore} from '../stores/authStore';

const YEAR = new Date().getFullYear();

const LINKS = {
  guest: [
    {to: '/', label: 'Home'},
    {to: '/sign-up', label: 'Apply'}
  ],
  user: [{to: '/student', label: 'My application'}],
  admin: [
    {to: '/faculty', label: 'Dashboard'},
    {to: '/faculty/applicants', label: 'Applicants'}
  ]
};

export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-white" aria-label="CVUS home">
      <LogoMark />
      CVUS
    </Link>
  );
}

export function AppLayout() {
  const {user, signOut} = useAuthStore();
  const navigate = useNavigate();
  const {pathname} = useLocation();
  const isHome = pathname === '/';
  const [menuOpen, setMenuOpen] = useState(false);
  const links = LINKS[user?.type ?? 'guest'];

  async function handleSignOut() {
    setMenuOpen(false);
    await signOut();
    navigate('/sign-in');
  }

  // Active link: accent text plus a short bar underneath, like a tab.
  const linkClass = ({isActive}: {isActive: boolean}) =>
    `relative block px-1 py-2 text-sm font-medium transition-colors md:flex md:h-16 md:items-center md:py-0 ${
      isActive
        ? 'text-brand-600 md:after:absolute md:after:inset-x-1 md:after:bottom-0 md:after:h-0.5 md:after:rounded-full md:after:bg-brand-600'
        : 'text-mist hover:text-white'
    }`;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 border-b border-edge/60 bg-night/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Logo />

          <button
            type="button"
            className="rounded-md p-2 text-mist hover:bg-raised md:hidden"
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(open => !open)}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <nav
            className={`${menuOpen ? 'flex animate-menu-in md:animate-none' : 'hidden'} absolute inset-x-0 top-full flex-col gap-1 border-b border-edge bg-night p-4 md:static md:flex md:flex-row md:items-center md:gap-8 md:border-0 md:bg-transparent md:p-0`}
          >
            {links.map(link => (
              <NavLink key={link.to} to={link.to} end className={linkClass} onClick={() => setMenuOpen(false)}>
                {link.label}
              </NavLink>
            ))}
            {user ? (
              <div className="mt-2 flex items-center gap-4 border-t border-edge pt-3 md:mt-0 md:border-0 md:pt-0">
                <span className="text-sm text-mist">
                  {user.firstName} <span className="text-dim">({user.type === 'admin' ? 'Faculty' : 'Student'})</span>
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="rounded-md border border-fog/40 px-4 py-1.5 text-sm font-medium text-fog hover:border-brand-600 hover:text-brand-600"
                >
                  Sign out
                </button>
              </div>
            ) : (
              <Link
                to="/sign-in"
                onClick={() => setMenuOpen(false)}
                className="mt-2 rounded-md border border-fog/40 px-4 py-1.5 text-center text-sm font-medium text-fog hover:border-brand-600 hover:text-brand-600 md:mt-0"
              >
                Sign in
              </Link>
            )}
          </nav>
        </div>
      </header>

      {/* The home page sections size themselves to the screen, so it gets no extra padding. */}
      <main className={`mx-auto w-full max-w-6xl flex-1 px-4 ${isHome ? "" : "py-10"}`}>
        {/* Keyed by path so each page change replays the fade-up. */}
        <div key={pathname} className="animate-page-in">
          <Outlet />
        </div>
      </main>

      <footer className={`bg-deep ${isHome ? "" : "mt-16"}`}>
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Logo />
            <p className="mt-3 max-w-xs text-sm text-mist">
              Online admissions for incoming college freshmen. Apply, upload your requirements, and get your result by
              email.
            </p>
          </div>
          <FooterColumn title="Programs">
            {PROGRAMS.slice(0, 5).map(p => (
              <li key={p}>{p}</li>
            ))}
          </FooterColumn>
          <FooterColumn title="More programs">
            {PROGRAMS.slice(5).map(p => (
              <li key={p}>{p}</li>
            ))}
          </FooterColumn>
          <FooterColumn title="Help">
            <li>
              <Link to="/sign-up" className="hover:text-white">
                Create an account
              </Link>
            </li>
            <li>
              <Link to="/sign-in" className="hover:text-white">
                Check my application
              </Link>
            </li>
            <li>
              <Link to="/forgot-password" className="hover:text-white">
                Reset my password
              </Link>
            </li>
          </FooterColumn>
        </div>
        <p className="border-t border-edge/60 py-5 text-center text-xs text-dim">© {YEAR} CVUS</p>
      </footer>
    </div>
  );
}

function FooterColumn({title, children}: {title: string; children: ReactNode}) {
  return (
    <div>
      <h2 className="text-sm font-semibold text-white">{title}</h2>
      <ul className="mt-3 space-y-2 text-sm text-mist">{children}</ul>
    </div>
  );
}
