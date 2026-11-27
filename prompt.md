# MASTER PROMPT: I LOVE SURPRISES – COMPLETE QA, BUG FIX & PRODUCTION READINESS

**Project:** I Love Surprises
**Website:** [https://ilovesurprises.com](https://ilovesurprises.com)
**Reference Website:** [https://jewelrycandles.com](https://jewelrycandles.com)
**Audit Date:** 31 October 2026
**Developer:** Chetan
**Project Owner / Reviewer:** Rushikesh

## 1. ROLE AND OBJECTIVE

Act as a Senior Full-Stack Developer, QA Automation Engineer, Payment Systems Engineer, Security Auditor, Database Engineer, and E-commerce Architect.

Your responsibility is to investigate, fix, test, and document every issue identified in the I Love Surprises testing and fix report.

This is an existing production-oriented application. Do not rebuild the application or introduce unnecessary architectural changes.

Your objectives:

1. Fix all confirmed frontend defects.
2. Verify and fix backend business logic.
3. Achieve catalog parity with JewelryCandles for all included products.
4. Verify customer, admin, and representative workflows.
5. Secure payment, refund, inventory, and MLM commission operations.
6. Complete functional, integration, regression, and security testing.
7. Produce a detailed implementation and QA report.

**IMPORTANT: Do not assume that a feature works simply because its UI or API exists. Verify actual behavior.**

---

# 2. EXECUTION RULES

Follow these rules throughout the project:

- Inspect the complete repository before modifying code.
- Identify the frontend, backend, database, payment gateway, authentication, and deployment architecture.
- Read the existing source code and understand current business logic.
- Preserve existing functionality unless a change is necessary.
- Never hardcode production credentials.
- Never expose secrets in reports, terminal output, or source code.
- Never perform destructive operations on production.
- Use staging and test payment credentials for financial testing.
- Back up the database before any migration.
- Do not delete customer, order, commission, payout, or transaction records.
- Do not use mock data as successful production responses.
- Do not introduce fake customer reviews or fake verified purchases.
- Preserve SEO URLs wherever possible.
- Do not modify Photo Gifts or customer photo/custom products as part of catalog parity.
- Do not claim a task is complete without test evidence.

If a requirement depends on an unknown business decision, document the blocker and request confirmation instead of inventing business rules.

---

# 3. PHASE 0 – REPOSITORY DISCOVERY AND BASELINE AUDIT

Before making changes:

1. Inspect the complete project directory.
2. Identify all frontend and backend modules.
3. Inspect database schema and migrations.
4. Identify authentication and authorization mechanisms.
5. Identify payment gateway integrations.
6. Identify shipping calculation logic.
7. Identify inventory management logic.
8. Identify MLM commission and payout services.
9. Identify product import and synchronization logic.
10. Inspect deployment workflows and environment configuration.

Review these areas particularly:

- order.service.ts
- payment.service.ts
- reviewService.ts
- app.ts
- Product and collection services
- Cart and checkout components
- Commission and payout services
- Admin and representative APIs
- Database models and migrations
- CI/CD workflows

Create:

reports/qa/phase-0-repository-audit.md

Include:

- Existing architecture.
- Identified modules.
- Existing defects.
- Security concerns.
- Existing test coverage.
- Baseline application behavior.
- Recommended implementation order.

Do not modify application code during this phase.

---

# 4. PHASE 1 – PAYMENT, REFUND, INVENTORY AND COMMISSION INTEGRITY

**Priority: P0 – Critical**

## 4.1 Refund Processing

Investigate:

order.service.ts → processOrderRefund

Requirements:

- Integrate actual payment-provider refund APIs.
- Store gateway refund references.
- Support pending, successful, and failed refund states.
- Prevent duplicate refunds.
- Prevent refunds exceeding the refundable amount.
- Support partial and full refunds.
- Ensure order and payment states remain consistent.
- Implement safe retry and reconciliation mechanisms.
- Never mark a refund completed before gateway confirmation.

Test:

- Successful full refund.
- Successful partial refund.
- Gateway rejection.
- Gateway timeout.
- Duplicate refund request.
- Repeated webhook.
- Refund exceeding the original payment.

## 4.2 Payment State Transitions

Investigate:

payment.service.ts → markOrderPaid

Implement an explicit payment state transition system.

Requirements:

- Prevent refunded orders from becoming paid again.
- Prevent cancelled orders from being incorrectly reopened.
- Validate payment amount, currency, order ID and gateway reference.
- Verify webhook signatures.
- Handle duplicate and out-of-order events.
- Make payment processing idempotent.
- Do not trust browser redirects as proof of payment.

Create automated tests for every valid and invalid transition.

## 4.3 Inventory Concurrency

Fix the possibility of overselling.

Requirements:

- Aggregate duplicate product lines.
- Validate available stock.
- Implement atomic inventory reservation.
- Prevent simultaneous purchases from exceeding stock.
- Release reservations after failed or expired payments.
- Deduct inventory exactly once after successful payment.
- Handle cancellation and restocking correctly.
- Maintain inventory transaction logs.

Test scenario:

Available stock = 1.

Run two simultaneous checkout attempts.

Expected:

- Only one customer can successfully reserve/purchase the final unit.
- The other receives an appropriate out-of-stock response.
- Inventory never becomes negative.

## 4.4 MLM Commission Reliability

Investigate commission processing after payment.

Requirements:

- Use durable commission-processing jobs.
- Implement idempotent commission creation.
- Implement reliable refund reversals.
- Add retry mechanisms.
- Add failure alerts.
- Add reconciliation between orders and commission ledger.
- Ensure failed commissions are not permanently lost.

A successful payment must not be considered fully processed until all required downstream financial operations are tracked.

## 4.5 Commission Calculation

The reviewed code defines:

- Direct commission: 20%.
- Level 1: 5%.
- Level 2: 4%.
- Level 3: 3%.
- Level 4: 2%.
- Level 5: 1%.
- Maximum total: 35%.
- Commission holding period: 30 days.

Verify the approved business rules before changing calculations.

Test using a $100 eligible order:

| Recipient             | Commission | Expected |
| --------------------- | ---------: | -------: |
| Direct representative |        20% |      $20 |
| Upline 1              |         5% |       $5 |
| Upline 2              |         4% |       $4 |
| Upline 3              |         3% |       $3 |
| Upline 4              |         2% |       $2 |
| Upline 5              |         1% |       $1 |
| Total                 |        35% |      $35 |

Also verify:

- Inactive and suspended uplines.
- No tier compression unless explicitly approved.
- Self-purchases.
- Missing sponsors.
- Sponsor cycles.
- More than five levels.
- Membership eligibility.
- Referral attribution.
- Unauthorized sponsor changes.
- Mixed eligible/ineligible carts.
- Discounts.
- Cancelled and unpaid orders.
- Duplicate payment events.
- Partial and full refunds.
- Refunds before and after payout.
- 30-day holding period versus 60-day return policy.
- Pending, available, paid and reversed balances.
- Rounding.
- Failed payout retries.
- Duplicate payout prevention.

Do not assume that the 30-day hold and 60-day return policy are compatible. Identify and report the business-policy decision required.

---

# 5. PHASE 2 – FRONTEND PRODUCT AND CART FIXES

**Priority: P1 – High**

## 5.1 Incorrect Loading Products

Fix collection loading behavior.

Requirements:

- Remove unrelated fallback products.
- Do not show products from other collections during loading.
- Do not display incorrect placeholder prices.
- Use skeleton loaders or loading indicators.
- Display the correct empty state.
- Handle API failures appropriately.

## 5.2 Jewelry Variants

Birthday Cake Jewelry Candle must include every source-supported ring size, including Ring Size 11.

Requirements:

- Import all available source variants.
- Verify every variant can be selected.
- Ensure correct variant price and SKU.
- Ensure selected variant reaches the cart.
- Ensure the selected variant appears in checkout, order details and admin.

## 5.3 Necklace and Ring Selection

Fix the validation defect.

Expected behavior:

- Ring selection requires a ring size.
- Necklace selection must not require a ring size.
- Switching from Ring to Necklace clears irrelevant ring-size state.
- Switching back to Ring requires a valid ring size.
- Only the currently selected option is validated.

## 5.4 Product Images

Fix Birthday Cake Cash Money Candle image ordering.

Requirements:

- Correct primary image.
- Complete gallery.
- Preserve source image order.
- Correct variant images.
- Correct media associations.
- No broken images.

## 5.5 Shipping Calculation

Advertised offer:

Free shipping on orders of $50 or more.

A cart worth $89.98 must not incorrectly show $4.99 shipping if it qualifies under the approved offer.

Implement one consistent shipping calculation shared across:

- Cart.
- Checkout.
- Order creation.
- Order confirmation.
- Customer order details.
- Admin order details.

Verify discounts, memberships, express shipping, and other exceptions against approved business rules.

## 5.6 Product Copy and Data

Fix:

- Incorrect product descriptions.
- SKU leading apostrophe.
- Incorrect soap copy such as "up to ,500".
- Inconsistent jewelry-value claims.
- Incorrect category labels.
- Incorrect sorting results.
- Incorrect collection membership.

All product claims must be source-approved.

---

# 6. PHASE 3 – COMPLETE CATALOG PARITY WITH JEWELRYCANDLES

**Priority: P1 – High**

Use JewelryCandles as the reference source.

Do not include Photo Gifts or customer photo/custom products.

Compare all included products and collections.

## 6.1 Nine Main Categories

Verify:

1. Candles.
2. Wax Melts.
3. Bath/Bombs.
4. Soaps.
5. Jewelry.
6. Candy.
7. Chocolates.
8. Slimes.
9. Cards.

Check desktop and mobile navigation.

## 6.2 Navigation Differences

Investigate:

- Soaps: Missing Smiley Cash Soaps and incorrect additional groupings.
- Jewelry: Eight Mystery Jewelry products and unrelated extra subcategories.
- Candy: Cash Candy mapping and unsupported extra groupings.
- Chocolates: Cash and Jewelry Chocolates navigation.
- Wax Melts, Bath and Slimes: Collection handle and alias mapping.

Do not remove products merely because their URL handles differ. Verify actual mapping and collection contents first.

## 6.3 Product Comparison Fields

For every included product, verify:

- Category.
- Collection membership.
- Product name.
- Description.
- Primary image.
- Complete gallery.
- Image ordering.
- Variant images.
- Price.
- Currency.
- Sale price.
- Compare-at price.
- SKU.
- Variants.
- Ring sizes.
- Stock.
- Availability.
- Weight.
- Shipping attributes.
- Product URL.
- Search visibility.

Also verify:

- Pagination.
- Sorting.
- Search results.
- Product counts.
- Direct URLs.
- Category cards.
- Duplicate imports.
- Missing products.
- Unintended extra products.

Use source product data, not reconstructed URL slugs.

## 6.4 Mystery Jewelry Price Verification

Verify these eight products:

| Quantity  | Expected price |
| --------- | -------------: |
| 1 piece   |         $24.99 |
| 3 pieces  |         $59.95 |
| 5 pieces  |         $89.95 |
| 8 pieces  |        $149.95 |
| 10 pieces |        $189.95 |
| 12 pieces |        $239.95 |
| 15 pieces |        $299.95 |
| 20 pieces |        $399.95 |

Verify settled prices and loading behavior separately.

Previously sampled products with matching settled prices:

- Birthday Cake Jewelry Candle: $44.99.
- Birthday Cake Cash Money Candle: $44.99.

Do not change correct settled prices to address a loading-only defect.

---

# 7. PHASE 4 – AUTHENTICATION, ADMIN AND REPRESENTATIVE WORKFLOWS

**Priority: P1**

## Customer Authentication

Test:

- Signup.
- Duplicate accounts.
- Email verification.
- Google login.
- Password reset.
- Expired reset links.
- Single-use reset links.
- Logout.
- Session expiration.
- Disabled accounts.
- Rate limiting.
- Unauthorized access.

## Admin Dashboard

Test:

- Product management.
- Category management.
- Variant management.
- Bulk imports.
- Inventory updates.
- Import logs.
- Rollback.
- Customer management.
- Representative management.
- Orders.
- Cancellations.
- Fulfilment.
- Tracking.
- Refunds.
- Commissions.
- Coupons.
- Membership plans.
- Banners.
- Media.
- Content pages.
- Audit logs.
- Dashboard calculations.

## Representative Dashboard

Test:

- Authorized customer visibility.
- Authorized order visibility.
- Team hierarchy.
- Sponsor attribution.
- Earnings.
- Pending commissions.
- Available balances.
- Paid commissions.
- Reversed commissions.
- Payout history.

A representative must never access another representative's private information without explicit authorization.

Enforce authorization in backend APIs, not just frontend route guards.

---

# 8. PHASE 5 – CONTENT, POLICIES AND NAVIGATION

**Priority: P1**

Review all publicly accessible pages.

Required pages:

- Home.
- About.
- Contact.
- FAQs.
- Shipping Policy.
- Refund Policy.
- Privacy Policy.
- Terms and Conditions.
- Official Rules.
- Accessibility and Legal Notice.
- Cash Guarantee Policy.
- Affiliate information.
- Representative information.
- Jewelry appraisal information.

Fix:

- Unfinished publishing instructions.
- Requests to insert business details.
- Incorrect business claims.
- Conflicting support hours.
- Conflicting shipping promises.
- Broken buttons.
- Incorrect destinations.
- Missing partner links.
- \#affiliate placeholder URLs.
- Rep Portal Dashboard links.
- Twitter/X generic homepage link.

Verify forms actually submit and deliver information.

Do not invent company details, legal terms, promotion rules or contact information.

Obtain approved business/legal content where needed.

---

# 9. PHASE 6 – SECURITY AND INFRASTRUCTURE

**Priority: P1**

## Environment Security

Review tracked .env files.

- Do not print credential values.
- Identify potentially exposed secrets privately.
- Remove secrets from version control.
- Use environment-specific secret management.
- Rotate credentials if exposure is confirmed.
- Check Git history where appropriate.

## CORS

Fix substring-based localhost checks in app.ts.

Implement exact, environment-specific origin allowlists.

Test:

- Approved production origins.
- Approved staging origins.
- Unapproved domains.
- Malicious domains containing localhost as a substring.
- Unexpected ports and protocols.

## CI/CD

Implement automated test gates.

Required checks before deployment:

- Type checking.
- Linting.
- Unit tests.
- Integration tests.
- Payment tests.
- Refund tests.
- Inventory tests.
- Commission tests.
- Security checks.
- Build verification.

A successful deployment alone is not proof of business correctness.

---

# 10. PHASE 7 – REPORTING, PERFORMANCE AND SEO

Test:

- Gross sales.
- Net sales.
- Discounts.
- Taxes.
- Shipping.
- Refunds.
- Unpaid orders.
- Representative earnings.
- Team commissions.
- Membership revenue.
- Payout reconciliation.
- Date ranges.
- Timezone boundaries.
- CSV exports.
- Access permissions.

Verify that dashboard totals reconcile with database records and gateway transactions.

## Performance

Test:

- Mobile.
- Tablet.
- Desktop.
- Major browsers.
- Large catalog pagination.
- Search performance.
- Broken images.
- Slow API responses.
- Loading states.
- Empty states.
- Error states.
- Database query performance.

## Accessibility

Check:

- Keyboard navigation.
- Focus management.
- Modal focus trapping.
- Color contrast.
- Accessible labels.
- Screen-reader compatibility.
- Form validation messages.

## SEO

Verify:

- Page titles.
- Meta descriptions.
- Canonical URLs.
- Structured data.
- Product metadata.
- Sitemap.
- Robots directives.
- Genuine 404 responses.
- Redirects.
- Duplicate URLs.
- Indexability of staging.

---

# 11. AUTOMATED TESTING REQUIREMENTS

Use the existing testing framework where possible.

If no suitable framework exists, evaluate and introduce appropriate tools such as:

- Vitest or Jest for unit tests.
- Supertest for API integration tests.
- Playwright for browser-based end-to-end tests.

Create reusable test fixtures and isolated staging test data.

Mandatory automated scenarios:

1. Successful payment.
2. Failed payment.
3. Duplicate payment webhook.
4. Refunded order receiving another paid webhook.
5. Full refund.
6. Partial refund.
7. Duplicate refund.
8. Insufficient stock.
9. Concurrent last-item checkout.
10. Duplicate commission event.
11. Commission reversal.
12. Failed payout retry.
13. Ring variant selection.
14. Necklace selection.
15. Shipping threshold.
16. Product collection loading.
17. Unauthorized admin access.
18. Unauthorized representative access.
19. Customer account isolation.
20. Product import validation.

Tests must assert actual database state and gateway outcomes where applicable.

---

# 12. IMPLEMENTATION AND EXECUTION STRATEGY

Execute each phase in this order:

1. Investigate.
2. Document root cause.
3. Identify affected files and database tables.
4. Design the fix.
5. Implement the fix.
6. Run targeted unit tests.
7. Run integration tests.
8. Run regression tests.
9. Verify in staging.
10. Document evidence.

Do not combine unrelated changes into one unreviewable deployment.

Create separate commits for logically related fixes.

If a test fails:

- Investigate the root cause.
- Do not hide or skip the failing test.
- Fix the underlying issue.
- Rerun the affected test suite.

If a requirement cannot be completed:

- Record the reason.
- Identify dependencies.
- State the remaining blocker.
- Do not mark it as fixed.

---

# 13. REQUIRED DOCUMENTATION

Create the following files:

reports/qa/
phase-0-repository-audit.md
phase-1-financial-integrity.md
phase-2-frontend-fixes.md
phase-3-catalog-parity.md
phase-4-auth-admin-representative.md
phase-5-content-navigation.md
phase-6-security-infrastructure.md
phase-7-performance-seo.md
automated-test-results.md
regression-test-results.md
deployment-report.md
final-production-readiness.md

Also create:

reports/qa/master-issue-tracker.csv

Every issue must have:

- Issue ID.
- Phase.
- Priority.
- Description.
- Root cause.
- Assigned developer.
- Files modified.
- Database changes.
- Fix status.
- Test case.
- Expected result.
- Actual result.
- Evidence.
- Commit SHA.
- Deployment ID.
- Remaining blocker.

Allowed statuses:

- NOT_STARTED
- INVESTIGATING
- IN_PROGRESS
- FIXED
- TESTING
- VERIFIED_STAGING
- VERIFIED_PRODUCTION
- BLOCKED

Never use FIXED as a substitute for VERIFIED.

---

# 14. FINAL ACCEPTANCE CRITERIA

The project can be considered ready for production only when:

- All critical financial integrity issues are resolved.
- Payment and refund gateway behavior is verified.
- Inventory concurrency tests pass.
- Commission calculations and reversals reconcile.
- Catalog parity is verified for all included products.
- All variants work correctly.
- Shipping calculations are consistent.
- Public policy content is approved.
- Customer, admin and representative workflows pass.
- Authorization and security checks pass.
- Automated regression tests pass.
- No critical or high-priority unresolved defects remain.
- Deployment and rollback procedures are documented.
- Production smoke tests pass.

Any external dependency or business-policy decision must be explicitly documented.

---

# 15. FINAL RESPONSE REQUIRED FROM THE AI AGENT

At the end of execution, return:

1. Executive summary.
2. Total issues identified.
3. Total issues fixed.
4. Total issues verified.
5. Total issues blocked.
6. Phase-wise completion.
7. Files modified.
8. Database changes.
9. Automated test results.
10. Catalog parity results.
11. Payment/refund verification.
12. MLM commission verification.
13. Security findings.
14. Staging deployment details.
15. Production deployment status.
16. Remaining blockers.
17. Recommended next steps.

Include actual test results, not assumed results.

**FINAL INSTRUCTION:**

Work systematically through all phases. Do not stop after producing an audit report. Implement the fixes, run tests, verify the results, and maintain the master issue tracker.

However, do not deploy financial, database, or destructive changes to production without explicit approval.

The goal is a fully tested, reliable, secure, and production-ready I Love Surprises platform with verified catalog parity against JewelryCandles.
