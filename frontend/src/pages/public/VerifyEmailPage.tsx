import {useState} from 'react';
import type {FormEvent} from 'react';
import {Link, useNavigate, useSearchParams} from 'react-router-dom';
import {Busy} from '../../components/Spinner';
import {Alert, FormField, buttonClass, cardClass, inputClass} from '../../components/FormField';
import {resendVerificationCode, verifyEmail} from '../../api/authApi';
import {getFriendlyErrorMessage} from '../../lib/errors';
import {codeError, emailError} from '../../lib/validation';

export default function VerifyEmailPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [email, setEmail] = useState(params.get('email') ?? '');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const problem = emailError(email) ?? codeError(code);
    setError(problem ?? '');
    setNotice('');
    if (problem) return;

    setSubmitting(true);
    try {
      await verifyEmail({email: email.trim(), code: code.trim()});
      navigate('/sign-in', {replace: true, state: {verified: true}});
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Could not verify your email. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend() {
    const problem = emailError(email);
    if (problem) {
      setError(problem);
      return;
    }
    setResending(true);
    setError('');
    try {
      await resendVerificationCode({email: email.trim()});
      setNotice('A new code was sent to your email.');
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Could not resend the code.'));
    } finally {
      setResending(false);
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <div className={cardClass}>
        <h1 className="text-2xl font-bold text-white">Verify your email</h1>
        <p className="mt-1 text-sm text-mist">We sent a 6-digit code to your email address.</p>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
          {error && <Alert>{error}</Alert>}
          {notice && <Alert kind="success">{notice}</Alert>}
          <FormField id="email" label="Email">
            <input id="email" type="email" className={inputClass} value={email} onChange={e => setEmail(e.target.value)} />
          </FormField>
          <FormField id="code" label="Verification code">
            <input
              id="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              className={`${inputClass} text-center tracking-[0.5em]`}
              value={code}
              onChange={e => setCode(e.target.value.replace(/\D/g, ''))}
            />
          </FormField>
          <button type="submit" className={`${buttonClass} w-full`} disabled={submitting}>
            {submitting ? <Busy>Verifying…</Busy> : 'Verify email'}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between text-sm">
          <button type="button" onClick={handleResend} disabled={resending} className="font-medium text-brand-600 hover:underline disabled:opacity-60">
            {resending ? <Busy>Sending…</Busy> : 'Resend code'}
          </button>
          <Link to="/sign-in" className="text-mist hover:underline">
            Back to sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
