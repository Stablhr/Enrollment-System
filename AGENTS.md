# AGENTS.md

## Project overview

**CVUS** is a college enrollment system. Students sign up, verify their email, apply to one of ten programs with four uploaded documents, and follow their status. Faculty review applications on a dashboard, decide qualified / not qualified, and the student is emailed a branded decision letter. Live at https://cvus-project.vercel.app.

## Stack

- **Frontend (`frontend/`):** React 19 + Vite + TypeScript, React Router DOM, Zustand, Axios, Tailwind CSS 4
- **Backend (`backend/`):** Express 4 + TypeScript, Mongoose (MongoDB), jsonwebtoken, bcrypt, Zod, Multer, Nodemailer, Pino
- **Testing:** Jest + Supertest in `backend/tests/` (applications, decisions, letters, emails, rate limits, auth)
- **Runtime / hosting:** Node.js 18+; two Vercel projects deployed from `main` (Root Directory `backend` and `frontend`)

## Sub-agents

| Scope | Read this file |
|-------|----------------|
| Frontend work (React, pages, UI, styling) | [frontend/AGENTS.md](./frontend/AGENTS.md) |
| Backend work (Express, API, database, auth, emails) | [backend/AGENTS.md](./backend/AGENTS.md) |

## Rules

- Commits follow [`.github/COMMIT_CONVENTION.md`](./.github/COMMIT_CONVENTION.md): `type(scope): lowercase description`, with `Closes #<issue>` when a board card is finished. No AI attribution lines.
- Work is tracked on the GitHub project board https://github.com/users/Stablhr/projects/4 (Backlog → In progress → In review → Done).
- Pushing to `main` deploys both apps; only push work that builds and passes tests.
- Never commit `.env` files; production settings live in the Vercel projects.
