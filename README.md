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

3. Open `http://localhost:5173` and sign in with the seeded administrator account.

## Switch to MongoDB for deployment

Set these environment variables in the deployment platform (for example, Vercel) and redeploy:

```text
DB_DRIVER=mongo
MONGODB_URI=<your MongoDB Atlas connection string>
JWT_SECRET=<a unique random secret of at least 32 characters>
CLIENT_URL=<your deployed frontend URL>
ADMIN_NAME=School Administrator
ADMIN_EMAIL=<your administrator email>
ADMIN_PASSWORD=<a strong administrator password>
```

`DB_DRIVER=mongo` selects the existing Mongoose models and MongoDB API. JSON storage is deliberately restricted to local development: it is a single-process file store, and serverless platforms do not provide durable writable local files.

## Project layout

```text
backend/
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

## API overview

All API responses are JSON. Protected endpoints require `Authorization: Bearer <token>`.

| Method | Path | Access |
|---|---|---|
| POST | `/api/auth/login` | Public, rate-limited |
| GET | `/api/auth/me` | Signed-in user |
| GET | `/api/dashboard` | Signed-in user |
| GET | `/api/:resource?page=1&limit=20&search=...` | Role-scoped read |
| POST | `/api/:resource` | Resource role permissions |
| PATCH | `/api/:resource/:id` | Admin (or permitted resource role) |
| DELETE | `/api/:resource/:id` | Admin (or permitted resource role) |
| GET | `/api/health` | Public health check |

Supported `:resource` names: `students`, `teachers`, `parents`, `classes`, `subjects`, `timetable`, `attendance`, `exams`, `fees`, and `notices`. Admins manage school records. Teachers can read their assigned-class timetable, attendance and exam data and create/update those records. Students and parents have read-only, scoped views; parents see only their linked children. Admins must add users, assign class/subject links and establish the relationships before role-scoped dashboards contain data. The resource pages support creating, editing and deleting permitted records; relationship fields accept record IDs, which can be copied from each record row.

## Notes

- Passwords are bcrypt-hashed in both storage modes; password fields are excluded from normal user responses. MongoDB mode uses Mongoose validation and JSON mode uses equivalent controller-level checks.
- Dashboard APIs provide live totals, seven-month attendance and exam trends, and role-specific records. The upcoming calendar cards are example events; connect them to a school calendar before using them operationally.
- This starter intentionally does not process payments or provide password reset, email delivery, or production hosting configuration. Use HTTPS, a managed secret store, database backups and reviewed operational policies before deployment.
