import {useState} from 'react';
import type {FormEvent} from 'react';
import {Link, useNavigate} from 'react-router-dom';
import {Busy} from '../../components/Spinner';
import {Alert, FormField, buttonClass, cardClass, inputClass} from '../../components/FormField';
import {sendPasswordResetCode} from '../../api/authApi';
import {getFriendlyErrorMessage} from '../../lib/errors';
import {emailError} from '../../lib/validation';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const problem = emailError(email);
    setError(problem ?? '');
    if (problem) return;

    setSubmitting(true);
    try {
      await sendPasswordResetCode({email: email.trim()});
      navigate(`/reset-password?email=${encodeURIComponent(email.trim())}`);
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Could not send the reset code. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <div className={cardClass}>
        <h1 className="text-2xl font-bold text-white">Forgot password</h1>
        <p className="mt-1 text-sm text-mist">Enter your email and we will send you a reset code.</p>
        <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
          {error && <Alert>{error}</Alert>}
          <FormField id="email" label="Email">
            <input
              id="email"
              type="email"
              autoComplete="email"
              className={inputClass}
              value={email}
              onChange={e => setEmail(e.target.value)}
              aria-invalid={!!error}
            />
          </FormField>
          <button type="submit" className={`${buttonClass} w-full`} disabled={submitting}>
            {submitting ? <Busy>Sending…</Busy> : 'Send reset code'}
          </button>
        </form>
        <p className="mt-6 text-center text-sm">
          <Link to="/sign-in" className="text-mist hover:underline">
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
