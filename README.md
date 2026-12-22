# splivo-admin

Splivo staff console (A01–A08): Next.js 16 with Cache Components, React 19, Tailwind 4. Rules for changing code are in [AGENTS.md](AGENTS.md).

## Run

```sh
cp .env.example .env.local     # SPLIVO_API_URL=http://localhost:3000/v1
npx next dev -p 3001           # the API uses :3000
```

Sign in with a staff account created by the backend's `npm run staff:create`. The first sign-in sets a new password and enrols an authenticator app.

## How it works

- The browser never calls the API. Server components and server actions call `SPLIVO_API_URL` with the staff token from an HttpOnly, SameSite=strict cookie.
- `proxy.ts` and `requireStaff()` only route and hide navigation. **The backend authorizes every request.**
- Privileged actions ask for a reason and, when MFA is older than 15 minutes, an authenticator code (step-up).

## Check

```sh
npx tsc --noEmit && npm run lint && npm run build   # build output is standalone (deploy/admin.Dockerfile)
```
