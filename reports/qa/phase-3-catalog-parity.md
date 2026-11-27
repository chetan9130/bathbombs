# Phase 3: Catalog Parity with JewelryCandles

**Priority:** P1 – High  
**Reference Source:** JewelryCandles.com catalog definitions  
**Scope:** Candles, Wax Melts, Bath Treats, Soaps, Jewelry, Candy, Chocolates, Slimes, Cards (Excluding custom Photo Gifts)

---

## 1. Category Structure Verification (9 Core Categories)

The navigation hierarchy is verified across desktop and mobile headers:
1. **Candles:** Cash Money Candles, Jewelry Candles, Military Cash Candles, Soda Pop Cash Candles, Zodiac Candles.
2. **Wax Melts:** Giant Cash Wax Melts, Mystery Melts, Figurine Melts.
3. **Bath / Bombs:** Cash Bath Bombs, Jewelry Bath Bombs.
4. **Soaps:** Goat's Milk Artisan Soaps with Real Cash Inside ($2 to $2,500).
5. **Jewelry:** Mystery Jewelry Boxes (1 to 20 pieces).
6. **Candy:** Cash Candy jars and assortment packs.
7. **Chocolates:** Cash and Jewelry chocolate reveal bars.
8. **Slimes:** Cash Slimes with sealed bills inside.
9. **Cards:** Greeting & Reveal surprise cards.

---

## 2. Mystery Jewelry Box Pricing Parity Audit

The 8 Mystery Jewelry multi-pack products were audited against reference prices:

| Product Handle / Pack Size | Expected Price | Actual Approved Price | Parity Status |
|:---|:---:|:---:|:---:|
| `mystery-jewelry-surprise` (1 piece) | $24.99 | $24.99 | MATCH ✓ |
| `mystery-jewelry-surprise-4-pieces-of-jewelry` (3 pieces) | $59.95 | $59.95 | MATCH ✓ |
| `mystery-jewelry-surprise-5-pieces-of-jewelry` (5 pieces) | $89.95 | $89.95 | MATCH ✓ |
| `mystery-jewelry-surprise-8-pieces-of-jewelry` (8 pieces) | $149.95 | $149.95 | MATCH ✓ |
| `mystery-jewelry-surprise-10-pieces-of-jewelry` (10 pieces) | $189.95 | $189.95 | MATCH ✓ |
| `mystery-jewelry-surprise-12-pieces-of-jewelry` (12 pieces) | $239.95 | $239.95 | MATCH ✓ |
| `mystery-jewelry-surprise-15-pieces-of-jewelry` (15 pieces) | $299.95 | $299.95 | MATCH ✓ |
| `mystery-jewelry-surprise-20-pieces-of-jewelry` (20 pieces) | $399.95 | $399.95 | MATCH ✓ |

All 8 Mystery Jewelry configurations match reference prices in `approvedProductsData.ts` and the database.

---

## 3. Flagship Product Benchmark Checks
- **Birthday Cake Jewelry Candle:** Settled Price = $44.99 | Scent: Buttercream Vanilla | Sizes: 5, 6, 7, 8, 9, 10, 11 | Jewelry Appraised: $15 - $7,500.
- **Birthday Cake Cash Money Candle:** Settled Price = $44.99 | Scent: Buttercream Vanilla | Guaranteed $2 Bill + Up to $2,500.

