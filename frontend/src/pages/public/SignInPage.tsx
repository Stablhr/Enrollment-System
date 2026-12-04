import {useState} from 'react';
import type {FormEvent} from 'react';
import {Link, Navigate, useLocation, useNavigate} from 'react-router-dom';
import {Busy} from '../../components/Spinner';
import {Alert, FormField, buttonClass, cardClass, inputClass} from '../../components/FormField';
import {PasswordInput} from '../../components/PasswordInput';
import {homePathFor, useAuthStore} from '../../stores/authStore';
import {getFriendlyErrorMessage} from '../../lib/errors';
import {emailError, hasErrors} from '../../lib/validation';
import type {Errors} from '../../lib/validation';
import type {NormalizedApiError} from '../../lib/types';

type Field = 'email' | 'password';

export default function SignInPage() {
  const {user, signIn} = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as {from?: string} | null)?.from;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Errors<Field>>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to={homePathFor(user)} replace />;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const next: Errors<Field> = {
      email: emailError(email),
      password: password ? undefined : 'Password is required'
    };
    setErrors(next);
    setServerError('');
    if (hasErrors(next)) return;

    setSubmitting(true);
    try {
      const me = await signIn(email.trim(), password);
      const home = homePathFor(me);
      navigate(from?.startsWith(home) ? from : home, {replace: true});
    } catch (error) {
      if ((error as NormalizedApiError).code === 'NOT_VERIFIED') {
        navigate(`/verify-email?email=${encodeURIComponent(email.trim())}`);
        return;
      }
      setServerError(getFriendlyErrorMessage(error, 'Could not sign in. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <div className={cardClass}>
        <h1 className="text-2xl font-bold text-white">Sign in</h1>
        <p className="mt-1 text-sm text-mist">Students and faculty sign in here.</p>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
          {serverError && <Alert>{serverError}</Alert>}
          <FormField id="email" label="Email" error={errors.email}>
            <input
              id="email"
              type="email"
              autoComplete="email"
              className={inputClass}
              value={email}
              onChange={e => setEmail(e.target.value)}
              aria-invalid={!!errors.email}
              aria-describedby="email-error"
            />
          </FormField>
          <FormField id="password" label="Password" error={errors.password}>
            <PasswordInput
              id="password"
              autoComplete="current-password"
              className={inputClass}
              value={password}
              onChange={e => setPassword(e.target.value)}
              aria-invalid={!!errors.password}
              aria-describedby="password-error"
            />
          </FormField>
          <div className="flex justify-end">
            <Link to="/forgot-password" className="text-sm font-medium text-brand-600 hover:underline">
              Forgot password?
            </Link>
          </div>
          <button type="submit" className={`${buttonClass} w-full`} disabled={submitting}>
            {submitting ? <Busy>Signing in…</Busy> : 'Sign in'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-mist">
          New student?{' '}
          <Link to="/sign-up" className="font-medium text-brand-600 hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
