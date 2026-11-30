# Enrollment System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** College enrollment system: students submit an application with documents; faculty review and decide; the student gets a confirmation letter by email and in-app.

**Architecture:** Reuse the Express + Mongoose backend in `backend/` (auth, cookies, CSRF, email already work) and add an `applications` module (model → repository → service → controller → routes). Replace the Next.js `frontend/` with a Vite + React + TypeScript SPA using React Router DOM, Zustand, Axios and Tailwind CSS v4.

**Tech Stack:** Express 4, Mongoose 8, Zod 3, multer, Nodemailer, Jest + Supertest; Vite, React 19, react-router-dom 7, zustand 5, axios, tailwindcss 4 (`@tailwindcss/vite`).

**Spec:** `docs/superpowers/specs/2026-11-30-enrollment-system-design.md`

## Global Constraints

- Commits follow `.github/COMMIT_CONVENTION.md` (`type(scope): lowercase description`). **No Claude co-author/attribution lines.**
- Programs (exact strings, stored as-is): `BSIT`, `BSCS`, `BSBA`, `BSBM`, `HRM`, `Education`, `Multimedia Arts`, `Contemporary Music`, `Accounting`, `Criminology`.
- Statuses: `pending`, `qualified`, `not_qualified`.
- Document kinds (all four required): `report_card`, `birth_certificate`, `good_moral`, `photo`. Labels: "Form 138 / Report card", "PSA birth certificate", "Certificate of good moral", "2x2 photo".
- Files: JPG/PNG/PDF only (`image/jpeg`, `image/png`, `application/pdf`), **max 1 MB each** (1 * 1024 * 1024 bytes).
- `generalAverage` 75–100; `contactNumber` matches `/^09\d{9}$/`; `sex` is `male` | `female`.
- Roles: token `type: 'user'` = Student, `type: 'admin'` = Faculty. UI text always says "Faculty".
- Backend code style per `backend/AGENTS.md`: no `any`, errors via `new ApiError(status, ErrorCodes.X, message)`, env via `env` import.
- Faculty accounts only via `npm run seed:admin`; no faculty sign-up.

## Review Focus

1. Malformed `:id` / `:fileId` in a URL (e.g. `abc`) → 404 `APPLICATION_NOT_FOUND`, never 500. (Task 3 test)
2. Missing one of the four files, wrong type, or a file over 1 MB → 400 with a message naming the problem, not a generic error. (Task 2 + Task 3 tests)
3. Student requesting another student's application file → 404. (Task 3 test)
4. Student double-clicks Submit / submits while one is pending → second request 409 `APPLICATION_EXISTS`; frontend disables the button while submitting. (Task 3 test, Task 8 step)
5. Two faculty decide the same application at once → only the first wins; the second gets 409 `APPLICATION_NOT_PENDING` (conditional update on `status: 'pending'`). (Task 4 test)

---

## File structure

```
backend/
  api/constants/enrollment.ts          PROGRAMS, STATUSES, DOCUMENT_KINDS, MAX_FILE_BYTES, ALLOWED_MIME
  api/constants/errorCodes.ts          + new codes (modify)
  api/models/Application.model.ts
  api/models/ApplicationFile.model.ts
  api/repositories/application.repository.ts
  api/repositories/applicationFile.repository.ts
  api/middleware/auth.ts               + requireStudent (modify)
  api/middleware/upload.ts             multer config + error mapping
  api/dtos/application.dto.ts
  api/services/application.service.ts
  api/templates/decisionLetterEmail.ts
  api/controllers/application.controller.ts
  api/routes/application.routes.ts
  api/routes/index.ts                  mount /applications (modify)
  api/controllers/auth.controller.ts   me() returns name + email (modify)
  tests/helpers.ts                     token + csrf helpers for supertest
  tests/enrollment.models.test.ts
  tests/applications.student.test.ts
  tests/applications.faculty.test.ts
frontend/  (replaced entirely)
  index.html, vite.config.ts, tsconfig.json, package.json, vercel.json, .env.example, eslint.config.js
  src/main.tsx, src/App.tsx, src/index.css
  src/lib/httpClient.ts, src/lib/errors.ts, src/lib/enrollment.ts
  src/api/authApi.ts, src/api/applicationsApi.ts
  src/stores/authStore.ts, src/stores/applicantFilterStore.ts
  src/components/{AppLayout,ProtectedRoute,FormField,StatusBadge,Spinner}.tsx
  src/pages/public/{HomePage,SignInPage,SignUpPage,VerifyEmailPage,ForgotPasswordPage,ResetPasswordPage,NotFoundPage}.tsx
  src/pages/student/{StudentHomePage,ApplyPage}.tsx
  src/pages/faculty/{FacultyDashboardPage,ApplicantsPage,ApplicantDetailPage}.tsx
```

