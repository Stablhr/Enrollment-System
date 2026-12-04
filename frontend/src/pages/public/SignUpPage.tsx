import {useState} from 'react';
import type {ChangeEvent, FormEvent, SyntheticEvent} from 'react';
import {Link, Navigate, useNavigate} from 'react-router-dom';
import {Busy} from '../../components/Spinner';
import {Alert, FormField, buttonClass, cardClass, inputClass} from '../../components/FormField';
import {PasswordInput} from '../../components/PasswordInput';
import {PasswordRules} from '../../components/PasswordRules';
import {registerStudent} from '../../api/authApi';
import {getFriendlyErrorMessage} from '../../lib/errors';
import {emailError, hasErrors, passwordError} from '../../lib/validation';
import type {Errors} from '../../lib/validation';
import {homePathFor, useAuthStore} from '../../stores/authStore';

type Field = 'firstName' | 'lastName' | 'username' | 'email' | 'password' | 'confirmPassword';

const EMPTY: Record<Field, string> = {
  firstName: '',
  lastName: '',
  username: '',
  email: '',
  password: '',
  confirmPassword: ''
};

function validate(form: Record<Field, string>): Errors<Field> {
  return {
    firstName: form.firstName.trim() ? undefined : 'First name is required',
    lastName: form.lastName.trim() ? undefined : 'Last name is required',
    username: /^[a-zA-Z0-9_.]{3,30}$/.test(form.username.trim())
      ? undefined
      : 'Username must be 3–30 letters, numbers, dots or underscores',
    email: emailError(form.email),
    password: passwordError(form.password),
    confirmPassword: form.confirmPassword === form.password ? undefined : 'Passwords do not match'
  };
}

export default function SignUpPage() {
  const user = useAuthStore(s => s.user);
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Errors<Field>>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to={homePathFor(user)} replace />;

  function update(e: ChangeEvent<HTMLInputElement>) {
    const field = e.target.name as Field;
    setForm(f => ({...f, [field]: e.target.value}));
    if (errors[field]) setErrors(err => ({...err, [field]: undefined}));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const next = validate(form);
    setErrors(next);
    setServerError('');
    if (hasErrors(next)) return;

    setSubmitting(true);
    try {
      const email = form.email.trim();
      await registerStudent({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        username: form.username.trim(),
        email,
        password: form.password
      });
      navigate(`/verify-email?email=${encodeURIComponent(email)}`);
    } catch (error) {
      setServerError(getFriendlyErrorMessage(error, 'Could not create your account. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  }

  const field = (name: Field, label: string, type = 'text', autoComplete?: string, hint?: string) => {
    const props = {
      id: name,
      name,
      autoComplete,
      className: inputClass,
      value: form[name],
      onChange: update,
      'aria-invalid': !!errors[name],
      'aria-describedby': name === 'password' ? 'password-error password-rules' : `${name}-error`
    };
    // New passwords must be typed, so the confirm field really double-checks them: no copy, cut, paste or drop.
    const typeOnly = (e: SyntheticEvent) => {
      e.preventDefault();
      setErrors(err => ({...err, [name]: 'Please type your password. Copying and pasting is turned off here.'}));
    };
    const passwordProps = {...props, onCopy: typeOnly, onCut: typeOnly, onPaste: typeOnly, onDrop: typeOnly};
    return (
      <FormField id={name} label={label} error={errors[name]} hint={hint}>
        {name === 'password' ? (
          <PasswordInput {...passwordProps} />
        ) : name === 'confirmPassword' ? (
          // No show/hide button here: the student re-types the password without looking at it.
          <input type="password" {...passwordProps} />
        ) : (
          <input type={type} {...props} />
        )}
      </FormField>
    );
  };

  return (
    <div className="mx-auto max-w-lg">
      <div className={cardClass}>
        <h1 className="text-2xl font-bold text-white">Create your student account</h1>
        <p className="mt-1 text-sm text-mist">You will use this account to apply and check your result.</p>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
          {serverError && <Alert>{serverError}</Alert>}
          <div className="grid gap-4 sm:grid-cols-2">
            {field('firstName', 'First name', 'text', 'given-name')}
            {field('lastName', 'Last name', 'text', 'family-name')}
          </div>
          {field('username', 'Username', 'text', 'username')}
          {field('email', 'Email', 'email', 'email')}
          {field('password', 'Password', 'password', 'new-password')}
          <PasswordRules id="password-rules" password={form.password} />
          {field('confirmPassword', 'Confirm password', 'password', 'new-password')}
          <button type="submit" className={`${buttonClass} w-full`} disabled={submitting}>
            {submitting ? <Busy>Creating account…</Busy> : 'Create account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-mist">
          Already have an account?{' '}
          <Link to="/sign-in" className="font-medium text-brand-600 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
