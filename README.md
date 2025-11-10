# Sistema de Reservas — Restaurante Familiar

Monorepo con backend NestJS + Prisma (PostgreSQL) y frontend React + Vite + Tailwind. Incluye gestión de mesas, clientes, reservas, disponibilidad y tablero del día.

## Estructura

- `apps/api`: API NestJS (TypeScript), Prisma, reglas de negocio.
- `apps/web`: Frontend React + Vite + Tailwind, React Query, router y tiempo real.

## Requisitos

- Node.js 18+
- PostgreSQL (o usa servicios gestionados)

## Variables de entorno

Crear `apps/api/.env` con:

```
DATABASE_URL="postgresql://user:password@localhost:5432/reservas"
PORT=3000
TZ=UTC
# Formato: mon-fri:12:00-22:00;sat-sun:10:00-23:00
BUSINESS_HOURS=mon-fri:12:00-22:00;sat-sun:10:00-23:00
# Fechas ISO separadas por coma
HOLIDAYS=
CORS_ORIGIN=http://localhost:5173
```

## Backend (NestJS)

1. Instala dependencias en `apps/api` y genera el cliente Prisma:
   - `npm i`
   - `npm run prisma:generate`
2. Migra la base de datos:
   - `npm run prisma:push`
3. Arranca el servidor:
   - `npm run start:dev`

## Frontend (React)

1. Instala dependencias en `apps/web`:
   - `npm i`
2. Arranca el cliente web:
   - `npm run dev`

## Docker (PostgreSQL + API + Web)

Requiere Docker y Docker Compose.

- Construir y levantar todo:
  - `docker compose up --build`
- Servicios:
  - DB PostgreSQL: `localhost:5432` (db=reservas, user=app, pass=app)
  - API NestJS: `http://localhost:3000`
  - Web (nginx): `http://localhost:5173` (sirve build de Vite y proxy `/api` al backend)

Notas:
- La API ejecuta `prisma migrate deploy` (o `db push`) al iniciar el contenedor.
- El frontend usa `/api` como base; en desarrollo Vite hace proxy a `:3000`, y en Docker nginx reenvía `/api` al servicio `api`.

## Rutas principales

- Mesas: `POST /tables`, `GET /tables`, `PATCH /tables/:id`, `DELETE /tables/:id`
- Clientes: `POST /customers`, `GET /customers?query=`, `GET /customers/:id/history`
- Reservas: `POST /reservations`, `GET /reservations?date=YYYY-MM-DD`, `GET /reservations/:id`, `PATCH /reservations/:id`, `DELETE /reservations/:id`
- Disponibilidad: `GET /availability?date=YYYY-MM-DD&time=HH:mm&partySize=2`

## Notas

- El código incluye validaciones de capacidad, horarios laborales y no solapar reservas por mesa en [startAt, endAt).
- Se emiten eventos de tiempo real (placeholders) listos para Socket.IO.
