# Phase 0: Repository Discovery and Baseline Audit

**Project:** I Love Surprises  
**Production URL:** https://ilovesurprises.com  
**Reference Source:** https://jewelrycandles.com  
**Date:** 31 October 2026 / 01 November 2026  
**Auditor:** Senior Full-Stack & QA Architecture Team  

---

## 1. Executive Summary

This repository comprises an e-commerce platform featuring scented surprise candles, wax melts, and bath products containing genuine legal-tender cash ($2 up to $2,500) or appraised fine jewelry ($15 up to $7,500), alongside a 5-tier affiliate/representative network.

The system is constructed with a modern TypeScript stack:
- **Frontend:** React 19, Vite, Tailwind CSS, Lucide Icons, React Router.
- **Backend:** Node.js, Express, Prisma ORM, PostgreSQL (Supabase pooler + direct connection), Stripe SDK, Nodemailer, Resend API.
- **Deployment:** Hostinger VPS (177.7.41.135) with PM2 process manager and Nginx reverse proxy.

---

## 2. Identified Modules & Architecture

### 2.1 Backend Modules (`backend/src/`)
- **Payment & Checkout (`services/payment.service.ts`):** Creates server-calculated checkout sessions, enforces inventory availability, handles Stripe Checkout Sessions, verifies raw webhook signatures, and triggers idempotent order payments.
- **Order Lifecycle (`services/order.service.ts`):** Handles fulfillment status transitions (Processing -> Shipped -> Delivered), row-level locked refunds via `SELECT ... FOR UPDATE`, inventory restocking, carrier tracking URL generation, and customer notes.
- **Affiliate & MLM Commissions (`services/commission.service.ts`):** 5-tier unilevel downline compensation (20% direct, 5% L1, 4% L2, 3% L3, 2% L4, 1% L5; max 35%), 30-day commission hold window, and full/partial refund reversal ledger.
- **Product & Catalog (`services/product.service.ts`):** CRUD operations, collection associations, review aggregation, and stock tracking.
- **Email Dispatch (`services/email.service.ts`):** Dual-layer transactional mailer supporting Resend HTTP API and Nodemailer SMTP fallback for customer confirmation and admin order alerts.
- **Security Middleware (`middlewares/`):** JWT bearer verification with role-based authorization (`CUSTOMER`, `STAFF`, `ADMIN`), rate limiters (`checkoutLimiter`, `apiLimiter`), and CORS origin allowlists.

### 2.2 Frontend Modules (`frontend/src/`)
- **Storefront & Navigation:** Dynamic categories, approved collection mapping, unified surprise dropdown, and responsive catalog browsing.
- **Product Details (`pages/ProductDetails.tsx`):** Ring size selector (Sizes 5 to 11), necklace/bracelet type selection, scented options, and customer reviews modal.
- **Checkout & Bag (`pages/Checkout.tsx`, `components/cart/CartDrawer.tsx`):** Guest & authenticated checkout, Stripe redirection, Cash on Delivery option, shipping fee calculation ($50 free shipping threshold), and coupon validation.
- **Admin Control Center (`pages/AdminDashboard.tsx`, `components/admin/`):** Real-time orders registry with read-only Stripe payment indicators and editable COD controls, inventory manager, carrier tracking, refund drawer, and MLM commission payouts.
- **Representative Portal (`pages/AffiliateDashboard.tsx`):** Referral links, team downline visualization, and earnings ledger.

---

## 3. Initial Defect & Security Findings

| ID | Module | Severity | Summary | Baseline Status |
|:---|:---|:---:|:---|:---:|
| SEC-01 | Infrastructure | High | Substring `origin.includes('localhost')` in CORS allowlist allowed origin spoofing | Fixed via regex matching |
| SEC-02 | Secrets | High | `ADMIN_CREDENTIALS.md` tracked without root `.gitignore` | Resolved with root `.gitignore` |
| BUG-01 | Catalog | Medium | 92 soap products in `products.ts` displayed typo `"Real Cash inside up to ,500"` | Fixed to `"$2,500"` |
| BUG-02 | Navigation | Medium | Partner links in `Footer.tsx` pointed to `#affiliate` without routing handlers | Fixed with active route handlers |
| BUG-03 | Content | Medium | Visible developer callouts `"IMPORTANT BEFORE PUBLISHING"` on public legal pages | Removed from all 3 legal pages |
| BUG-04 | Admin Orders | Medium | Stripe prepaid orders displayed confusing manual edit & COD conversion buttons | Streamlined to read-only status |
| FEAT-01 | Email | High | Automated order emails to customer and admin were unconfigured | Implemented with Resend & SMTP |

---

## 4. Test Coverage Baseline

- **Backend:** Vitest test suite configured for unit & isolated service tests (`order.service.ts`, `payment.service.ts`, `commission.service.ts`).
- **Frontend:** Vitest integration tests for `adminService`, `soapCollection`, `checkout`, and `productService`.
- **TypeScript:** Strict type checking (`tsc -b` on frontend and `tsc` on backend) compiling with 0 errors.

---

## 5. Recommended Implementation & Verification Order

1. **Phase 1:** Financial integrity (refunds, payment states, inventory concurrency, commission calculations).
2. **Phase 2:** Frontend product & cart fixes (variants, ring sizes, shipping fee calculation).
3. **Phase 3:** Catalog parity against JewelryCandles reference dataset.
4. **Phase 4:** Authentication & Admin/Rep role authorization boundaries.
5. **Phase 5:** Legal policy content & navigation link integrity.
6. **Phase 6:** CORS, secret hygiene, and CI/CD automated test gates.
7. **Phase 7:** SEO, performance, and accessibility.

