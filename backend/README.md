# Portfolio Backend

This is the Next.js backend and admin CMS for the portfolio project.

## Stack

- Next.js App Router
- TypeScript
- PostgreSQL
- Prisma ORM
- REST API route handlers
- bcryptjs sessions and HTTP-only cookies
- Zod validation for testimonials

## Local setup

From this directory:

```bash
npm install
cp .env.example .env
```

Configure `.env`:

```env
DATABASE_URL="postgresql://portfolio:portfolio123@localhost:5432/portfolio_cms"
ADMIN_EMAIL="admin@example.com"
ADMIN_PASSWORD="change-this-password"
```

Then initialize the database:

```bash
npx prisma generate
npx prisma migrate deploy
npx prisma db seed
npx tsx scripts/create-admin.ts
```

Start Next.js:

```bash
npm run dev
```

Open:

- http://localhost:3000/admin — login screen
- http://localhost:3000/admin/dashboard — CMS dashboard
- http://localhost:3000/api/health — health check

## Authentication

`POST /api/auth/login` verifies the admin password with bcrypt and creates a database session. The browser receives an HTTP-only `session` cookie.

```text
src/app/api/auth/login/route.ts
src/app/api/auth/me/route.ts
src/app/api/auth/logout/route.ts
src/lib/auth.ts
```

Content mutations require authentication:

```text
POST, PUT, DELETE → authenticated
GET               → public
```

## API routes

```text
/api/projects
/api/services
/api/experiences
/api/testimonials
/api/auth/login
/api/auth/me
/api/auth/logout
```

## Database

Models are defined in [`prisma/schema.prisma`](prisma/schema.prisma):

- `Project`
- `Service`
- `Experience`
- `Testimonial`
- `User`
- `Session`

The seed script inserts portfolio content. It does not create the admin user. Run `scripts/create-admin.ts` to create or update that user.

Useful commands:

```bash
npx prisma studio
npx prisma migrate deploy
npx prisma db seed
npm run lint
npm run build
```

## Folder guide

```text
prisma/                    Schema, migrations, and content seed
scripts/create-admin.ts    Standalone admin-user setup script
src/lib/prisma.ts          Shared Prisma client for Next.js
src/lib/data.ts            Cached public database queries
src/lib/auth.ts            Session lookup helper
src/app/api/               REST API handlers
src/app/admin/             Login screen and dashboard UI
```

Keep `.env`, session cookies, `node_modules`, `.next`, and `generated/prisma` out of Git.
