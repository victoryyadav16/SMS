# Northstar School Management System

A school management app with JWT sign-in, role checks, REST APIs and a responsive React/Tailwind dashboard. The API uses a local JSON file by default for development and can switch to MongoDB for deployment.

## Requirements

- Node.js 20+
- npm

## Local setup

1. Run the API from the `backend` directory:

   ```powershell
   cd backend
   Copy-Item .env.example .env
   npm install
   npm run dev
   ```

   No MongoDB installation or `MONGODB_URI` is needed in this mode. The database is created at `backend/data/school.json`. On first startup, an administrator is seeded using `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env`. If you skip creating `.env`, the local-only login is `admin@school.local` / `ChangeMe123!`. Change these credentials before sharing the app. JSON data is git-ignored and stays on your computer.

2. In a second terminal run the web app:

   ```powershell
   cd frontend
   Copy-Item .env.example .env
   npm install
   npm run dev
   ```

   The frontend sends API requests through Vite's `/api` proxy to `http://localhost:5000`, so keep the backend running in the first terminal.

3. Open `http://localhost:5173` and sign in with the seeded administrator account.

## Deploy with Vercel and MongoDB Atlas

Deploy the frontend and backend as **two Vercel projects** from this repository:

1. Create a Vercel project with the repository root directory set to `backend`. Set these backend environment variables:

```text
DB_DRIVER=mongo
MONGODB_URI=<your MongoDB Atlas connection string>
JWT_SECRET=<a unique random secret of at least 32 characters>
CLIENT_URL=https://<your-frontend-project>.vercel.app
ADMIN_NAME=School Administrator
ADMIN_EMAIL=<your administrator email>
ADMIN_PASSWORD=<a strong administrator password>
```

2. Create another Vercel project from the same repository with the root directory set to `frontend`. Set this **frontend** environment variable:

```text
VITE_API_URL=https://<your-backend-project>.vercel.app/api
```

The value must be the deployed backend's origin followed by `/api`—not `localhost`, and not the full `/api/auth/login` path. The app adds endpoint paths such as `/auth/login` itself. Redeploy the frontend after setting or changing `VITE_API_URL`, because Vite embeds it at build time. Set `CLIENT_URL` to the exact deployed frontend origin, then redeploy the backend if you change it.

In MongoDB Atlas, create a database user and allow network access for the backend deployment. Keep the Atlas connection string and backend secrets in Vercel environment settings; do not put them in frontend variables or commit them.

`DB_DRIVER=mongo` selects the existing Mongoose models and MongoDB API. JSON storage is deliberately restricted to local development: it is a single-process file store, and serverless platforms do not provide durable writable local files. If the browser still reports “Failed to fetch,” verify the backend's `https://<your-backend-project>.vercel.app/api/health` endpoint first, then check the backend deployment logs and that `CLIENT_URL` exactly matches the frontend domain.

## Load sample MongoDB data

For a development or test database, set `DB_DRIVER=mongo` and `MONGODB_URI` in `backend/.env`, then run:

```powershell
cd backend
npm run seed:sample
```

The script adds linked example users, classes, subjects, timetable entries, attendance, exams, fees and notices. It refuses to run in production or if sample users/classes/subjects already exist; use an empty test database. All demo accounts use `DemoPass123!`:

- Admin: `admin@northstar.demo`
- Teachers: `maya.chen@northstar.demo`, `noah.patel@northstar.demo`
- Parent: `olivia.brooks@northstar.demo`
- Students: `ava.brooks@northstar.demo`, `liam.brooks@northstar.demo`, `ella.ross@northstar.demo`, `ethan.ross@northstar.demo`

Change or remove these demo accounts before using the database for real school data. This sample seeder runs directly against MongoDB and is not part of the Vercel deployment.

## Project layout

```text
backend/
  data/         Local JSON development database
  scripts/      MongoDB sample data seeder
  src/
    config/       MongoDB connection and local JSON file store
    controllers/  Authentication, MongoDB and JSON resource handlers
    middleware/  JWT/RBAC, 404 and centralized error handling
    models/       User, class, subject, timetable, attendance, exam, fee, notice
    routes/       Authentication and resource APIs
    server.js
frontend/
  src/
    components/   Login
    pages/        Role-aware dashboard and resource views
    api.js        Authenticated API client
    styles.css
```

See [docs/project-structure.md](docs/project-structure.md) for the complete folder ownership guide and [.github/skills/msms-project/SKILL.md](.github/skills/msms-project/SKILL.md) for repository-specific development guidance.

## API overview

All API responses are JSON. Protected endpoints require `Authorization: Bearer <token>`.

| Method | Path | Access |
|---|---|---|
| POST | `/api/auth/login` | Public, rate-limited |
| POST | `/api/auth/register` | Public, rate-limited; creates Student or Parent account |
| GET | `/api/auth/me` | Signed-in user |
| GET | `/api/dashboard` | Signed-in user |
| GET | `/api/:resource?page=1&limit=20&search=...` | Role-scoped read |
| POST | `/api/:resource` | Resource role permissions |
| PATCH | `/api/:resource/:id` | Admin (or permitted resource role) |
| DELETE | `/api/:resource/:id` | Admin (or permitted resource role) |
| GET | `/api/health` | Public health check |

Supported `:resource` names: `students`, `teachers`, `parents`, `classes`, `subjects`, `timetable`, `attendance`, `exams`, `fees`, and `notices`. Admins manage school records. Teachers can read their assigned-class timetable, attendance and exam data and create/update those records. Students and parents have read-only, scoped views; parents see only their linked children. Admins must add users, assign class/subject links and establish the relationships before role-scoped dashboards contain data. The resource pages support creating, editing and deleting permitted records; relationship fields accept record IDs, which can be copied from each record row.

The sign-in screen also lets new users register as a Student or Parent. Registration creates an active account and signs the user in immediately. Admin and Teacher accounts must be created by an administrator. Student and Parent accounts need to be linked to school records by an administrator before their dashboards show school data.

## Notes

- Passwords are bcrypt-hashed in both storage modes; password fields are excluded from normal user responses. MongoDB mode uses Mongoose validation and JSON mode uses equivalent controller-level checks.
- Dashboard APIs provide live totals, seven-month attendance and exam trends, and role-specific records. The upcoming calendar cards are example events; connect them to a school calendar before using them operationally.
- This starter intentionally does not process payments or provide password reset, email delivery, or production hosting configuration. Use HTTPS, a managed secret store, database backups and reviewed operational policies before deployment.
