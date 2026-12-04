import {useState} from 'react';
import type {ChangeEvent, FormEvent} from 'react';
import {Link, useNavigate, useSearchParams} from 'react-router-dom';
import {Busy} from '../../components/Spinner';
import {Alert, FormField, buttonClass, cardClass, inputClass} from '../../components/FormField';
import {PasswordInput} from '../../components/PasswordInput';
import {PasswordRules} from '../../components/PasswordRules';
import {resendPasswordResetCode, resetPassword} from '../../api/authApi';
import {getFriendlyErrorMessage} from '../../lib/errors';
import {codeError, emailError, hasErrors, passwordError} from '../../lib/validation';
import type {Errors} from '../../lib/validation';

type Field = 'email' | 'code' | 'password' | 'confirm';

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [email, setEmail] = useState(params.get('email') ?? '');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Errors<Field>>({});
  const [serverError, setServerError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const next: Errors<Field> = {
      email: emailError(email),
      code: codeError(code),
      password: passwordError(password),
      confirm: confirm === password ? undefined : 'Passwords do not match'
    };
    setErrors(next);
    setServerError('');
    if (hasErrors(next)) return;

    setSubmitting(true);
    try {
      await resetPassword({email: email.trim(), code: code.trim(), newPassword: password});
      navigate('/sign-in', {replace: true});
    } catch (err) {
      setServerError(getFriendlyErrorMessage(err, 'Could not reset your password. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend() {
    if (emailError(email)) return setErrors(e => ({...e, email: emailError(email)}));
    try {
      await resendPasswordResetCode({email: email.trim()});
      setNotice('A new code was sent to your email.');
    } catch (err) {
      setServerError(getFriendlyErrorMessage(err, 'Could not resend the code.'));
    }
  }

  const input = (id: Field, label: string, value: string, onChange: (v: string) => void, type = 'text') => {
    const props = {
      id,
      className: inputClass,
      value,
      onChange: (e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value),
      'aria-invalid': !!errors[id],
      'aria-describedby': id === 'password' ? 'password-error password-rules' : `${id}-error`
    };
    return (
      <FormField id={id} label={label} error={errors[id]}>
        {type === 'password' ? (
          <PasswordInput autoComplete="new-password" {...props} />
        ) : (
          <input type={type} {...props} />
        )}
      </FormField>
    );
  };

  return (
    <div className="mx-auto max-w-md">
      <div className={cardClass}>
        <h1 className="text-2xl font-bold text-white">Reset password</h1>
        <p className="mt-1 text-sm text-mist">Enter the code from your email and choose a new password.</p>
        <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
          {serverError && <Alert>{serverError}</Alert>}
          {notice && <Alert kind="success">{notice}</Alert>}
          {input('email', 'Email', email, setEmail, 'email')}
          {input('code', 'Reset code', code, v => setCode(v.replace(/\D/g, '').slice(0, 6)))}
          {input('password', 'New password', password, setPassword, 'password')}
          <PasswordRules id="password-rules" password={password} />
          {input('confirm', 'Confirm new password', confirm, setConfirm, 'password')}
          <button type="submit" className={`${buttonClass} w-full`} disabled={submitting}>
            {submitting ? <Busy>Saving…</Busy> : 'Reset password'}
          </button>
        </form>
        <div className="mt-6 flex items-center justify-between text-sm">
          <button type="button" onClick={handleResend} className="font-medium text-brand-600 hover:underline">
            Resend code
          </button>
          <Link to="/sign-in" className="text-mist hover:underline">
            Back to sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
