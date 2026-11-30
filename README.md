# Enrollment System

A college enrollment system. **Students** sign up, fill in an application for a program and upload their requirements. **Faculty** review every application, mark each student as qualified or not qualified, and the student automatically receives a confirmation letter by email and on their page.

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
   cp .env.example .env      # fill in MONGO_URI, JWT secrets, SMTP_*, CORS_ORIGINS=http://localhost:5173
   npm run seed:admin        # creates the faculty account from SEED_ADMIN_* in .env
   npm run dev               # http://localhost:5000
   ```
2. **Frontend**
   ```bash
   cd frontend
   npm install
   cp .env.example .env      # VITE_API_URL=http://localhost:5000/api
   npm run dev               # http://localhost:5173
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

- **Backend env:** `MONGO_URI`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `SMTP_*`, `NODE_ENV=production`, `COOKIE_SECURE=true`, `COOKIE_SAMESITE=none`, `CORS_ORIGINS=https://<your-frontend>.vercel.app`
- **Frontend env:** `VITE_API_URL=https://<your-backend>.vercel.app/api`

Uploaded documents are limited to 1 MB each (JPG, PNG or PDF) so a full application stays under Vercel's request size limit.

## License

MIT — based on [express-next-auth-kit](https://github.com/Tobikun11-Arch/express-next-auth-kit). See [LICENSE](LICENSE).
