# TaskNest | Full-Stack Task Manager

TaskNest is a full-stack task management application built with React, Vite, Node.js, Express, MongoDB, Mongoose, and JWT authentication.

## Features
- User registration and login with bcrypt password hashing.
- JWT-protected dashboard and task API.
- Create, view, edit, complete, filter, and delete tasks.
- User-owned task records enforced by backend queries.
- Loading skeletons, empty states, and notification messages.
- Server-side validation and centralized error responses.

## Stack
- Frontend: React 18, Vite, React Router
- Backend: Node.js, Express
- Database: MongoDB with Mongoose
- Authentication: JWT and bcryptjs
- Middleware: Helmet, CORS, express-rate-limit

## Windows requirements
Install Node.js 20+, MongoDB Community Server (or use MongoDB Atlas), and Visual Studio Code. Extract the ZIP to a writable folder and open the `TaskNest` root in VS Code.

## Start the backend
Open Terminal > New Terminal in VS Code and run these PowerShell commands:

```powershell
cd backend
Copy-Item .env.example .env
npm install
```

Edit `backend/.env` and set a strong private `JWT_SECRET`. Ensure MongoDB is running. Then:

```powershell
npm run dev
```

The API listens on `http://localhost:5000`. Verify `http://localhost:5000/api/health`.

## Start the frontend
Open a second integrated terminal:

```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev
```

Open the local Vite address shown in the terminal, normally `http://localhost:5173`.

## Authentication design
The server returns a signed JWT after successful signup or login. React keeps the token in application memory and sends it in `Authorization: Bearer <token>` for protected requests. The token is not saved in localStorage. A page refresh therefore clears the session and requires another sign-in. For deployment, use HTTPS and a carefully configured server-managed session or token lifecycle.

## API routes
| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/signup` | Register an account |
| POST | `/api/auth/login` | Authenticate an account |
| GET | `/api/tasks` | List current user's tasks |
| POST | `/api/tasks` | Create a task |
| GET | `/api/tasks/:id` | Read one owned task |
| PUT/PATCH | `/api/tasks/:id` | Update task fields |
| DELETE | `/api/tasks/:id` | Delete an owned task |
| GET | `/api/health` | Check API availability |

## Security notes
Never commit `.env` files. Keep secrets out of frontend variables. The backend scopes task operations to the authenticated user's ID. This is an academic development project; complete the test plan and deployment hardening before describing it as production-ready.
