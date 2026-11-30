# Enrollment System — Design

## Intent

A college enrollment system for a laboratory final project. Students apply to a program online; faculty review applications and decide whether each student qualifies; the student is then sent a confirmation letter automatically. The grade depends on meeting the course guidelines (below) and on code quality and working features.

## Course guidelines (hard requirements)

The frontend must use: React Hooks, React Router DOM, Zustand, Axios, Tailwind CSS. The system must show: working login/auth, two user types with different permissions, multiple pages with navigation, state via Hooks + Zustand, API calls via Axios, responsive UI, validation and error handling, and full create/read/update/manage of the main data.

## Users

- **Student** — signs up and verifies email (existing kit flow), fills the enrollment form, sees a "please wait" status, then sees the result and letter.
- **Faculty** — created with the seed script only (no faculty sign-up). Sees a dashboard, lists of all / pending / qualified / not-qualified applicants, opens an application, views documents, and decides.

## Programs

BSIT, BSCS, BSBA, BSBM, HRM, Education, Multimedia Arts, Contemporary Music, Accounting, Criminology.

## Goals

- Student can submit one application with personal info, previous school, chosen program and uploaded documents.
- Faculty can list, filter, search, review and decide on applications.
- Decision automatically emails a confirmation letter and is visible in the student's page.
- A student marked *not qualified* may submit a new application.
- A student may withdraw (delete) a pending application.
- Runs online: backend and frontend both deployed on Vercel.

## Non-goals

Payments, class schedules/sections, student ID numbers, editing an application after submission, PDF letters, faculty sign-up, multiple faculty roles.

## Anti-goals (failure even if it "works")

- A student can see another student's application or files.
- A faculty decision is lost because the email failed to send.
- Missing any of the course-required technologies.

## Approaches considered

| Decision | Options | Chosen | Why |
|---|---|---|---|
| Frontend | (a) New Vite + React app; (b) keep Next.js and run React Router inside one page | **(a)** — user's pick | Guidelines name React Router DOM and Zustand; Next.js has its own routing, so (b) is an awkward mix a grader may question. |
| File storage | (a) Backend disk folder; (b) MongoDB; (c) Cloudinary | **(b)** — Claude's call, user may change | Works both on laptops and if deployed (Vercel disk is not persistent); no extra account. Files are small. |
| Faculty role | (a) Reuse kit's `Admin` model as faculty; (b) new role field | **(a)** — Claude's call | Kit already issues `type: 'admin'` tokens and has `requireAdmin` + seed script. UI says "Faculty"; code keeps `admin`. |

## Backend (reuse `backend/`, Express + Mongoose)

Existing auth stays: register → email code verify → login (cookies + CSRF header) → `/auth/me`. `User` = student, `Admin` = faculty.

### New models

**Application**
- `student` (ref User), `program` (enum of 10)
- `firstName`, `middleName?`, `lastName`, `birthDate`, `sex` (male/female), `address`, `contactNumber` (PH mobile format `09XXXXXXXXX`)
- `previousSchool`, `yearGraduated`, `generalAverage` (75–100)
- `documents`: array of `{kind, file (ref ApplicationFile), originalName, mimeType, size}`; kinds: `report_card` (Form 138), `birth_certificate` (PSA), `good_moral`, `photo` (2x2) — all four required
- `status`: `pending | qualified | not_qualified` (default `pending`)
- `remarks?` (faculty note, shown in letter), `reviewedBy?` (ref Admin), `reviewedAt?`, `letterSent` (bool)
- timestamps

**ApplicationFile** — `data` (Buffer), `mimeType`, `size`, `owner` (ref User). Separate collection so listing applications never loads file bytes.

Uploads: `multer` (new dependency) memory storage; JPG/PNG/PDF only; **max 1 MB each** so the 4-file form stays under Vercel's ~4.5 MB request limit. The form tells students the limit and rejects larger files before upload.

### Endpoints (all under `/api/applications`, all require auth)

| Method & path | Who | Does |
|---|---|---|
| `POST /` (multipart) | student | Create application. 409 if student already has a `pending` or `qualified` one. |
| `GET /me` | student | Student's applications, newest first. |
| `DELETE /:id` | owning student | Withdraw: only while `pending`; also deletes its `ApplicationFile`s. |
| `GET /stats` | faculty | Counts by status and by program. |
| `GET /?status=&program=&search=&page=` | faculty | List (search on name/email), paginated. |
| `GET /:id` | faculty | Full application. |
| `PATCH /:id/decision` `{status, remarks?}` | faculty | Only while `pending`. Saves decision first, then sends the letter email; email failure is logged and `letterSent=false`, decision stays. |
| `POST /:id/letter` | faculty | Resend the letter when `letterSent=false` (Claude's call); faculty detail page shows "Letter not sent — Resend". |
| `GET /:id/files/:fileId` | faculty, or owning student | Streams the file. |

Validation with Zod DTOs (existing `validate` middleware); errors via `ApiError`. New `requireStudent` middleware (`type === 'user'`).

### Confirmation letter

New email template next to the existing ones: qualified → congratulations, program, next steps; not qualified → regret, faculty remarks, invitation to reapply. The same text is shown on the student's result page.

## Frontend (replace `frontend/` with Vite + React + TypeScript)

- **React Router DOM** pages:
  - Public: `/` (landing + program list), `/sign-in`, `/sign-up`, `/verify-email`, `/forgot-password`, `/reset-password`
  - Student: `/student` (status / letter, or call to apply), `/student/apply` (form)
  - Faculty: `/faculty` (dashboard), `/faculty/applicants` (tabs: all / pending / qualified / not qualified, program filter, search), `/faculty/applicants/:id` (detail, documents, decide)
  - Role guard routes redirect wrong roles and logged-out users.
- **Zustand**: `authStore` (current user + type, load from `/auth/me`, login/logout) and `applicantFilterStore` (faculty tab/filter/search shared between dashboard and list).
- **Axios**: port the kit's `httpClient` (CSRF header, refresh-on-401) with `VITE_API_URL`.
- **Hooks**: `useState`/`useEffect` for forms and data loading; small custom hooks where repeated.
- **Tailwind CSS** v4, mobile-first layouts.
- **Validation**: inline field errors on every form (required fields, formats, file type/size) before submit; server errors shown via the kit's friendly-error helper.

Backend `.env` `CORS_ORIGINS` must include the Vite dev origin `http://localhost:5173`.

## Deployment (Vercel)

- Backend: existing `backend/vercel.json` serverless setup. Decision email is sent inside the request (awaited), so it finishes before the function ends.
- Frontend: separate Vercel project; `vercel.json` rewrites `/api/*` to the backend (same-site cookies, works on Safari) and all other paths to `index.html` so React Router deep links work; `VITE_API_URL=/api`.
- Production backend env: `COOKIE_SECURE=true`, `COOKIE_SAMESITE=lax`, `CORS_ORIGINS` set to the frontend URL.

## Left to the builder

Exact page layouts and copy, component breakdown, pagination size, test layout (backend Jest + Supertest for application routes, following existing tests).