---

### Task 1: Enrollment constants, models, repositories

**Files:**
- Create: `backend/api/constants/enrollment.ts`, `backend/api/models/Application.model.ts`, `backend/api/models/ApplicationFile.model.ts`, `backend/api/repositories/application.repository.ts`, `backend/api/repositories/applicationFile.repository.ts`
- Modify: `backend/api/constants/errorCodes.ts`
- Test: `backend/tests/enrollment.models.test.ts`

**Interfaces:**
- Produces:
  - `PROGRAMS` (readonly tuple, Global Constraints order), `type Program`; `STATUSES`, `type ApplicationStatus`; `DOCUMENT_KINDS`, `type DocumentKind`; `MAX_FILE_BYTES = 1048576`; `ALLOWED_MIME = ['image/jpeg','image/png','application/pdf']`.
  - `ErrorCodes` additions: `APPLICATION_EXISTS`, `APPLICATION_NOT_FOUND`, `APPLICATION_NOT_PENDING`, `INVALID_FILE`, `FILE_TOO_LARGE`, `LETTER_ALREADY_SENT`.
  - `ApplicationDocument` fields: `student: ObjectId (ref 'User')`, `email: string` (copied from the student at submit, for search/letters), `program`, `firstName`, `middleName?`, `lastName`, `birthDate: Date`, `sex`, `address`, `contactNumber`, `previousSchool`, `yearGraduated: number`, `generalAverage: number`, `documents: {kind, file: ObjectId (ref 'ApplicationFile'), originalName, mimeType, size}[]`, `status` (default `pending`), `remarks?`, `reviewedBy?: ObjectId (ref 'Admin')`, `reviewedAt?: Date`, `letterSent: boolean` (default false), timestamps. Index `{student: 1, createdAt: -1}`, `{status: 1}`.
  - `ApplicationFileDocument`: `owner: ObjectId (ref 'User')`, `data: Buffer`, `mimeType`, `size`.
  - `applicationRepository`: `create(data)`, `findById(id)`, `findActiveByStudent(studentId)` (status in pending/qualified), `listByStudent(studentId)` (newest first, `-__v`), `list(filter: {status?, program?, search?}, skip, limit)` → lean docs without `documents.file` bytes (no populate), `count(filter)`, `countByStatus()` → `Record<ApplicationStatus, number>` (zeros filled), `countByProgram()` → `Record<Program, number>` (zeros filled), `decide(id, {status, remarks, reviewedBy})` → updated doc or `null` when not pending (`findOneAndUpdate({_id, status:'pending'}, …, {new:true})`, sets `reviewedAt: new Date()`), `setLetterSent(id, sent: boolean)`, `deletePendingByStudent(id, studentId)` → deleted doc or `null`.
  - `search` matches `firstName`, `lastName`, `email` case-insensitively; escape regex special chars.
  - `applicationFileRepository`: `createMany(files: {owner, data, mimeType, size}[])` → docs, `findById(id)`, `deleteMany(ids)`.

