# FormBuilder — Google Forms Clone

A full-stack form builder with auth, drag-and-drop question editing, public sharing, and a responses dashboard.

## Tech Stack

| Layer     | Technology                          |
|-----------|-------------------------------------|
| Frontend  | React 18 + Vite + Tailwind CSS      |
| Backend   | Node.js + Express                   |
| Database  | SQLite (via Prisma ORM)             |
| Auth      | JWT (jsonwebtoken + bcryptjs)       |
| DnD       | @dnd-kit                            |
| State     | Zustand                             |

---

## Project Structure

```
form/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma      # DB schema (User, Form, Question, Option, Response, Answer)
│   │   └── dev.db             # SQLite database (auto-created)
│   ├── src/
│   │   ├── index.js           # Express app entry
│   │   ├── middleware/auth.js # JWT auth middleware
│   │   ├── routes/            # auth, forms, responses, public
│   │   ├── controllers/       # authController, formController, responseController, publicController
│   │   └── utils/prisma.js    # Prisma client singleton
│   └── package.json
│
└── frontend/
    ├── src/
    │   ├── api/               # axios API clients (auth, forms, public, responses)
    │   ├── components/        # Layout, QuestionEditor, ui/{Button,Input,Card}
    │   ├── pages/             # Login, Signup, Dashboard, FormBuilder, FormFill, Responses
    │   ├── store/             # Zustand stores (authStore, themeStore)
    │   └── App.jsx            # Routes
    └── package.json
```

---

## Installation & Setup

### Prerequisites
- Node.js 18+
- npm

### 1. Backend setup

```bash
cd backend
npm install
npx prisma migrate dev --name init   # creates SQLite DB
```

### 2. Frontend setup

```bash
cd frontend
npm install
```

---

## Running the App

### Start backend (port 3001)
```bash
cd backend
npm run dev
```

### Start frontend (port 5173)
```bash
cd frontend
npm run dev
```

Then open http://localhost:5173

---

## Features

- **Auth**: Sign up / login with JWT
- **Dashboard**: List, create, delete forms; copy share link
- **Form Builder**: Add/edit/delete questions (short answer, paragraph, MCQ, checkboxes), drag-and-drop reorder, required toggle
- **Public Fill Page**: `/form/:id` — no login needed, validates required fields
- **Responses Dashboard**: Summary analytics (bar charts for MCQ), individual response table
- **Dark mode**: Toggle in the navbar, persisted in localStorage

---

## API Reference

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/auth/signup | — | Create account |
| POST | /api/auth/login | — | Login |
| GET | /api/auth/me | JWT | Current user |
| GET | /api/forms | JWT | List my forms |
| POST | /api/forms | JWT | Create form |
| GET | /api/forms/:id | JWT | Get form + questions |
| PUT | /api/forms/:id | JWT | Update title/description |
| DELETE | /api/forms/:id | JWT | Delete form |
| POST | /api/forms/:id/questions | JWT | Add question |
| PUT | /api/forms/:id/questions/:qid | JWT | Edit question |
| DELETE | /api/forms/:id/questions/:qid | JWT | Delete question |
| PUT | /api/forms/:id/questions/reorder | JWT | Reorder questions |
| GET | /api/public/forms/:id | — | Get form (public) |
| POST | /api/public/forms/:id/submit | — | Submit response |
| GET | /api/responses/form/:formId | JWT | Get all responses + analytics |
