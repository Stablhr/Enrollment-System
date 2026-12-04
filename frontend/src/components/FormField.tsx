import type {ReactNode} from 'react';

export const inputClass =
  'block w-full rounded-lg border border-edge bg-raised px-3 py-2 text-sm text-fog placeholder:text-dim focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-100 aria-[invalid=true]:border-red-500 aria-[invalid=true]:ring-red-500/20 disabled:bg-raised';

export const buttonClass =
  'inline-flex items-center justify-center rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-brand-900 transition hover:bg-brand-700 active:scale-[0.97] focus:outline-none focus:ring-2 focus:ring-brand-100 disabled:cursor-not-allowed disabled:opacity-60';

export const secondaryButtonClass =
  'inline-flex items-center justify-center rounded-lg border border-edge bg-transparent px-4 py-2 text-sm font-semibold text-fog transition hover:border-mist hover:bg-raised active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60';

export const cardClass = 'rounded-2xl border border-edge bg-card p-6';

type FormFieldProps = {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
};

/** Label + control + error text. The control should set `id`, `aria-invalid` and `aria-describedby={`${id}-error`}`. */
export function FormField({id, label, error, hint, children, className = ''}: FormFieldProps) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-fog">
        {label}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-mist">{hint}</p>}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1 text-xs text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}

export function Alert({kind = 'error', children}: {kind?: 'error' | 'success' | 'info'; children: ReactNode}) {
  const styles = {
    error: 'border-red-500/30 bg-red-500/10 text-red-300',
    success: 'border-green-500/30 bg-green-500/10 text-green-300',
    info: 'border-brand-100 bg-brand-50 text-fog'
  }[kind];
  return (
    <div role={kind === 'error' ? 'alert' : 'status'} className={`animate-fade-in rounded-lg border px-4 py-3 text-sm ${styles}`}>
      {children}
    </div>
  );
}