- [ ] **Step 1: Write failing tests** in `tests/enrollment.models.test.ts` (no DB: use `new Model(data).validateSync()`):
  - `valid application passes validation` → `validateSync()` is `undefined` for a full valid object with 4 documents.
  - `rejects unknown program` → error on path `program` for `'BSN'`.
  - `rejects generalAverage 74 and 101` → error on `generalAverage`.
  - `rejects contactNumber '9123456789'` → error on `contactNumber`.
  - `status defaults to pending and letterSent to false`.
- [ ] **Step 2: Run** `cd backend; npx jest tests/enrollment.models.test.ts` → FAIL (modules missing).
- [ ] **Step 3: Implement** constants, error codes, both models (Mongoose validators use the constants), both repositories (style of `user.repository.ts`).
- [ ] **Step 4: Run** the same command → PASS; `npx tsc --noEmit` → no errors.
- [ ] **Step 5: Commit** `feat(applications): add application models and repositories`

---

### Task 2: Student guard, upload middleware, DTOs

**Files:**
- Modify: `backend/api/middleware/auth.ts`
- Create: `backend/api/middleware/upload.ts`, `backend/api/dtos/application.dto.ts`, `backend/tests/helpers.ts`
- Modify: `backend/package.json` (`npm i multer`)
- Test: `backend/tests/applications.student.test.ts` (validation cases only here; route cases in Task 3)

**Interfaces:**
- Produces:
  - `requireStudent(req,res,next)` — 401 if no `req.auth`, 403 `FORBIDDEN` "Student access required" if `type !== 'user'`.
  - `uploadDocuments` — `multer({storage: memoryStorage(), limits: {fileSize: MAX_FILE_BYTES, files: 4}, fileFilter})`.`fields(DOCUMENT_KINDS.map(name => ({name, maxCount: 1})))` wrapped so multer errors become `ApiError`: `LIMIT_FILE_SIZE` → 400 `FILE_TOO_LARGE` "Each file must be 1 MB or smaller"; bad mime → 400 `INVALID_FILE` "Only JPG, PNG or PDF files are allowed"; other `MulterError` → 400 `INVALID_FILE` with multer's message.
  - `createApplicationDto` (Zod, multipart strings so use `z.coerce` for `birthDate`, `yearGraduated`, `generalAverage`): fields and rules from Task 1 / Global Constraints; `birthDate` must make the applicant at least 15 years old; `yearGraduated` between 1980 and current year; strings trimmed, required ones `min(1)`, `middleName` optional.
  - `type CreateApplicationInput = z.infer<typeof createApplicationDto>`.
  - `decisionDto`: `{status: z.enum(['qualified','not_qualified']), remarks: z.string().trim().max(500).optional()}`; `remarks` required (min 1) when `status === 'not_qualified'` (`superRefine`, message "Remarks are required when not qualified").
  - `listQueryDto`: `{status?: enum STATUSES, program?: enum PROGRAMS, search?: string max 100, page?: coerce int ≥1 default 1}`.
  - `tests/helpers.ts`: `tokenFor(type: 'user'|'admin', userId = '64b000000000000000000001'): string` (signs with `env.JWT_SECRET`), `csrf(): {cookie: string; header: string}` using `CSRF_COOKIE`.

- [ ] **Step 1: Write failing tests** (Supertest on `app`, `jest.mock` the two repositories and `email.service` like `auth.refresh.test.ts`):
  - `faculty token on POST /api/applications → 403`.
  - `missing photo → 400 VALIDATION_ERROR message "All four documents are required"` (checked in controller/service, see Task 3 — mark this test in Task 3 if routes not yet mounted; otherwise assert here).
  - `file over 1 MB → 400 FILE_TOO_LARGE`.
  - `.txt file → 400 INVALID_FILE`.
  - `generalAverage '70' → 400 VALIDATION_ERROR`.
- [ ] **Step 2: Run** `npx jest tests/applications.student.test.ts` → FAIL.
- [ ] **Step 3: Implement** middleware, DTOs, helpers. (Routes are mounted in Task 3; do Tasks 2 and 3 tests together if easier — the tests need the route.)
- [ ] **Step 4: Run** → these pass after Task 3's route exists.
- [ ] **Step 5: Commit** `feat(applications): add student guard, upload and validation`

