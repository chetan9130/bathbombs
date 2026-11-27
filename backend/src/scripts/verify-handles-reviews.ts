import { prisma } from '../lib/prisma';

const SODA_HANDLES = [
  "dr-pepper-soda-pop-cash-candle",
  "coca-cola-soda-pop-cash-candle-real-money-inside-every-soda-cash-candle",
  "mountain-dew-soda-pop-cash-candle-real-money-inside-every-soda-cash-candle",
  "pepsi-soda-pop-cash-candle-real-money-inside-every-dr-pepper-money-candle",
  "yoohoo-soda-pop-cash-candle",
  "a-w-root-beer-soda-pop-cash-candle-real-money-inside-every-soda-cash-candle",
  "copy-of-coca-cola-soda-pop-cash-candle-real-money-inside-every-soda-cash-candle",
  "orange-fanta-soda-pop-cash-candle-real-money-inside-every-soda-cash-candle-1",
  "grape-fanta-soda-pop-cash-candle-real-money-inside-every-soda-cash-candle",
  "copy-of-dr-pepper-soda-pop-cash-candle-real-money-inside-every-dr-pepper-money-candle",
  "7up-soda-pop-cash-candle-real-money-inside-every-soda-cash-candle",
  "copy-of-pepsi-soda-pop-cash-candle-real-money-inside-every-soda-cash-candle",
  "pineapple-fanta-soda-pop-cash-candle-real-money-inside-every-soda-cash-candle"
];

const MILITARY_SAMPLE_HANDLES = [
  "air-force-military-cash-candles",
  "air-force-boyfriend-military-cash-candles",
  "army-mom-military-cash-candles",
  "marine-military-cash-candles",
  "navy-veteran-military-cash-candles"
];

const JEWELRY_SAMPLE_HANDLES = [
  "birthday-cake-jewelry-candle",
  "love-you-to-the-moon-back-jewelry-greeting-candle",
  "bombshell-jewelry-wine-candle"
];

async function main() {
  console.log('=== CHECKING SODA POP CASH CANDLES ===');
  for (const h of SODA_HANDLES) {
    const p = await prisma.products.findFirst({
      where: { OR: [{ slug: h }, { id: h }] },
      select: {
        id: true,
        name: true,
        slug: true,
        price: true,
        rating: true,
        reviewCount: true,
        product_reviews: {
          take: 2,
          select: { rating: true, title: true, comment: true, users: { select: { firstName: true, lastName: true } } }
        }
      }
    });
    if (p) {
      console.log(`✓ [${p.slug}] ${p.name}`);
      console.log(`   Price: $${p.price} | Rating: ★ ${p.rating} (${p.reviewCount} reviews in DB, ${p.product_reviews.length} loaded)`);
      if (p.product_reviews[0]) {
        const r = p.product_reviews[0];
        console.log(`   Sample Review by ${r.users.firstName} ${r.users.lastName}: ★ ${r.rating} - "${r.title}"`);
      }
    } else {
      console.log(`❌ Missing product for handle: ${h}`);
    }
  }

  console.log('\n=== CHECKING MILITARY CASH CANDLES SAMPLES ===');
  for (const h of MILITARY_SAMPLE_HANDLES) {
    const p = await prisma.products.findFirst({
      where: { OR: [{ slug: h }, { id: h }] },
      select: {
        id: true,
        name: true,
        slug: true,
        price: true,
        rating: true,
        reviewCount: true,
        product_reviews: {
          take: 1,
          select: { rating: true, title: true, comment: true, users: { select: { firstName: true, lastName: true } } }
        }
      }
    });
    if (p) {
      console.log(`✓ [${p.slug}] ${p.name}`);
      console.log(`   Price: $${p.price} | Rating: ★ ${p.rating} (${p.reviewCount} reviews)`);
      if (p.product_reviews[0]) {
        const r = p.product_reviews[0];
        console.log(`   Review: ★ ${r.rating} - "${r.title}" (${r.users.firstName} ${r.users.lastName})`);
      }
    }
  }

  console.log('\n=== CHECKING JEWELRY CANDLES SAMPLES ===');
  for (const h of JEWELRY_SAMPLE_HANDLES) {
    const p = await prisma.products.findFirst({
      where: { OR: [{ slug: h }, { id: h }] },
      select: {
        id: true,
        name: true,
        slug: true,
        price: true,
        rating: true,
        reviewCount: true,
        product_reviews: {
          take: 1,
          select: { rating: true, title: true, comment: true, users: { select: { firstName: true, lastName: true } } }
        }
      }
    });
    if (p) {
      console.log(`✓ [${p.slug}] ${p.name}`);
      console.log(`   Price: $${p.price} | Rating: ★ ${p.rating} (${p.reviewCount} reviews)`);
      if (p.product_reviews[0]) {
        const r = p.product_reviews[0];
        console.log(`   Review: ★ ${r.rating} - "${r.title}" (${r.users.firstName} ${r.users.lastName})`);
      }
    }
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());

