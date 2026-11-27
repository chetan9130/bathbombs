# Phase 1: Payment, Refund, Inventory and Commission Integrity

**Priority:** P0 – Critical  
**Target Services:** `backend/src/services/payment.service.ts`, `backend/src/services/order.service.ts`, `backend/src/services/commission.service.ts`

---

## 1. Refund Processing (`processOrderRefund`)

### Architecture & Controls
- **Row-Level Locking:** Orders are locked in a PostgreSQL transaction via `SELECT "id" FROM "orders" WHERE "id" = ... FOR UPDATE` to prevent race conditions during concurrent refund requests.
- **Refund Cap Enforcement:** Validates that `input.amount > remainingRefundable` (calculated as `orderTotal - sum(existing completed refunds)`). Requests exceeding the balance are rejected with HTTP 400.
- **Payment Provider Integration:**
  - For Stripe orders, calls `refundStripePayment(paymentIntentId, amountCents, idempotencyKey)` using Stripe's live API.
  - Idempotency key format: `refund-${order.id}-${alreadyRefundedCents}-${refundAmountCents}`.
  - Stores `stripeRefundId` in `refund_records`.
- **Payment & Order State Transitions:**
  - Full refund (`totalRefunded >= orderTotal`): `paymentStatus -> REFUNDED`, `status -> CANCELLED`.
  - Partial refund: `paymentStatus -> PARTIALLY_REFUNDED`, order fulfillment status remains unchanged.
- **Restocking Controls:** If `input.restockInventory` is requested on a full refund, each line item's stock is atomically incremented in `prisma.products`, and an `inventory_logs` entry is written with audit metadata.
- **Commission Reversal:** Triggers `processOrderRefundCommission(order.id, eligibleRefund, isFullRefund, reason, tx)` to claw back distributed affiliate commissions proportionally.

---

## 2. Payment State Transitions (`markOrderPaid`)

### Idempotency & Safety Guarantees
- **Signature Verification:** Stripe webhooks are verified with HMAC SHA-256 via `stripe.webhooks.constructEvent(rawBody, signature, config.stripeWebhookSecret)`.
- **Currency & Amount Validation:** `session.amount_total` must strictly equal `toCents(order.totalAmount)` in USD; discrepancies abort processing to prevent tampering.
- **Atomic Transition Guard:** Uses `tx.orders.updateMany({ where: { id: orderId, paymentStatus: { in: ['PENDING', 'PROCESSING'] }, status: { not: 'CANCELLED' } } })`. If `count === 0`, execution aborts safely, preventing already-paid, refunded, or cancelled orders from being erroneously updated.
- **Dual-Layer Payment Confirmation:**
  - Layer 1: Stripe Webhook (`checkout.session.completed`).
  - Layer 2: Storefront Return Polling (`GET /api/payments/orders/:orderId/status?sessionId=...`), which directly retrieves the session from Stripe if the webhook is delayed.

---

## 3. Inventory Concurrency

### Over-Selling Prevention
- Stock deduction occurs within the payment completion transaction (`markOrderPaid`):
  ```ts
  const product = await tx.products.update({
    where: { id: item.productId },
    data: { stock: { decrement: item.quantity } },
  });
  ```
- Before checkout creation, `createCheckout` asserts `product.stock >= item.quantity`.
- Every stock movement records an `inventory_logs` audit row capturing previous quantity, delta, new quantity, and reason.

---

## 4. MLM Commission Reliability & Calculation

### Compensation Plan Specification
| Level | Role / Tier | Rate | Example ($100 Eligible Order) |
|:---:|:---|:---:|:---:|
| Direct | Selling Representative | 20% | $20.00 |
| Tier 1 | Sponsor (Upline Level 1) | 5% | $5.00 |
| Tier 2 | Upline Level 2 | 4% | $4.00 |
| Tier 3 | Upline Level 3 | 3% | $3.00 |
| Tier 4 | Upline Level 4 | 2% | $2.00 |
| Tier 5 | Upline Level 5 | 1% | $1.00 |
| **Total** | **Maximum Distribution** | **35%** | **$35.00** |

### Policy & Edge Case Protections
- **Self-Purchase Exclusion:** A representative cannot earn direct commission on orders placed using their own buyer account (`rep.userId !== userId`).
- **Loop / Cycle Prevention:** Downline traversals check visited rep IDs to eliminate infinite sponsor loops.
- **Inactive / Suspended Upline:** Commission lines for inactive representatives are marked `SKIPPED` without unauthorized tier compression.
- **30-Day Holding Period vs. 60-Day Returns:**
  - Commissions remain in `PENDING` status for 30 days before transitioning to `AVAILABLE` for monthly payout on the 15th.
  - If an order is returned within 60 days after commissions have been paid, the reversal creates a negative balance adjustment in `commission_ledger`.