---

### Task 3: Student endpoints (submit, my applications, withdraw, file download)

**Files:**
- Create: `backend/api/services/application.service.ts`, `backend/api/controllers/application.controller.ts`, `backend/api/routes/application.routes.ts`
- Modify: `backend/api/routes/index.ts` (`router.use('/applications', applicationRoutes)`)
- Test: `backend/tests/applications.student.test.ts`

**Interfaces:**
- Consumes: Task 1 repositories, Task 2 middleware/DTOs, `userRepository.findById`.
- Produces (service):
  - `create(studentId: string, input: CreateApplicationInput, files: Partial<Record<DocumentKind, Express.Multer.File[]>>): Promise<ApplicationDocument>` — 400 `VALIDATION_ERROR` "All four documents are required" if any kind missing; 409 `APPLICATION_EXISTS` "You already have an active application" if `findActiveByStudent`; saves files then application (email from the user record); if application save fails, delete saved files.
  - `listMine(studentId)`, `withdraw(studentId, id)` (404 `APPLICATION_NOT_FOUND` when invalid id / not found / not owned / not pending — then 409 `APPLICATION_NOT_PENDING` if it exists, is owned, and is decided), deletes its files.
  - `getFile(auth: JwtPayload, applicationId, fileId): Promise<{data: Buffer; mimeType: string; originalName: string}>` — 404 unless the file id is in that application's `documents` and (`auth.type === 'admin'` or application.student equals `auth.userId`).
  - Invalid ObjectIds (`mongoose.isValidObjectId`) → 404 `APPLICATION_NOT_FOUND`.
- Produces (HTTP, all `requireAuth`):
  - `POST /api/applications` (`requireStudent`, `uploadDocuments`, `validate(createApplicationDto)`) → 201 `{application}`.
  - `GET /api/applications/me` (`requireStudent`) → 200 `{applications}`.
  - `DELETE /api/applications/:id` (`requireStudent`) → 200 `{message: 'Application withdrawn'}`.
  - `GET /api/applications/:id/files/:fileId` → 200 body = bytes, `Content-Type` = mimeType, `Content-Disposition: inline; filename="<originalName>"`.
  - Route order: `/me` and `/stats` declared before `/:id`.
  - Note: the existing `validate()` only checks `req.body` and does not replace it with parsed values, so controllers call `createApplicationDto.parse(req.body)` (and `listQueryDto.parse(req.query)` in Task 4, which has no `validate` middleware — map a `ZodError` to 400 `VALIDATION_ERROR`) to get coerced numbers/dates.

- [ ] **Step 1: Write failing tests** (Review Focus 1, 3, 4 included):
  - `submit with valid fields and 4 files → 201, applicationFileRepository.createMany called with 4 files`.
  - `submit while active application exists → 409 APPLICATION_EXISTS`.
  - `missing photo → 400 "All four documents are required"`.
  - `GET /me → 200 with the student's applications`.
  - `withdraw pending own application → 200 and files deleted`; `withdraw decided application → 409 APPLICATION_NOT_PENDING`.
  - `GET /api/applications/abc/files/def → 404 APPLICATION_NOT_FOUND`.
  - `student requesting file of another student's application → 404`.
  - `faculty requesting any application file → 200 with correct Content-Type`.
- [ ] **Step 2: Run** `npx jest tests/applications.student.test.ts` → FAIL.
- [ ] **Step 3: Implement** service, controller (thin, `try/next(error)` like `auth.controller.ts`), routes, mount.
- [ ] **Step 4: Run** `npm test` → all PASS; `npx tsc --noEmit` clean.
- [ ] **Step 5: Commit** `feat(applications): add student application endpoints`

---

### Task 4: Faculty endpoints, decision letter, resend

**Files:**
- Create: `backend/api/templates/decisionLetterEmail.ts`
- Modify: `backend/api/services/application.service.ts`, `backend/api/controllers/application.controller.ts`, `backend/api/routes/application.routes.ts`
- Test: `backend/tests/applications.faculty.test.ts`

