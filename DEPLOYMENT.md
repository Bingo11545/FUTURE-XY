# FUTURE XY — Backend Deployment (AletCloud)

## Start command
- Working directory: repository root (`FUTURE-XY`).
- Install: `npm install`
- Build: none required for the backend (do not configure a build command; the root `build` script builds the frontends).
- Start: `npm run start -w backend` (or `node backend/src/server.js`).
- The process must stay in the foreground; AletCloud injects `PORT`.

## Required environment variables
Set these in the AletCloud environment (never commit them):

```
NODE_ENV=production
PORT=5000                 # injected by AletCloud
MONGODB_URI=mongodb+srv://...   # MongoDB Atlas, TLS
CLIENT_URL=https://futurexy.com.et
ADMIN_URL=https://future-xy-9ya.vercel.app
SESSION_SECRET=<32+ random chars>
COOKIE_SECRET=<32+ random chars>
TRUST_PROXY=1             # AletCloud sits behind a reverse proxy
ADMIN_EMAIL=admin@...     # used to seed the first admin on an empty DB
ADMIN_PASSWORD=<12+ chars, not a placeholder>
```

Optional: `SITE_URL`, analytics settings, email, Cloudinary (see `.env.example`).

## Health checks
- Liveness: `GET /health` (also `/healthz`, `/api/v1/health`) → 200 when the process is up.
- Readiness: `GET /ready` (also `/readyz`, `/api/v1/ready`) → 200 only when MongoDB is connected, 503 otherwise.
- Configure AletCloud's health check to `/health` (or `/ready` if it should wait for the database).

## Notes
- The backend binds to `0.0.0.0` and reads `PORT` from the environment.
- Missing required variables make the process exit immediately with a clear `[env]` error in the logs.
- Database connection failures are logged and the process exits (no silent hang).
- Frontends (Vercel) must set `VITE_API_URL` to the deployed backend origin.
