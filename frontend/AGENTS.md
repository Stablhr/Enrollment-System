# Frontend AGENTS.md

## Stack

React 19 + Vite + TypeScript, React Router DOM, Zustand, Axios, Tailwind CSS 4 (dark theme, cyan accent, Outfit font)

## Commands

```bash
cd frontend
npm run dev      # http://localhost:3000 (API: VITE_API_URL, e.g. http://localhost:5000/api)
npm run build    # type-check + production build
npm run lint     # oxlint
```

## Structure

```
src/App.tsx            routes (public, student, faculty) with ProtectedRoute role guards
src/pages/public/      home, sign in/up, verify email, forgot/reset password, 404
src/pages/student/     StudentHomePage (status, letter, withdraw), ApplyPage (form + uploads)
src/pages/faculty/     dashboard, applicants list, applicant detail (decide, resend letter)
src/components/        AppLayout, FormField (inputs, buttons, Alert), Spinner (Busy, Skeleton),
                       IdLanyard (3D swinging ID), ProgramBreakdown (dashboard chart), LogoMark, ...
src/stores/            Zustand: authStore (signed-in user), applicantFilterStore (faculty filters)
src/api/               authApi, applicationsApi (all calls go through lib/httpClient)
src/lib/               httpClient (Axios + CSRF + token refresh), errors, validation, enrollment
                       constants (mirror of backend/api/constants/enrollment.ts), hooks
src/index.css          theme tokens, animations, reduced-motion rules
```

## Code style

- Every API call goes through `src/lib/httpClient.ts` via a function in `src/api/`; show failures with `getFriendlyErrorMessage()`.
- Shared state goes in a Zustand store; page-only state stays in `useState`.
- Reuse `inputClass`, `buttonClass`, `secondaryButtonClass`, `cardClass`, `FormField`, `Alert`, `Busy`, `Skeleton`, `StatusBadge` instead of restyling.
- Use theme colors (`bg-night`, `bg-card`, `bg-raised`, `border-edge`, `text-fog`, `text-mist`, `brand-*`), not raw hex, except inside the ID card artwork.
- Forms: validate on the client with the same rules as the backend DTOs, show field errors with `role="alert"`, disable submit while busy.
- Responsive to 375 px; every interactive element reachable by keyboard; motion must respect `prefers-reduced-motion`.
- Keep `src/lib/enrollment.ts` in sync with `backend/api/constants/enrollment.ts` (programs, statuses, file limits).

## Deploy

Vercel project with Root Directory `frontend`. `vercel.json` forwards `/api/*` to the backend and everything else to `index.html`; set `VITE_API_URL=/api`.
