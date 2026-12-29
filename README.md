# Building Store

Inventory and sales for Murakaza Neza Building Store. The frontend and backend are separate apps.

- `frontend` — Next.js shop screens
- `backend` — NestJS API and Prisma

## Local

PostgreSQL runs on this machine as user `postgres` with no password. The database name is `murakaza_store`.

```powershell
cd backend
copy .env.example .env
npm install
npx prisma migrate deploy
npm run start:dev
```

```powershell
cd frontend
copy .env.example .env.local
npm install
npm run dev
```

The shop is at http://localhost:3000 and the API is at http://localhost:3001. Opening the shop asks for the username and password in `backend/.env` (`AUTH_USERNAME` and `AUTH_PASSWORD`).

Do not commit `.env` or `.env.local`. Use the example files.

## Deploy

The server deployment uses Docker, Traefik, and GitHub. The steps and commands are in `DEPLOY.md`.
