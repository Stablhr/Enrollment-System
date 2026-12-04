<p align="center">
  <img src="docs/assets/banner.png" alt="CVUS Enrollment System: apply to college online, faculty review every application, and each student gets their result by email." width="100%" />
</p>

<p align="center">
  <a href="https://cvus-project.vercel.app"><b>Live site</b></a> ·
  <a href="#-features">Features</a> ·
  <a href="#-run-it-locally">Run it locally</a> ·
  <a href="#-constraints">Constraints</a> ·
  <a href="docs/ENROLLMENT_FLOWCHART.md">Flowchart</a>
</p>

<p align="center">
  <img alt="React" src="https://img.shields.io/badge/React-19-1ea7ff?logo=react&logoColor=white" />
  <img alt="Vite" src="https://img.shields.io/badge/Vite-8-1ea7ff?logo=vite&logoColor=white" />
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind_CSS-4-1ea7ff?logo=tailwindcss&logoColor=white" />
  <img alt="Express" src="https://img.shields.io/badge/Express-4-1b1c1f?logo=express&logoColor=white" />
  <img alt="MongoDB" src="https://img.shields.io/badge/MongoDB-Mongoose-1b1c1f?logo=mongodb&logoColor=white" />
  <img alt="Vercel" src="https://img.shields.io/badge/Deployed_on-Vercel-1b1c1f?logo=vercel&logoColor=white" />
</p>

---

## 🎓 What it's about

**CVUS** is an online enrollment system for incoming college freshmen. Instead of lining up at the registrar with paper forms, a student creates an account, picks one of ten programs, fills in their details and uploads their requirements. The admissions faculty review every application from a dashboard and mark it **qualified** or **not qualified**, and the student is emailed a confirmation letter that also appears on their page.

It has two kinds of users:

| | Student | Faculty |
|---|---|---|
| **Gets in by** | Signing up and verifying their email with a 6-digit code | An account created by the school (no public sign-up) |
| **Can** | Apply, follow their status, withdraw a pending application, apply again after "not qualified", see their own ID card | See the dashboard, search and filter applicants, open documents, decide, resend letters |

**Programs:** BSIT, BSCS, BSBA, BSBM, HRM, Education, Multimedia Arts, Contemporary Music, Accounting, Criminology.

## ✨ Features

**For students**
- **Guided application form**: personal info, education and program, with every field checked as they type; uploads for Form 138, PSA birth certificate, good moral certificate and a 2x2 photo.
- **Live status page**: "Application received, please wait", then the decision letter itself once faculty decide.
- **Their own student ID**: once qualified, the swinging 3D ID card on the home page shows their name, program and 2x2 photo (tap it to flip to the back).
- **Withdraw or reapply**: withdraw while pending; apply again (even to another program) after "not qualified".
- **Safe sign-up**: password checklist that ticks off as they type, show/hide toggle, and new passwords must be typed (no pasting).

**For faculty**
- **Dashboard**: totals by status, and a stacked bar per program showing qualified / pending / not qualified, busiest first. Click any part to open those applicants.
- **Applicant list**: tabs by status, program filter, search by name or email, pagination.
- **Review and decide**: view each uploaded document, decide with remarks; the decision saves first and the letter is emailed right after.
- **Resend letters**: send a letter again at any time, e.g. if an email bounced or had an outdated link.

**Across the app**
- **Branded emails**: verification codes, password resets and decision letters with the CVUS logo, a clear result banner, next steps and a button back to the site.
- **Polished UI**: dark theme with a cyan accent, full-screen home sections, page transitions, scroll reveals, skeleton loading screens and button spinners. Motion turns off for people who ask their system to reduce it.
- **Works on phones**: every page is responsive down to 375 px wide.

| Home | Sign up |
|---|---|
| <img src="docs/assets/screenshot-home.jpg" alt="Home page with the hero and the swinging student ID card" /> | <img src="docs/assets/screenshot-signup.jpg" alt="Sign-up page with the live password checklist" /> |

## 🧰 Skills and technologies

| Area | What we used and why |
|---|---|
| **Frontend** | React 19 + TypeScript on Vite. **React Hooks** for state, forms and data loading; **React Router DOM** for pages and role-protected routes; **Zustand** for the signed-in user and the faculty filters; **Axios** for API calls (with CSRF and automatic token refresh); **Tailwind CSS 4** for a responsive layout |
| **Backend** | Express 4 + TypeScript, **MongoDB** with Mongoose, **Zod** to validate every request, **Multer** for uploads, **Nodemailer** for emails, Pino logging |
| **Security** | JWT access and refresh tokens in HTTP-only cookies with rotation, CSRF tokens, bcrypt password hashing, rate limits on sign-in and email codes, input sanitizing against NoSQL injection, role checks on every route |
| **Testing** | Jest + Supertest: 63 backend tests covering applications, decisions, letters, emails, rate limits and auth |
| **Design** | CSS 3D and a small spring simulation for the ID lanyard, an SVG logo and background, accessible color choices checked for color blindness |
| **Deployment** | Two Vercel projects (frontend and backend) deployed from GitHub; the frontend forwards `/api` to the backend so sign-in cookies work on every browser, including Safari |

