<div align="center">

# HRMS

**A full-stack Human Resource Management System**

Manage employee profiles, departments, attendance, leave, payroll, and announcements through role-based workspaces.

</div>

---

## Overview

HRMS is a MERN application with separate workspaces for **Admin**, **HR**, and **Employee** users. The React frontend communicates with a versioned Express API, which stores application data in MongoDB through Mongoose.

An optional Groq-powered assistant can provide general HRMS guidance. It is not connected to employee records.

## Features

- **Role-based access:** separate permissions and workspaces for admins, HR staff, and employees.
- **Employee and department management:** create and view employee profiles and departments.
- **Profile photos:** users and admins can upload profile photos to Cloudinary.
- **Attendance:** record check-ins and check-outs.
- **Leave management:** submit requests, review leave history, and update request status.
- **Payroll:** create payroll records and view an employee's payroll history.
- **Announcements:** publish and view organization announcements.
- **Assistant:** optional Groq chat on the public portal and authenticated workspaces.
- **Responsive UI:** React interface styled with Tailwind CSS and reusable glassmorphism components.

## Tech Stack

| Area | Technologies |
|---|---|
| Frontend | Next.js 16, React 19, TypeScript, Axios, Redux Toolkit, Tailwind CSS |
| Backend | Node.js, Express 5 |
| Database | MongoDB, Mongoose |
| Authentication | JSON Web Tokens (JWT) |
| Assistant | Groq Chat Completions API (optional) |

## Project Structure

```text
HRMS/
├── backend/
│   ├── config/          # Database connection
│   ├── controllers/     # API request handlers
│   ├── middleware/      # Authentication, role checks, rate limits
│   ├── models/          # Mongoose schemas
│   ├── routes/          # API route definitions
│   ├── utils/           # Shared helpers and initial admin setup
│   └── server.js        # Express entry point
├── frontend/
│   ├── public/
│   └── src/
│       ├── app/         # Next.js routes and Redux provider
│       ├── components/  # Shared common and layout components
│       ├── features/    # Feature pages and API calls
│       ├── hooks/       # Typed Redux and API hooks
│       ├── redux/       # Store, reducers, and Redux slices
│       ├── services/api/# Axios instance and API helpers
│       ├── styles/      # Global styles
│       └── utils/       # Formatting and date helpers
└── README.md
```

## Getting Started

### Prerequisites

- Node.js **20.19 or newer**
- MongoDB running locally, or a MongoDB Atlas connection string
- npm

### 1. Configure the backend

Create `backend/.env`:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/hrms
JWT_SECRET=replace_with_a_long_random_secret

# Used to create the first admin when no admin exists in the database
ADMIN_LOGIN_ID=ADMIN001
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=replace_with_a_strong_password

# The backend listens on port 8000 by default
PORT=8000

# Required for profile photo uploads; get these from your Cloudinary dashboard
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

# Optional: enable the Groq assistant
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=openai/gpt-oss-20b
```

Use your own MongoDB URI for Atlas or a non-default local setup. Choose a long, unique `JWT_SECRET` and a strong initial admin password. Keep `.env` private and never commit real credentials.

The backend creates the initial admin account on startup only if the database does not already contain an admin. Set the `ADMIN_*` values before the first start.

The frontend calls the Express API directly. Its default API base URL is `http://127.0.0.1:8000/api/v1`, matching the backend's built-in port. The value is set in `frontend/.env.local`; use `frontend/.env.example` as the template if needed:

```env
NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000/api/v1
```

The Groq assistant is optional. Create an API key in the [Groq Console](https://console.groq.com/keys) and add it only to `backend/.env`. Without `GROQ_API_KEY`, assistant chat is not available. The model defaults to `openai/gpt-oss-20b` if `GROQ_MODEL` is omitted.

Profile photo uploads use Cloudinary. Add the three `CLOUDINARY_*` variables to `backend/.env`; keep the API secret private and never commit real credentials.

### 2. Install dependencies

From the project root:

```bash
cd backend
npm install
cd ../frontend
npm install
```

### 3. Start the application

Open two terminals from the project root.

**Terminal 1 — backend**

```bash
cd backend
npm run dev
```

**Terminal 2 — frontend**

```bash
cd frontend
npm run dev
```

Next.js prints the frontend URL when it starts (normally `http://localhost:3000`). The backend is at `http://127.0.0.1:8000` and its health check is `http://127.0.0.1:8000/health`.

To create a production frontend bundle:

```bash
cd frontend
npm run build
```

## API Overview

The API is mounted at `/api/v1`. Protected endpoints require a JWT bearer token; some endpoints also check the caller's role.

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/health` | Check backend status |
| `POST` | `/api/v1/auth/login` | Sign in |
| `POST` | `/api/v1/auth/register` | Register an account |
| `GET` | `/api/v1/auth/hr-accounts` | List HR accounts (admin) |
| `GET` | `/api/v1/auth/employee-accounts` | List employee accounts (admin/HR) |
| `POST` | `/api/v1/auth/create-hr` | Create an HR account (admin) |
| `POST` | `/api/v1/auth/create-employee` | Create an employee account (admin/HR) |
| `PUT` | `/api/v1/auth/me/photo` | Upload the signed-in user's profile photo |
| `PUT` | `/api/v1/auth/employee-accounts/:id/photo` | Upload an employee photo (admin) |
| `GET` | `/api/v1/departments` | List departments (admin) |
| `POST` | `/api/v1/departments/create` | Create a department (admin) |
| `GET` | `/api/v1/employees` | List employees (admin) |
| `POST` | `/api/v1/employees/create` | Create an employee profile (admin/HR) |
| `POST` | `/api/v1/attendance/check-in` | Record check-in |
| `POST` | `/api/v1/attendance/check-out` | Record check-out |
| `POST` | `/api/v1/leaves/apply` | Apply for leave |
| `GET` | `/api/v1/leaves/my-leaves` | View the signed-in user's leave history |
| `PUT` | `/api/v1/leaves/:id/status` | Update a leave request (admin/HR) |
| `POST` | `/api/v1/payroll/create` | Create a payroll record (admin/HR) |
| `GET` | `/api/v1/payroll/my` | View the signed-in employee's payroll history |
| `GET` | `/api/v1/announcements` | List announcements |
| `POST` | `/api/v1/announcements/create` | Publish an announcement (admin/HR) |
| `POST` | `/api/v1/assistant/public-chat` | Send a guest assistant message (Groq required) |
| `POST` | `/api/v1/assistant/chat` | Send an authenticated assistant message (Groq required) |


