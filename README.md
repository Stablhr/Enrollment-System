# CVUS

CVUS is a college enrollment system. **Students** sign up, fill in an application for a program and upload their requirements. **Faculty** review every application, mark each student as qualified or not qualified, and the student automatically receives a confirmation letter by email and on their page.

Programs: BSIT, BSCS, BSBA, BSBM, HRM, Education, Multimedia Arts, Contemporary Music, Accounting, Criminology.

See [docs/ENROLLMENT_FLOWCHART.md](docs/ENROLLMENT_FLOWCHART.md) for the flow.

## Stack

| Part | Technology |
|---|---|
| Frontend (`frontend/`) | React + Vite, React Router DOM, Zustand, Axios, Tailwind CSS |
| Backend (`backend/`) | Express, MongoDB (Mongoose), JWT cookies, Zod, Multer, Nodemailer |
| Tests | Jest + Supertest (`backend/tests/`) |

## Run it locally

Requirements: Node.js 18+, a MongoDB connection string, and SMTP credentials (for verification codes and letters).

1. **Backend**
   ```bash
   cd backend
   npm install
   cp .env.example .env      # fill in MONGO_URI, JWT secrets, SMTP_*, CORS_ORIGINS=http://localhost:3000
   npm run seed:admin        # creates the faculty account from SEED_ADMIN_* in .env
   npm run dev               # http://localhost:5000
   ```
2. **Frontend**
   ```bash
   cd frontend
   npm install
   cp .env.example .env      # VITE_API_URL=http://localhost:5000/api
   npm run dev               # http://localhost:3000
   ```
3. Sign in as faculty with the seeded account, or sign up as a student.

To add more faculty accounts, change `SEED_ADMIN_*` in `backend/.env` and run `npm run seed:admin` again. There is no faculty sign-up page on purpose.

## Tests

```bash
cd backend
npm test
```

## Deploy (Vercel)

Deploy `backend/` and `frontend/` as two Vercel projects.

1. Deploy the backend first and note its URL.
2. In `frontend/vercel.json`, replace `https://YOUR-BACKEND.vercel.app` with that URL. The frontend then forwards `/api/*` to the backend, so the browser sees one site and the login cookies work on every browser, including Safari and iPhones (which block cookies from a different `*.vercel.app` site).
3. Deploy the frontend.

- **Backend env:** `MONGO_URI`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `SMTP_*`, `NODE_ENV=production`, `COOKIE_SECURE=true`, `COOKIE_SAMESITE=lax`, `CORS_ORIGINS=https://<your-frontend>.vercel.app`, `APP_URL=https://<your-frontend>.vercel.app` (links in emails)
- **Frontend env:** `VITE_API_URL=/api`

Uploaded documents are limited to 1 MB each (JPG, PNG or PDF) so a full application stays under Vercel's request size limit.

## Requirements coverage

| Requirement | Where |
|---|---|
| React Hooks (state, forms, dynamic content) | `useState`/`useEffect` in every page, e.g. `frontend/src/pages/student/ApplyPage.tsx` (form state, validation), `ApplicantsPage.tsx` (debounced search) |
| React Router DOM (pages, navigation) | `frontend/src/App.tsx` (routes), `components/ProtectedRoute.tsx` (role guards), `components/AppLayout.tsx` (nav links) |
| Zustand (global state) | `frontend/src/stores/authStore.ts` (signed-in user), `stores/applicantFilterStore.ts` (faculty filters shared by dashboard and list) |
| Axios (API calls) | `frontend/src/lib/httpClient.ts` (CSRF + token refresh), `src/api/authApi.ts`, `src/api/applicationsApi.ts` |
| Tailwind CSS (responsive UI) | All components; mobile menu in `AppLayout.tsx`, responsive grids and tables in the pages |
| A. Login and authentication | Sign up → email code → sign in (`pages/public/*`), JWT cookies on the backend |
| B. Two user types | Student (`User`) and Faculty (`Admin`) |
| C. Different permissions | Students: apply, view own, withdraw. Faculty: dashboard, list, review, decide, resend letter. Enforced by `requireStudent` / `requireAdmin` in `backend/api/routes/application.routes.ts` |
| D. Multiple pages | 12 routes: home, sign-in, sign-up, verify, forgot/reset password, student home, apply, faculty dashboard, applicants, applicant detail, 404 |
| E. Hooks + Zustand state | See above |
| F. Axios backend communication | See above |
| G. Responsive interface | Tested at 375 px (phone) and desktop |
| H. Validation and error handling | Client: field-level errors on every form. Server: Zod DTOs, file type/size limits, friendly error messages (`src/lib/errors.ts`) |
| I. Main processes | Apply → wait → faculty decides → letter emailed and shown to student |
| J. Submit, retrieve, update, manage | Create (submit), read (my application, lists, detail), update (decision, resend letter), delete (withdraw) |

## License

MIT — based on [express-next-auth-kit](https://github.com/Tobikun11-Arch/express-next-auth-kit). See [LICENSE](LICENSE).
