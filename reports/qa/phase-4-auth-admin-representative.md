# Phase 4: Authentication, Admin and Representative Workflows

**Priority:** P1  
**Target Services:** `backend/src/services/auth.service.ts`, `backend/src/services/admin.service.ts`, `backend/src/services/affiliate.service.ts`

---

## 1. Customer Authentication Architecture

- **Endpoints:**
  - `POST /api/auth/register`: Password hashed using bcrypt with salt rounds = 10.
  - `POST /api/auth/login`: Issues signed JWT access token (`7d` standard / `30d` remember me).
  - `POST /api/auth/google`: Verifies Google ID tokens via `google-auth-library`.
- **Security Safeguards:**
  - `authLimiter` rate limiter prevents brute-force login attacks.
  - Token verification rejects invalid, tampered, or expired tokens.
  - Inactive accounts (`isActive: false`) are denied access.

---

## 2. Admin Portal & Operational Capabilities

- **Role Guard:** `requireRole(UserRole.ADMIN, UserRole.STAFF)` applied across `/api/admin/*`.
- **Order Registry:**
  - Live pagination, customer search, status filtering, and payment status filtering.
  - Detail inspection modal displaying shipping address snapshot, item variants, and carrier tracking.
  - Postpaid COD status updates with automatic toast feedback.
  - Stripe payments rendered as read-only status indicators.
- **Refund Processing:**
  - Validates refundable balance, executes Stripe API refunds with idempotency keys, records `refund_records`, restocks inventory, and reverses commissions.

---

## 3. Representative Portal & MLM Isolation

- **Data Privacy & Tenant Isolation:**
  - Representative API routes (`/api/affiliates/me`, `/api/commission`) scope queries strictly to the authenticated `req.user.id`.
  - Representatives cannot view other representatives' customer PII, raw payout bank details, or downline earnings outside their authorized tree.
- **Earnings & Commission Tracking:**
  - Breakdown by direct sales (20%), team upline overrides (5%, 4%, 3%, 2%, 1%), pending 30-day holds, and available payout balances.