**Interfaces:**
- Consumes: `emailService.sendEmail({to, subject, text, html})`, Task 1–3.
- Produces:
  - `decisionLetterEmailTemplate(app: {firstName, lastName, program, status, remarks?}): {subject: string; text: string; html: string}` — qualified: subject "Your application has been accepted", says they qualified for `<program>` and should wait for enrollment instructions from the registrar; not qualified: subject "Update on your application", says they did not qualify for `<program>` this time, shows remarks, invites them to apply again. Match the look of `verificationCodeEmail.ts`.
  - Service: `stats()` → `{total, byStatus, byProgram}`; `list(query)` → `{items, total, page, pageSize: 10}`; `getById(id)`; `decide(id, facultyId, {status, remarks})` → saves via `applicationRepository.decide` (null → 404 if missing else 409 `APPLICATION_NOT_PENDING`), then `sendLetter`; email errors are caught, logged with `logger.error`, and leave `letterSent=false`; returns the updated application including final `letterSent`.
  - `resendLetter(id)` → 404 if missing; 409 `LETTER_ALREADY_SENT` if `letterSent`, 409 `APPLICATION_NOT_PENDING` if still pending; otherwise sends; on email failure throws 502 `INTERNAL_ERROR` "Could not send the letter, try again".
  - HTTP (all `requireAuth, requireAdmin`): `GET /stats`, `GET /` (query parsed with `listQueryDto` in the controller), `GET /:id`, `PATCH /:id/decision` (`validate(decisionDto)`), `POST /:id/letter`. Response shapes: `{stats}`, `{items,total,page,pageSize}`, `{application}`, `{application}`, `{application}`.

- [ ] **Step 1: Write failing tests:**
  - `student token on GET /api/applications/stats → 403`.
  - `stats returns zero-filled counts for every status and program`.
  - `list passes status/program/search and page 2 → skip 10`.
  - `decide qualified → 200, sendEmail called once to the application email, letterSent true`.
  - `decide not_qualified without remarks → 400 "Remarks are required when not qualified"`.
  - `decide when repository returns null for an existing decided app → 409 APPLICATION_NOT_PENDING` (Review Focus 5).
  - `email throws during decide → 200, status saved, letterSent false`.
  - `resend when letterSent true → 409 LETTER_ALREADY_SENT`; `resend after failure → 200 letterSent true`.
- [ ] **Step 2: Run** `npx jest tests/applications.faculty.test.ts` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test` → PASS; `npx tsc --noEmit`; `npm run lint`.
- [ ] **Step 5: Commit** `feat(applications): add faculty review and decision letters`

---

### Task 5: `/auth/me` profile fields, env and docs

**Files:**
- Modify: `backend/api/controllers/auth.controller.ts` (`me`), `backend/.env.example` (`CORS_ORIGINS=http://localhost:5173`), `README.md` (setup: seed faculty, run both apps, Vercel env vars from the spec's Deployment section)
- Test: `backend/tests/applications.faculty.test.ts` or a new `tests/auth.me.test.ts`

**Interfaces:**
- Produces: `GET /api/auth/me` → `{user: {id, type, firstName, lastName, email}}` (look up via `userRepository.findById` / `adminRepository.findById`; 401 if not found).

- [ ] **Step 1: Test** `me returns firstName, lastName, email for a student token` and `… for a faculty token`.
- [ ] **Step 2: Run** → FAIL. **Step 3:** implement. **Step 4:** `npm test` → PASS.
- [ ] **Step 5: Commit** `feat(auth): include profile fields in me response` and `docs: update setup for enrollment system` (two commits).

---

### Task 6: Frontend scaffold — Vite, Tailwind, router, Axios client, auth store, guards

