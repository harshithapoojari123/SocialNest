# SocialNest

SocialNest is a Next.js social media application scaffold with:

- JWT-style auth route handlers for register, login, and logout
- user profile, follow, and follower/following endpoints
- post, like, comment, and feed endpoints
- a polished Tailwind-powered UI shell

## Run locally

```bash
npm install
npm run dev:backend
npm run dev
```

## Notes

- The current implementation uses an in-memory data store so the app works as a self-contained starter.
- Frontend env lives in [frontend/.env.local](e:/SocialNest/frontend/.env.local).
- Backend env lives in [backend/.env.local](e:/SocialNest/backend/.env.local).
- The schema file lives at `backend/supabase/schema.sql`.
- Image uploads can be sent to `POST /api/uploads/image` when your Supabase storage bucket is configured.
- The frontend talks to the separate backend service through `NEXT_PUBLIC_BACKEND_URL`.
- User-facing pages are available at `/`, `/feed`, `/profile`, `/posts/new`, `/login`, and `/register`.

## Env Files

- Copy `frontend/.env.example` to `frontend/.env.local` for frontend-only values.
- Copy `backend/.env.example` to `backend/.env.local` for backend and Supabase values.
