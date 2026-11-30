import {useState} from 'react';
import {Link, NavLink, Outlet, useNavigate} from 'react-router-dom';
import {useAuthStore} from '../stores/authStore';

const YEAR = new Date().getFullYear();

const LINKS = {
  guest: [
    {to: '/', label: 'Home'},
    {to: '/sign-in', label: 'Sign in'},
    {to: '/sign-up', label: 'Apply now'}
  ],
  user: [{to: '/student', label: 'My application'}],
  admin: [
    {to: '/faculty', label: 'Dashboard'},
    {to: '/faculty/applicants', label: 'Applicants'}
  ]
};

export function AppLayout() {
  const {user, signOut} = useAuthStore();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const links = LINKS[user?.type ?? 'guest'];

  async function handleSignOut() {
    await signOut();
    navigate('/sign-in');
  }

  const linkClass = ({isActive}: {isActive: boolean}) =>
    `block rounded-md px-3 py-2 text-sm font-medium ${
      isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100'
    }`;

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link to="/" className="flex items-center gap-2 font-semibold text-brand-900">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 text-white">E</span>
            <span>Enrollment System</span>
          </Link>

          <button
            type="button"
            className="rounded-md p-2 text-slate-600 hover:bg-slate-100 md:hidden"
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(open => !open)}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <nav className={`${menuOpen ? 'flex' : 'hidden'} absolute left-0 right-0 top-14 z-10 flex-col gap-1 border-b border-slate-200 bg-white p-3 md:static md:flex md:flex-row md:items-center md:border-0 md:p-0`}>
            {links.map(link => (
              <NavLink key={link.to} to={link.to} end className={linkClass} onClick={() => setMenuOpen(false)}>
                {link.label}
              </NavLink>
            ))}
            {user && (
              <div className="flex items-center gap-3 border-t border-slate-100 pt-2 md:ml-4 md:border-0 md:pt-0">
                <span className="text-sm text-slate-500">
                  {user.firstName} · {user.type === 'admin' ? 'Faculty' : 'Student'}
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-50"
                >
                  Sign out
                </button>
              </div>
            )}
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 py-4 text-center text-xs text-slate-400">
        © {YEAR} Enrollment System
      </footer>
    </div>
  );
}
