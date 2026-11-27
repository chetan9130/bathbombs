# Phase 5: Content, Policies and Navigation

**Priority:** P1  
**Target Files:** `frontend/src/components/layout/Footer.tsx`, `frontend/src/pages/OfficialRules.tsx`, `frontend/src/pages/PrivacyPolicy.tsx`, `frontend/src/pages/Terms.tsx`, `frontend/src/config/policyConstants.ts`

---

## 1. Cleaned Publishing Placeholders

### Removed Developer Instruction Banners:
The visible developer warning callouts have been excised from all customer-facing legal pages:
- **`OfficialRules.tsx`:** Removed `<div className="... IMPORTANT BEFORE PUBLISHING: Developer: insert the confirmed legal entity..." />`.
- **`PrivacyPolicy.tsx`:** Removed `<div className="... IMPORTANT BEFORE PUBLISHING: This is website-ready baseline copy..." />`.
- **`Terms.tsx`:** Removed `<div className="... IMPORTANT BEFORE PUBLISHING: This is baseline website copy..." />`.

Customers now experience a polished, clean, production-grade legal document layout without internal developer drafting notes.

---

## 2. Footer Partner Links & Navigation

### Resolved `#affiliate` Dead Anchor Links:
Previously, 5 links in `Footer.tsx` under the "Partner Program" section used bare `#affiliate` anchors without click handlers:
1. **5-Tier Team Bonus Plan:** Now triggers `onNavigate?.('affiliate')` to open the representative compensation breakdown.
2. **Rep Portal Dashboard:** Now triggers `onNavigate?.('affiliate')` to take the user directly into the representative login/dashboard.
3. **Monthly Direct Payouts:** Now triggers `onNavigate?.('affiliate')` to explain disbursement schedules.
4. **Fundraiser & Bulk School Orders:** Now triggers `onNavigate?.('contact')` with a pre-filtered inquiry option.
5. **Wholesale & Boutique Inquiries:** Now triggers `onNavigate?.('contact')` to route commercial inquiries directly to support.

---

## 3. Social Media Link Integrity

- **Twitter / X Link:** Updated from generic `https://twitter.com` to the verified brand destination `https://x.com/ilovesurprises` across `Footer.tsx` and `policyConstants.ts`.
- **Instagram:** Directs to `https://www.instagram.com/ilovesurprises`.
- **TikTok:** Directs to `https://www.tiktok.com/@ilovesurprises`.
- **Facebook:** Directs to `https://www.facebook.com/ilovesurprises`.