**Files:**
- Delete: everything in `frontend/` except `.env` (keep the user's file; rename var to `VITE_API_URL`).
- Create: scaffold files listed in File structure (`src/lib/*`, `src/stores/authStore.ts`, `src/components/{AppLayout,ProtectedRoute,Spinner}.tsx`, `src/App.tsx`, `src/main.tsx`, `src/index.css`, `vercel.json`, `.env.example`).

**Interfaces:**
- `httpClient` — port of the old `frontend/lib/api/httpClient.ts` (CSRF header on unsafe methods, refresh-on-401, normalized errors) using `import.meta.env.VITE_API_URL`. Don't force `Content-Type: application/json` when the body is `FormData`.
- `getFriendlyErrorMessage(error: unknown): string` — port of old helper into `src/lib/errors.ts`.
- `src/lib/enrollment.ts` — `PROGRAMS`, `DOCUMENT_KINDS` + `DOCUMENT_LABELS`, `MAX_FILE_BYTES`, `ALLOWED_MIME`, `STATUS_LABELS = {pending: 'Pending', qualified: 'Qualified', not_qualified: 'Not qualified'}`. Comment: `// shortcut: duplicated from backend/api/constants/enrollment.ts, move to a shared package if they drift`.
- `src/api/authApi.ts` — same functions as old `frontend/lib/api/authApi.ts` (`registerCustomer`, `verifyCustomerEmail`, `resendVerificationCode`, `login`, `logout`, `sendPasswordResetCode`, `resendPasswordResetCode`, `verifyPasswordResetCode`, `resetPassword`, `getMe`).
- `useAuthStore` (Zustand): `{user: Me | null; status: 'idle'|'loading'|'ready'; loadMe(): Promise<void>; signIn(email, password): Promise<Me>; signOut(): Promise<void>}` where `Me = {id; type: 'user'|'admin'; firstName; lastName; email}`.
- `<ProtectedRoute role="user" | "admin" />` — while `status !== 'ready'` show `Spinner`; no user → `<Navigate to="/sign-in" state={{from}} />`; wrong role → navigate to the user's home (`/student` or `/faculty`).
- `AppLayout` — responsive top nav (logo, role-specific links, user name, Sign out) + `<Outlet/>`; mobile menu toggle with `useState`.
- `vercel.json`: `{"rewrites":[{"source":"/(.*)","destination":"/index.html"}]}`.

- [ ] **Step 1:** `npm create vite@latest` (react-ts) into `frontend/`, then `npm i react-router-dom zustand axios` and `npm i -D tailwindcss @tailwindcss/vite`; add the Tailwind plugin and `@import "tailwindcss";`.
- [ ] **Step 2:** Implement the interfaces above; `App.tsx` defines all routes from the spec (pages can be placeholders this task) with `ProtectedRoute` wrappers and a `*` → `NotFoundPage`.
- [ ] **Step 3: Verify:** `npm run build` and `npm run lint` pass; with backend running, opening `/student` logged-out redirects to `/sign-in`.
- [ ] **Step 4: Commit** `build(frontend): replace next.js app with vite react scaffold`

---

### Task 7: Public and auth pages

**Files:** `src/pages/public/*.tsx`, `src/components/FormField.tsx`

**Interfaces:**
- `FormField` — `{label, error?, children}` wrapper that shows a label, the control, and an error in red with `role="alert"`; controls get `aria-invalid` when `error`.
- Pages port the logic of the old Next.js pages in `frontend/app/(auth)/*` (read them from git history: `git show HEAD:frontend/app/(auth)/sign-in/page.tsx`) to React Router (`useNavigate`, `useSearchParams`).
- `HomePage` — hero, "Apply now" → `/sign-up`, "Sign in", and a grid of the 10 programs.
- After sign-in: `type === 'user'` → `/student`, `'admin'` → `/faculty` (or `state.from` if same role).
- Every form: client-side checks before submit (required, email format, password rules matching `registerDto` in `backend/api/dtos/auth.dto.ts`), button disabled + "Please wait…" while submitting, server errors via `getFriendlyErrorMessage`.

- [ ] **Step 1:** Implement pages.
- [ ] **Step 2: Verify** in browser: sign up → verification code email → verify → sign in lands on `/student`; seeded faculty lands on `/faculty`; wrong password shows an error.
- [ ] **Step 3: Commit** `feat(frontend): add landing and auth pages`

---

### Task 8: Student pages

**Files:** `src/api/applicationsApi.ts` (student functions), `src/pages/student/{StudentHomePage,ApplyPage}.tsx`, `src/components/StatusBadge.tsx`

**Interfaces:**
- `applicationsApi`: `submitApplication(form: FormData)`, `getMyApplications()`, `withdrawApplication(id)`, `openApplicationFile(appId, fileId)` (GET with `responseType: 'blob'`, open `URL.createObjectURL` in a new tab, revoke after open).
- `StatusBadge({status})` — colored pill with `STATUS_LABELS`.
- `StudentHomePage` (`/student`): no applications → card with "Start your application" → `/student/apply`. Latest `pending` → "Application received. Please wait for the result." + summary + "Withdraw" (confirm dialog). Latest `qualified`/`not_qualified` → the letter text (same wording as the email template) and, if not qualified, "Apply again". Older applications listed below as history.
- `ApplyPage` (`/student/apply`): sections Personal info, Education, Program, Documents. Redirect to `/student` if an active application exists. Per-field validation matching the DTO; file inputs check type and 1 MB before submit and show "Each file must be 1 MB or smaller"; submit button disabled while sending (Review Focus 4); on success navigate to `/student` with a success message.

- [ ] **Step 1:** Implement.
- [ ] **Step 2: Verify** in browser: submit with a >1 MB file shows the error without a request; valid submit shows pending; withdraw removes it; second submit while pending is blocked.
- [ ] **Step 3: Commit** `feat(frontend): add student application pages`

---

### Task 9: Faculty pages

**Files:** `src/api/applicationsApi.ts` (faculty functions), `src/stores/applicantFilterStore.ts`, `src/pages/faculty/*.tsx`

**Interfaces:**
- `applicationsApi`: `getStats()`, `listApplications(query)`, `getApplication(id)`, `decideApplication(id, {status, remarks})`, `resendLetter(id)`.
- `useApplicantFilterStore`: `{status: ApplicationStatus | 'all'; program: Program | 'all'; search: string; page: number; setStatus; setProgram; setSearch; setPage; reset}` — setters other than `setPage` reset `page` to 1.
- `FacultyDashboardPage` (`/faculty`): stat cards Total / Pending / Qualified / Not qualified (clicking one sets the store status and navigates to `/faculty/applicants`); table of counts per program.
- `ApplicantsPage` (`/faculty/applicants`): tabs All / Pending / Qualified / Not qualified, program select, search box (debounced 300 ms with `useEffect`), table (name, program, average, status, submitted date) → row links to detail, pagination; empty state text.
- `ApplicantDetailPage` (`/faculty/applicants/:id`): all fields, document list with "View" (uses `openApplicationFile`), decision panel when pending (Qualified / Not qualified, remarks textarea required for not qualified, confirm before sending), decided state shows who/when/remarks; if `letterSent === false` and decided, show "Letter not sent" + "Resend letter".

- [ ] **Step 1:** Implement.
- [ ] **Step 2: Verify** in browser: dashboard counts match; filters persist when going list → detail → back; decide qualified → student page shows the letter and the email arrives.
- [ ] **Step 3: Commit** `feat(frontend): add faculty dashboard and review pages`

---

### Task 10: End-to-end check and deploy config

- [ ] **Step 1:** `cd backend; npm test; npm run lint; npx tsc --noEmit` and `cd frontend; npm run build; npm run lint` — all pass.
- [ ] **Step 2:** Run both apps; walk the flowchart in `docs/ENROLLMENT_FLOWCHART.md` end to end at desktop and 375 px width.
- [ ] **Step 3:** Check every course guideline (A–J) against a concrete screen/file and list them in `README.md` under "Requirements coverage".
- [ ] **Step 4: Commit** `docs: add requirements coverage`
