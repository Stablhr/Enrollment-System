# Contributing to CVUS

Thanks for helping improve the CVUS Enrollment System. This guide covers how to set up the project, how we work, and what a good change looks like.

## Contents

- [How we track work](#how-we-track-work)
- [Development setup](#development-setup)
- [Branches and commits](#branches-and-commits)
- [Coding standards](#coding-standards)
- [Testing and checks](#testing-and-checks)
- [Pull requests](#pull-requests)
- [Reporting bugs](#reporting-bugs)
- [Security issues](#security-issues)

## How we track work

Tasks live on the **[CVUS project board](https://github.com/users/Stablhr/projects/4)**: Backlog → In progress → In review → Done.

1. Pick a card from **In progress** (or ask before starting one from Backlog).
2. Do the work and commit it with `Closes #<issue>` in the message.
3. Move the card to **In review** and comment on the issue with what changed and how to check it.
4. Whoever tests it moves it to **Done**, or back to **In progress** with a comment saying what failed.

## Development setup

You need **Node.js 18+**, a **MongoDB** connection string and **SMTP** credentials (for verification codes and letters). Full details are in the [README](./README.md#-run-it-locally).

```bash
# Backend: http://localhost:5000
cd backend
npm install
cp .env.example .env      # fill in your values
npm run seed:admin        # creates a faculty account
npm run dev

# Frontend: http://localhost:3000
cd frontend
npm install
cp .env.example .env      # VITE_API_URL=http://localhost:5000/api
npm run dev
```

## Branches and commits

- Work from **`main`**. For bigger changes, use a branch such as `feat/applicant-export` or `fix/letter-link`.
- Commits follow **Conventional Commits**; see [`.github/COMMIT_CONVENTION.md`](./.github/COMMIT_CONVENTION.md).
  - `type(scope): description` in lowercase, present tense, no period, e.g. `feat(dashboard): show status mix per program`
  - Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`
  - Add `Closes #<issue>` in the body when the commit finishes a board card.
- Keep each commit about one thing.
- Pushing to `main` deploys both apps to Vercel automatically, so only push work that builds and passes its tests.

## Coding standards

**Everywhere**
- TypeScript in strict mode; no `any` in new code.
- Never commit `.env` files (only `.env.example` is tracked) and never log secrets, tokens or passwords.
- Write user-facing text in plain, friendly language.

**Backend (`backend/`)**
- Layers: routes → controllers (thin) → services (business rules) → repositories (database) → Mongoose models. Services never call Mongoose directly.
- Validate every request body with a Zod DTO in `api/dtos/`.
- Throw `new ApiError(status, ErrorCodes.X, 'Message')` for errors; responses follow `{ success, code, message, details? }`.
- Read settings through `env` from `api/config/env.ts`, not `process.env`.
- Check who may do what on the server (`requireStudent`, `requireAdmin`, ownership checks in services), not only in the UI.

**Frontend (`frontend/`)**
- React 19 + Vite + TypeScript, **React Router DOM** for pages, **Zustand** for shared state (`src/stores/`), **Axios** through `src/lib/httpClient.ts` for every API call, **Tailwind CSS** for styling.
- API functions live in `src/api/`; show errors with `getFriendlyErrorMessage()` from `src/lib/errors.ts`.
- Reuse the shared pieces: `FormField`, `buttonClass` and `Alert` (`components/FormField.tsx`), `Spinner`, `Busy` and `Skeleton` (`components/Spinner.tsx`), `StatusBadge`.
- Keep pages responsive down to 375 px and usable by keyboard and screen reader.

## Testing and checks

```bash
cd backend
npm test             # Jest + Supertest
npm run lint
npx tsc --noEmit

cd frontend
npm run build        # also type-checks
npm run lint
```

- Add a backend test for new rules, permissions, emails or anything that writes data.
- If the project sits in a OneDrive folder and Jest says "No tests found", run `npx jest --runTestsByPath tests/*.test.ts`.
- Don't commit failing tests, and don't weaken a check to make it pass.

## Pull requests

1. Make sure your branch is up to date with `main`.
2. Run the checks above.
3. Open a pull request against `main` with a clear title, what changed, and how to test it. Link the issue (`Closes #12`).
4. Address review comments; a maintainer merges once it's approved.

## Reporting bugs

Open a [GitHub issue](https://github.com/Stablhr/Enrollment-System/issues) with:

- What you expected and what happened instead
- Steps to reproduce (which page, which account type: student or faculty)
- Browser and device
- Any error message or screenshot (hide personal details and passwords)

## Security issues

**Do not** open a public issue for a security problem. Follow [SECURITY.md](./SECURITY.md) instead.