## 🚧 Constraints

Limits built into the system on purpose:

- **Documents:** four are required (Form 138, PSA birth certificate, good moral, 2x2 photo); JPG, PNG or PDF, **1 MB each**. This keeps a full application under Vercel's ~4.5 MB request limit.
- **One active application per student.** A second one is only possible after a "not qualified" result. Only pending applications can be withdrawn.
- **Decisions are final.** Once faculty decide, the result can't be changed; the letter can be resent.
- **Faculty accounts** are created only by the school with `npm run seed:admin`; there is no faculty sign-up page.
- **Sign-in protection:** 10 wrong passwords per email per 15 minutes, then a short wait. Sign-up, verification and reset codes have their own limit of 10 per email.
- **Student ID numbers** are generated from the application, because CVUS doesn't store official registrar numbers yet.
- **Emails need SMTP settings.** Without them, decisions still save but letters can't be sent (faculty can resend later).
- **Rate-limit counts live in server memory**, so they reset when Vercel restarts the backend. Fine for a school project; a shared store like Redis would make them strict.

## 🚀 Run it locally

**You need:** Node.js 18+, a MongoDB connection string, and SMTP credentials (for verification codes and letters).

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

To add more faculty accounts, change `SEED_ADMIN_*` in `backend/.env` and run `npm run seed:admin` again.

**Tests**
```bash
cd backend
npm test
```
If the project sits in a OneDrive folder and Jest says "No tests found", OneDrive is hiding the files from Jest's file scan. Run them by path instead: `npx jest --runTestsByPath tests/*.test.ts`.

## 📌 Important info

**Project structure**
```
backend/    Express API: routes → controllers → services → repositories → Mongoose models
  api/templates/   branded email templates (layout, letters, codes)
  tests/           Jest + Supertest tests
frontend/   React app (Vite)
  src/pages/       public, student and faculty pages
  src/components/  layout, ID lanyard, charts, form parts
  src/stores/      Zustand stores
docs/       flowchart, design notes, README images
```

**Deploying (Vercel)**

Both apps deploy automatically when you push to `main`: one Vercel project uses **Root Directory** `backend`, the other `frontend`. The frontend's [`vercel.json`](frontend/vercel.json) forwards `/api/*` to the backend's address, so update it if the backend address ever changes.

| Project | Settings |
|---|---|
| **Backend** | `MONGO_URI`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `SMTP_*`, `NODE_ENV=production`, `COOKIE_SECURE=true`, `COOKIE_SAMESITE=lax`, `CORS_ORIGINS` and `APP_URL` set to the frontend's address (`APP_URL` is used for the links in emails) |
| **Frontend** | `VITE_API_URL=/api` |

If the frontend's domain changes, update `CORS_ORIGINS` and `APP_URL` on the backend and redeploy it, or email buttons will point to the old address.

**Security notes**
- Never commit `.env` files; only the `.env.example` files are tracked. Both apps have a `.vercelignore` so local secrets are never uploaded.
- Faculty can only be added by someone with database access, and every faculty and student action is checked on the server.

**Commits** follow [Conventional Commits](.github/COMMIT_CONVENTION.md), e.g. `feat(dashboard): show status mix per program`.

## ✅ Course requirements coverage

| Requirement | Where |
|---|---|
| React Hooks (state, forms, dynamic content) | `useState`/`useEffect` in every page, e.g. `frontend/src/pages/student/ApplyPage.tsx` (form state, validation), `ApplicantsPage.tsx` (debounced search), `lib/useReveal.ts`, `lib/useMyIdCard.ts` |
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
| H. Validation and error handling | Client: field-level errors on every form. Server: Zod DTOs, file type/size limits, rate limits, friendly error messages (`src/lib/errors.ts`) |
| I. Main processes | Apply → wait → faculty decides → letter emailed and shown to student |
| J. Submit, retrieve, update, manage | Create (submit), read (my application, lists, detail), update (decision, resend letter), delete (withdraw) |

## 📄 License

MIT. Started from [express-next-auth-kit](https://github.com/Tobikun11-Arch/express-next-auth-kit); see [LICENSE](LICENSE).
