# Lumina People Workspace

Responsive React + Vite frontend for the HR management API. The workspace includes role-aware sign-in, overview dashboard, people directory, departments, attendance check-in/out, leave management, payroll records, announcements, and profile views.

## Run locally

```bash
cd frontend
npm install
cp .env.example .env
# Set VITE_API_BASE_URL to your API, e.g. http://localhost:8000/api/v1
npm run dev
```

Build for deployment with `npm run build`.

## API assumptions

The API is expected to be reachable under `/api/v1` (or `VITE_API_BASE_URL`) and to return JSON. Login should return an access token in `token`, `access_token`, or `accessToken`, optionally alongside a `user` object. List endpoints can return an array or an object containing `data`, `items`, `results`, `employees`, `leaves`, or `records`. Adjust the service helpers in `src/services/api.js` if your backend uses different routes.
