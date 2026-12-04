# Northstar MSMS Project Structure

```text
MSMS/
|-- .github/
|   `-- skills/
|       `-- msms-project/
|           `-- SKILL.md
|-- backend/
|   |-- data/                 # Local JSON storage
|   |-- scripts/
|   |   `-- seedSampleData.js # MongoDB sample seed
|   |-- src/
|   |   |-- config/           # MongoDB connection and JSON store
|   |   |-- controllers/      # Auth and resource handlers
|   |   |-- middleware/       # JWT, RBAC, errors, and 404 handling
|   |   |-- models/           # Mongoose models
|   |   |-- routes/           # REST route definitions
|   |   `-- server.js         # Express application entry point
|   |-- .env.example
|   |-- package.json
|   `-- vercel.json
|-- frontend/
|   |-- src/
|   |   |-- components/       # Shared UI components
|   |   |-- pages/            # Dashboard and resource views
|   |   |-- App.jsx
|   |   |-- api.js            # Authenticated API client
|   |   |-- main.jsx
|   |   `-- styles.css
|   |-- .env.example
|   |-- index.html
|   |-- package.json
|   |-- tailwind.config.js
|   |-- vite.config.js
|   `-- vercel.json
|-- .gitignore
|-- README.md
`-- docs/
    `-- project-structure.md
```

## Ownership

- API configuration and data access belong in `backend/src/config/`.
- Request validation and business logic belong in `backend/src/controllers/`.
- Authorization middleware and route protection belong in `backend/src/middleware/` and `backend/src/routes/`.
- MongoDB schemas belong in `backend/src/models/`.
- Role-aware views and resource UI belong in `frontend/src/pages/`.
- Reusable UI belongs in `frontend/src/components/`.
- All backend HTTP calls should use `frontend/src/api.js` or an equivalent shared API client.
