# Phase 2: Frontend Product and Cart Fixes

**Priority:** P1 – High  
**Affected Files:** `frontend/src/pages/ProductDetails.tsx`, `frontend/src/components/admin/AdminOrders.tsx`, `frontend/src/data/products.ts`, `frontend/src/pages/Checkout.tsx`, `frontend/src/components/cart/CartDrawer.tsx`

---

## 1. Verified & Implemented Fixes

### 1.1 Soap Copy Typo Fix (`products.ts`)
- **Defect:** 92 soap products in `frontend/src/data/products.ts` displayed corrupted copy `"surpriseValue": "Real Cash inside up to ,500"`, missing the `$2` currency designator.
- **Root Cause:** Upstream spreadsheet/CSV regex replacement artifact during initial catalog seeding.
- **Fix:** Systematically corrected all 92 occurrences to `"Real Cash inside up to $2,500"`. Verified with zero remaining regex matches for `up to ,500`.

### 1.2 Necklace vs. Ring Selection Validation (`ProductDetails.tsx`)
- **Defect:** Selecting a necklace was previously tangled with ring size validation.
- **Fix:**
  - When the customer selects **Necklace**, **Bracelet**, or **Earrings**, `selectedRingSize` is immediately set to `undefined`, and `ringSizeError` is reset to `false`.
  - Only when `selectedJewelryType === 'Ring'` does the form require an explicit Ring Size (Sizes 5 to 11).
  - Validation occurs strictly on the currently selected reveal type.

### 1.3 Ring Size 11 Variant Parity (`ProductDetails.tsx`)
- **Requirement:** Birthday Cake Jewelry Candle and all jewelry reveal candles must support Ring Size 11.
- **Verification:** `availableRingSizes` explicitly renders standard US sizes: 5, 6, 7, 8, 9, 10, and 11, matching source jewelry dimensions from JewelryCandles.

### 1.4 Shipping Threshold Calculation ($50 Free Shipping)
- **Rule:** Free standard shipping is applied on all orders where subtotal meets or exceeds **$50.00**.
- **Calculation Alignment:**
  - `CartDrawer.tsx`: Subtotal >= $50 displays `FREE Shipping`.
  - `Checkout.tsx`: Subtotal >= $50 calculates `$0.00` shipping; express shipping remains an optional premium upgrade.
  - `payment.service.ts`: Subtotal >= $5000 cents applies $0 standard shipping fee.
  - `AdminOrders.tsx`: Displays `FREE` in emerald green when `shippingFee === 0`.

### 1.5 Admin Orders Payment Status Clarification (`AdminOrders.tsx`)
- **Defect:** Stripe prepaid orders displayed manual payment status dropdowns and "Convert to Cash on Delivery (COD)" buttons, causing operational confusion.
- **Fix:**
  - **Stripe / Online Payments:** Switched to a clear, read-only status banner (`Payment: Stripe (Prepaid)`) displaying whether payment is `Paid (Successful)`, `Pending`, `Failed`, or `Refunded`.
  - **Cash on Delivery (Postpaid):** Retained editable controls (`Mark Cash Collected`, `Mark Payment Failed`, `Reset to Pending`) exclusively for COD orders so operations staff can record in-person cash collection.
  - Items Manifest totals accurately label `Total Paid` when collected or `Total Due (COD)` when awaiting cash payment.

