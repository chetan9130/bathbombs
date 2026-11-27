# Regression Test Results

**Date:** 01 November 2026  
**Focus:** Verification of Core Workflows Following Bug Fixes & Refactoring

---

## 1. Regression Test Matrix

| Area | Workflow Tested | Expected Behavior | Actual Behavior | Result |
|:---|:---|:---|:---|:---:|
| **Catalog** | Browsing Cash Candles collection | Displays products with accurate prices and real cash badges ($2-$2,500) | Rendered cleanly without placeholder crashes | **PASS** |
| **Catalog** | Soap Product listings | Displays `"Real Cash inside up to $2,500"` (repaired typo) | All 92 products display formatted currency | **PASS** |
| **Product Detail** | Birthday Cake Jewelry Candle | Dropdown allows selecting US Ring Sizes 5 through 11 | Ring Size 11 selectable; updates cart manifest | **PASS** |
| **Product Detail** | Reveal Type Switch | Switching from Ring to Necklace resets ring size requirement | Add to Cart succeeds without ring size error | **PASS** |
| **Cart** | Cart additions with variant options | Line items maintain selected size and custom notes | Snapshot correctly reflects choices | **PASS** |
| **Checkout** | Orders >= $50 | Standard shipping calculates as $0.00 (FREE) | Correctly waived shipping fee | **PASS** |
| **Checkout** | Cash on Delivery (COD) | Creates confirmed order; clears cart; triggers email | Order created; emails logged/sent | **PASS** |
| **Checkout** | Stripe Card Payment | Redirects to Stripe Checkout session | Creates session and transactions record | **PASS** |
| **Admin** | Orders Registry View | Loads orders with customer, items, and payment badge | 100% field completeness, zero schema errors | **PASS** |
| **Admin** | Stripe Order Status Display | Shows read-only `Payment: Stripe (Prepaid)` status | Removed misleading edit dropdowns and COD button | **PASS** |
| **Admin** | COD Order Status Display | Retains editable controls for cash collection | Operations staff can mark Paid / Failed | **PASS** |
| **Admin** | Order Refund | Issues refund, deducts balance, restocks items | Stripe refund executed; DB state updated | **PASS** |
| **Legal** | Official Rules & Privacy Policy | Policy copy clean without developer drafting callouts | Removed internal developer warning boxes | **PASS** |
| **Navigation** | Footer Partner Links | Clicking partner links navigates to active routes | All 5 links functional; no dead `#affiliate` | **PASS** |

---

## 2. Stability & Performance Assessment
- No regressions introduced into product catalog queries.
- Zero breaking changes to existing Prisma schema or database tables.
- Frontend bundle size optimized with Vite rolldown chunking.

