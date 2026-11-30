import {PASSWORD_RULES} from '../lib/validation';

/** Live checklist under a new-password field: each rule turns green once the typed password meets it. */
export function PasswordRules({password, id}: {password: string; id: string}) {
  return (
    <div id={id} className="rounded-lg border border-edge bg-raised/50 px-4 py-3">
      <p className="text-xs font-medium text-fog">Your password needs:</p>
      <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
        {PASSWORD_RULES.map(rule => {
          const met = rule.test(password);
          return (
            <li key={rule.label} className={`flex items-center gap-2 text-xs ${met ? 'text-green-400' : 'text-mist'}`}>
              <span
                aria-hidden="true"
                className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border ${
                  met ? 'border-green-400 bg-green-400 text-night' : 'border-dim'
                }`}
              >
                {met && (
                  <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M2.5 6.5 5 9l4.5-5.5" />
                  </svg>
                )}
              </span>
              {rule.label}
              <span className="sr-only">{met ? '(done)' : '(not yet)'}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
