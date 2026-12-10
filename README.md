# Sumin Portfolio

This repository contains a public portfolio website and its content-management backend.

| Folder | Purpose |
| --- | --- |
| [`frontend/`](frontend/) | Public Vite + React portfolio site |
| [`backend/`](backend/) | Next.js app, PostgreSQL database, Prisma ORM, REST APIs, and admin CMS |

## Requirements

- Node.js 20 or newer
- npm
- PostgreSQL running locally or a hosted PostgreSQL database

## Clone and install

```bash
git clone -b feat/nextjs-backend git@github.com:sumin9867/protfolio.git
cd protfolio
```

Install dependencies for both apps:

```bash
cd frontend
npm install

cd ../backend
npm install
```

## Backend setup

Create `backend/.env` from the example:

```bash
cd backend
cp .env.example .env
```

Update these values in `backend/.env`:

```env
DATABASE_URL="postgresql://portfolio:portfolio123@localhost:5432/portfolio_cms"
ADMIN_EMAIL="admin@example.com"
ADMIN_PASSWORD="change-this-password"
```

The `.env` file contains secrets and is intentionally ignored by Git. Never commit real credentials.

Prepare the database and generated Prisma client:

```bash
npx prisma generate
npx prisma migrate deploy
npx prisma db seed
npx tsx scripts/create-admin.ts
```

Start the backend:

```bash
npm run dev
```

Backend URLs:

- Website/backend home: http://localhost:3000
- Admin login: http://localhost:3000/admin
- Admin dashboard: http://localhost:3000/admin/dashboard
- Health check: http://localhost:3000/api/health

## Frontend setup

In a second terminal:

```bash
cd frontend
npm run dev
```

Open http://localhost:5173.

The frontend is currently a separate Vite application. The Next.js backend owns the database and admin CMS APIs.

## Authentication

The admin login flow is:

```text
Login form
  → POST /api/auth/login
  → bcrypt password verification
  → Session database record
  → HTTP-only session cookie
```

The `POST`, `PUT`, and `DELETE` methods for content APIs require a valid session. Public `GET` methods read portfolio content.

## Content APIs

```text
GET/POST/PUT/DELETE  /api/projects
GET/POST/PUT/DELETE  /api/services
GET/POST/PUT/DELETE  /api/experiences
GET/POST/PUT/DELETE  /api/testimonials
POST                 /api/auth/login
GET                  /api/auth/me
POST                 /api/auth/logout
```

## Project structure

```text
backend/
  prisma/schema.prisma       Database models
  prisma/seed.ts              Initial portfolio content
  scripts/create-admin.ts    Creates or updates the admin user
  src/lib/prisma.ts           Shared Next.js Prisma client
  src/lib/data.ts             Cached public data queries
  src/lib/auth.ts             Session lookup helper
  src/app/api/                REST API route handlers
  src/app/admin/              Login and CMS dashboard

frontend/
  src/sections/               Public portfolio sections
  src/data/content.ts         Frontend content
  public/                     Images and static assets
```

## Useful commands

```bash
# Backend
npm run dev
npm run lint
npm run build

# Database
npx prisma studio
npx prisma migrate deploy
npx prisma db seed

# Frontend
npm run dev
npm run build
npm run preview
```

## Important notes

- Run backend and frontend commands from their respective folders.
- Run `scripts/create-admin.ts` after setting `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
- Do not commit `.env`, session cookies, `node_modules`, `.next`, or generated Prisma output.
- The admin dashboard currently provides CRUD screens for projects, services, experience, and testimonials.
