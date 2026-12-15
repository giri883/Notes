# MyNotes — Full-Stack Personal Notes App

A full-stack personal notes management application built with **React**, **TypeScript**, **Node.js**, **Express.js**, **MongoDB (Mongoose)**, **JWT**, and **bcrypt**.

## Features

- **User Authentication**: Sign Up (`/signup`), Login (`/login`), protected Dashboard (`/dashboard`), and Logout.
- **Secure Password Hashing**: Passwords are hashed with `bcryptjs` (12 salt rounds) before saving to MongoDB and verified during login.
- **JWT Protected API**: All `/api/notes` routes verify the JWT on the server and strictly scope database queries to the authenticated user's ID.
- **Complete Notes CRUD**: Create, view, edit, and delete personal notes with a confirmation dialog.
- **Instant Search & Filtering**: Filter notes by title or content in real time, and switch between **All Notes** and **Recent Notes** (updated in the last 7 days), always ordered by latest updated first.
- **Responsive Interface**: Clean purple, white, and light-grey workspace with desktop sidebar, mobile slide-over drawer, loading skeletons, empty states, and toast notifications.

## Folder Structure

```text
├── server.ts                          # Express + Vite full-stack entry point (port 3000)
├── server/
│   ├── config/db.ts                   # MongoDB Mongoose connection (MONGODB_URI or embedded fallback)
│   ├── models/
│   │   ├── User.ts                    # User schema (name, unique email, hashed password, createdAt)
│   │   └── Note.ts                    # Note schema (title, content, user ref, createdAt, updatedAt)
│   ├── middleware/
│   │   ├── authMiddleware.ts          # JWT verification middleware
│   │   └── errorMiddleware.ts         # Centralized API error handler
│   ├── controllers/
│   │   ├── authController.ts          # Signup, Login, Me, Logout handlers
│   │   └── noteController.ts          # User-scoped Notes CRUD handlers
│   ├── routes/
│   │   ├── authRoutes.ts              # /api/auth/*
│   │   └── noteRoutes.ts              # /api/notes/*
│   └── utils/authUtils.ts             # JWT sign/verify, cookie & sanitization helpers
├── src/
│   ├── App.tsx                        # Protected SPA routing & providers
│   ├── index.css                      # Tailwind CSS theme & typography
│   ├── types/index.ts                 # Shared TypeScript interfaces
│   ├── services/api.ts                # Typed API client with in-memory JWT & 401 session-expiry handling
│   ├── context/
│   │   ├── AuthContext.tsx            # Authentication state & actions
│   │   └── ToastContext.tsx           # Success & error notification system
│   └── components/                    # AuthPage, Sidebar, Dashboard, NoteCard, NoteModal, DeleteConfirmModal
├── .env.example
└── package.json
```

## API Endpoints

### Authentication
- `POST /api/auth/signup` — Register a new user (`{ name, email, password }`)
- `POST /api/auth/login` — Authenticate an existing user (`{ email, password }`)
- `GET /api/auth/me` — Retrieve the currently authenticated user (protected)
- `POST /api/auth/logout` — Sign out and clear the session cookie

### Notes (JWT Protected)
- `POST /api/notes` — Create a note (`{ title, content }`)
- `GET /api/notes` — List all notes belonging to the logged-in user (supports `?search=` and `?view=recent`)
- `GET /api/notes/:id` — Fetch a single note owned by the logged-in user
- `PUT /api/notes/:id` — Update a note owned by the logged-in user
- `DELETE /api/notes/:id` — Delete a note owned by the logged-in user

## Installation & Running Locally

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env` and set your MongoDB URI and JWT secret:
   ```bash
   cp .env.example .env
   ```
   ```env
   PORT=3000
   MONGODB_URI=mongodb://127.0.0.1:27017/mynotes
   JWT_SECRET=replace-with-a-strong-32-character-random-secret
   JWT_EXPIRES_IN=7d
   ```
   > **Note**: If `MONGODB_URI` is left blank in development, the server automatically starts a local embedded MongoDB instance backed by `.data/mongodb` so you can run the app immediately without external setup.

3. **Start the development server**:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` in your browser.

4. **Build and run for production**:
   ```bash
   npm run build
   NODE_ENV=production npm start
   ```
