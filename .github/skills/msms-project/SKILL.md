# Northstar MSMS Project Skill

Use this skill when working on this repository.

## Project overview

Northstar MSMS is a role-based school management system:

- `backend/` - Node.js, Express, JWT authentication, MongoDB models, and local JSON development storage.
- `frontend/` - React 18, Vite, Tailwind CSS, and a role-aware dashboard.

The API is exposed below `/api`. Supported resources are users, classes, subjects, timetable, attendance, exams, fees, and notices.

## Working conventions

1. Keep backend and frontend changes type-safe within their existing JavaScript and JSX patterns.
2. Preserve role checks and authentication behavior on every protected route.
3. Keep JSON storage behavior aligned with MongoDB behavior.
4. Never commit secrets or local database files.
5. Use the existing models, controllers, routes, components, pages, and API client before creating parallel abstractions.
6. Add or update focused tests for behavior changes. Do not test implementation constants or restate working code.

## Commands

Run commands from the relevant application directory.

```powershell
# Backend
cd backend
npm install
npm run dev
npm start
npm run seed:sample

# Frontend
cd frontend
npm install
npm run dev
npm run build
npm run preview
```

## Environment

- Copy `backend/.env.example` to `backend/.env` for the API.
- Copy `frontend/.env.example` to `frontend/.env` for the web app.
- `DB_DRIVER=json` is the local development default.
- `DB_DRIVER=mongo` requires `MONGODB_URI`.
- Production must use MongoDB and a strong `JWT_SECRET`.
- The sample MongoDB seed is non-production-only and refuses duplicate sample data.

## Change workflow

For a new feature:

1. Identify affected models, controllers, routes, API client calls, and UI pages.
2. Implement backend validation and authorization before frontend behavior.
3. Update the resource API and role-aware dashboard consistently.
4. Run the frontend build and the smallest relevant backend verification.
5. Update [README.md](../../../README.md) and [project structure](../../../docs/project-structure.md) when public setup or layout changes.

## Reference data and security

- Passwords must remain bcrypt-hashed and excluded from normal API responses.
- Protected requests require `Authorization: Bearer <token>`.
- Treat relationship fields as record IDs.
- Do not expose MongoDB connection strings, JWT secrets, or demo credentials in frontend code.
- Keep role-scoped reads enforced on the backend, not only in the React UI.
