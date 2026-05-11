# Team Task Manager

A full-stack team task management app with authentication, project/team management, task assignment, status tracking, and role-based access.

## Features
- Signup / Login with JWT authentication
- Admin / Member role enforcement
- Create projects and assign team members
- Create, assign and update task statuses
- Dashboard with task counts and overdue task highlights
- API + SQLite database for relationships and persistence

## Setup
1. Install dependencies
   ```bash
   npm install
   ```
2. Start the app
   ```bash
   npm start
   ```
3. Open `http://localhost:4000`

## Default Admin Account
The server seeds a default admin when the database is empty:
- Email: `admin@team.com`
- Password: `Admin@123`

## Deployment
This app can be deployed to Railway or any Node.js hosting provider.
Set these environment variables for production:
- `JWT_SECRET` — secret key for JWT tokens
- `PORT` — optional app port

Railway setup:
1. Create a new project on Railway.
2. Connect the repository.
3. Set `JWT_SECRET` in Railway environment variables.
4. Deploy using the default Node.js start command: `npm start`

## API Endpoints
- `POST /api/auth/signup`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/dashboard`
- `GET /api/projects`
- `POST /api/projects`
- `POST /api/projects/:projectId/members`
- `GET /api/tasks`
- `POST /api/tasks`
- `PUT /api/tasks/:taskId`

## Notes
- Role-based guards protect project and task APIs.
- Members only access their assigned projects and tasks.
- Admins can create projects and add members.

## Live
- https://team-task-manager-ftm7.onrender.com/
