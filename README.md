# Learn Nest - Classroom & Course Management LMS

Stack: Next.js (frontend), Node.js + Express.js (backend), JSON file storage, JWT auth, multer uploads.

## Folder structure
```
LearnNest_Project/
├── backend/    Express API (port 5000), data in backend/data, uploads in backend/uploads
└── frontend/   Next.js app (port 3000)
```

## Setup (first time only)

Backend:
```
cd backend
npm install
npm run seed      # creates admin: admin@learnnest.com / Admin@123
npm run dev
```

Frontend (second terminal):
```
cd frontend
npm install
npm run dev
```

Open http://localhost:3000  (use "localhost", not 127.0.0.1)

## Accounts
- Admin: admin@learnnest.com / Admin@123 (created by npm run seed)
- Instructors and students: register from the Register page.

## Configuration
- backend/.env       PORT, JWT_SECRET, JWT_EXPIRES_IN, CLIENT_URL
- frontend/.env.local  NEXT_PUBLIC_API_URL=http://localhost:5000/api
Restart the servers after changing these files.

## Backup tip
Keep a ZIP copy of this folder (without node_modules and .next) and push it to GitHub (never push backend/.env).
