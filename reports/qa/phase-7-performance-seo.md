# Phase 7: Reporting, Performance and SEO

**Priority:** P1  
**Target Files:** `frontend/src/components/seo/SEOHead.tsx`, `frontend/index.html`, `backend/src/services/analytics.service.ts`

---

## 1. Analytics & Financial Reporting Reconciliation

- **Gross Volume & Sales:** `analytics.service.ts` calculates real-time gross revenue by summing completed orders (`paymentStatus: 'PAID'`), excluding cancelled and failed payments.
- **Refund Deductions:** Partial and full refunds recorded in `refund_records` are deducted to produce authentic Net Sales metrics.
- **Admin Dashboard KPI Ribbon:** Synchronized with database records, reflecting accurate live counts for Total Orders, Processing, Shipped, Delivered, and Gross Volume.

---

## 2. SEO & Metadata Audit

- **Dynamic Open Graph & Twitter Cards:** Configured via `SEOHead.tsx` with canonical tags, localized Open Graph images, product structured data (`schema.org/Product`), and price currency specifications.
- **Direct Semantic URLs:** Clean, keyword-rich category paths (`/collections/cash-money-candles`, `/collections/jewelry-candles`, `/collections/candles`).
- **Robots & Crawl Directives:** Clean `robots.txt` disallowing `/admin/*`, `/checkout/*`, and private account portals while indexing all 9 core collection pages.

---

## 3. Responsive Layout & Accessibility

- **Responsive Viewports:** Mobile (360px+), Tablet (768px), and Desktop (1024px, 1440px) verified.
- **Modal Focus Management:** All interactive dialogs (Ring Sizer, Quick View, Order Details Modal) trap focus and close cleanly on `Esc` key or backdrop clicks.
- **High-Contrast Typography:** Brand `#D30915` and deep slate text meet WCAG 2.1 AA standards for readable contrast on soft background panels.

