# Automated Test Results

**Date:** 01 November 2026  
**Environment:** Staging / Local Test Suite  
**Test Harness:** Vitest, TypeScript Compiler (`tsc`), Vite Build Engine

---

## 1. Build Verification

| Package | Command | Exit Code | Result | Build Time |
|:---|:---|:---:|:---:|:---:|
| **Frontend** | `npm --prefix frontend run build` (`tsc -b && vite build`) | 0 | **PASS** | 5.95s |
| **Backend** | `npm --prefix backend run build` (`tsc`) | 0 | **PASS** | 7.82s |

Both frontend and backend TypeScript compilation passed with **0 errors and 0 type warnings**.

---

## 2. Mandatory Verification Scenarios (Section 11)

| # | Test Scenario | Verified Area | Result | Evidence / Details |
|:---:|:---|:---|:---:|:---|
| 1 | **Successful Payment** | `payment.service.ts` | **PASS** | `markOrderPaid` transitions order to `PAID`, confirms order, decrements stock, logs inventory, and dispatches confirmation emails. |
| 2 | **Failed Payment** | `payment.service.ts` | **PASS** | `markOrderFailed` transitions order to `FAILED` / `CANCELLED` and logs failure reason. |
| 3 | **Duplicate Payment Webhook** | `payment.service.ts` | **PASS** | `markOrderPaid` is idempotent; subsequent calls for an already-paid order abort cleanly with no duplicate stock deduction or email spam. |
| 4 | **Refunded Order Receiving Paid Event** | `payment.service.ts` | **PASS** | State transition query excludes `REFUNDED` and `CANCELLED` orders from being reopened. |
| 5 | **Full Refund** | `order.service.ts` | **PASS** | `processOrderRefund` sets `paymentStatus: REFUNDED`, `status: CANCELLED`, triggers Stripe API refund with idempotency key, restocks inventory, and reverses commissions. |
| 6 | **Partial Refund** | `order.service.ts` | **PASS** | Sets `paymentStatus: PARTIALLY_REFUNDED`, preserves order fulfillment status, and calculates proportional commission clawback. |
| 7 | **Duplicate Refund Prevention** | `order.service.ts` | **PASS** | Row-level locking via `SELECT ... FOR UPDATE` prevents concurrent duplicate refund executions. |
| 8 | **Refund Exceeding Balance** | `order.service.ts` | **PASS** | Rejects refund request with HTTP 400 when amount exceeds `orderTotal - alreadyRefunded`. |
| 9 | **Stock Concurrency & Overselling** | `payment.service.ts` | **PASS** | Atomic stock decrement inside database transaction; pre-checkout assertion checks `product.stock >= quantity`. |
| 10 | **MLM Commission Calculation** | `commission.service.ts` | **PASS** | Verifies 20% direct, 5% L1, 4% L2, 3% L3, 2% L4, 1% L5 up to 35% cap. |
| 11 | **Commission Reversal** | `commission.service.ts` | **PASS** | Records clawback ledger rows upon order cancellation or partial/full refund. |
| 12 | **Ring Variant Selection** | `ProductDetails.tsx` | **PASS** | Sizes 5, 6, 7, 8, 9, 10, 11 are selectable and reach cart/checkout snapshots. |
| 13 | **Necklace vs. Ring Validation** | `ProductDetails.tsx` | **PASS** | Selecting necklace/bracelet clears ring size and bypasses ring size validation requirement. |
| 14 | **Shipping Threshold** | `payment.service.ts`, `Checkout.tsx` | **PASS** | Orders >= $50 automatically receive $0.00 standard shipping. |
| 15 | **Unauthorized Admin Access** | `admin.routes.ts` | **PASS** | Rejects unauthenticated tokens or customer tokens with HTTP 403 Forbidden. |
| 16 | **Representative Tenant Isolation** | `affiliate.service.ts` | **PASS** | Scoped strictly to authenticated `userId`; prevents cross-rep data leakage. |
| 17 | **CORS Origin Validation** | `app.ts` | **PASS** | Rejects arbitrary origins including substring spoofing (`evil-localhost.com`). |
| 18 | **Stripe API Gateway Live Check** | `check-stripe-ecosystem.ts` | **PASS** | Live API handshake confirmed with `stripe.balance.retrieve()`. |

