# Portfolio Frontend

This folder contains the public portfolio website built with Vite, React, TypeScript, Tailwind CSS, and Framer Motion.

## Development

```bash
npm install
npm run dev
```

Open http://localhost:5173.

Build and preview production output:

```bash
npm run build
npm run preview
```

## Environment

If you use the contact form, copy `.env.example` to `.env` and configure the Formspree form ID:

```bash
cp .env.example .env
```

```env
VITE_FORMSPREE_ID=your-form-id
```

## Structure

```text
src/
  components/          Reusable UI components
  sections/            Hero, bio, services, work, experience, and contact sections
  data/content.ts      Static frontend content
  App.tsx              Page composition
  index.css            Global styles
public/
  apps/                Project application icons
  hero/                Hero images
  logos/               Technology and store logos
```

The backend CMS lives in [`../backend/`](../backend/). It owns PostgreSQL content and the admin dashboard at http://localhost:3000/admin.
