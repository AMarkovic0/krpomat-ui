# Krpomat UI

Web dashboard for monitoring and managing Krpomat vending machines, sales analytics, online/offline timelines, products, and users.

## Tech Stack

- **Framework**: Vite + React 18 + TypeScript
- **UI**: Tailwind CSS + shadcn/ui (Radix UI) + Lucide icons
- **Data & Charts**: TanStack Query, Axios, Recharts, React Hook Form + Zod, React Router

## Features

- **Vending Machines Dashboard**: Live online/offline status, stock indicators with per-slot product tooltips, machine settings (name, phone, company assignment, slot count `1–5`), and per-slot product assignment.
- **Sales & Uptime Analytics**: Date-range sales overview, monthly average sales history, online/offline timeline, and configurable CSV export (including assigned slot products).
- **Product Management**: Inline-editable batch product table with preset (`Krpe`, `Jelkice`) and custom categories, product codes, integer RSD pricing, and single-request batch save.
- **User Management**: Admin user creation, username updates, and password management.

## Configuration

API host settings live in `src/api/config.ts`:
- **Development**: `http://localhost:5000/api/v1`
- **Production**: `https://app.krpomat.rs:443/api/v1`

## Development & Build

```sh
npm install
npm run dev
```

```sh
# Type-check, lint, and production build
npx tsc --noEmit
npm run lint
npm run build
```
