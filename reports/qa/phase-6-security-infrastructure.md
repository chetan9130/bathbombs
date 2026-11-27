# Phase 6: Security and Infrastructure

**Priority:** P1  
**Target Files:** `backend/src/app.ts`, `backend/.env`, `.gitignore`, `backend/src/middlewares/`

---

## 1. CORS Origin Hardening (`app.ts`)

### Vulnerability Identified:
The original CORS origin check utilized substring searches:
```ts
if (allowedOrigins.includes(origin) || process.env.NODE_ENV !== 'production' || origin.includes('localhost') || origin.includes('127.0.0.1'))
```
This allowed any malicious domain containing the string `localhost` (such as `https://attacker-localhost.com`) to bypass browser CORS policy and access authenticated cross-origin endpoints.

### Remediation Applied:
Refactored to strict exact-match comparison and constrained development regex:
```ts
const allowedOrigins = [
  'https://ilovesurprises.com',
  'https://www.ilovesurprises.com',
  'http://177.7.41.135',
  'https://177.7.41.135',
  'http://localhost:5173',
  'http://localhost:3000',
  'http://localhost:4173',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:3000',
];
const isExactAllowed = allowedOrigins.includes(origin);
const isLocalDevLoopback =
  process.env.NODE_ENV !== 'production' &&
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);

if (isExactAllowed || isLocalDevLoopback) {
  return callback(null, true);
}
return callback(new Error('Not allowed by CORS'));
```
Any arbitrary or spoofed domains containing `localhost` are rejected with HTTP 403 / CORS rejection.

---

## 2. Secrets & Repository Hygiene

- **Root `.gitignore` Created:** Added comprehensive ignore patterns covering `.env`, `.env.*`, `ADMIN_CREDENTIALS.md`, `*CREDENTIALS*`, `*.pem`, `*.key`, `node_modules/`, `dist/`, and scratch files.
- **Environment Isolation:**
  - Production secrets (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `JWT_SECRET`, `RESEND_API_KEY`) reside exclusively in runtime environment variables.
  - Provided clean template in `backend/.env.example`.

---

## 3. Rate Limiting & Input Validation

- **Rate Limiters:**
  - `checkoutLimiter`: Constrains excessive checkout attempts.
  - `authLimiter`: Limits brute-force login attempts.
  - `apiLimiter`: General API gateway protection.
- **Zod Validation Middleware:** All incoming request bodies, URL params, and query strings are validated with strict schemas before reaching controller logic.

