import { prisma } from '../lib/prisma';
import { randomUUID } from 'crypto';
import { SYNTHETIC_REVIEWERS } from './seed-product-reviews';

function hashStr(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

function getRandomDate(seed: number): Date {
  const now = Date.now();
  const daysAgo = 10 + (seed % 345);
  return new Date(now - daysAgo * 24 * 60 * 60 * 1000);
}

// ─── 1. SPECIALIZED TEMPLATES ────────────────────────────────────────────────

const MILITARY_CASH_TEMPLATES = {
  titles: [
    'Sent this in a care package to my soldier - loved it!',
    'Proud military family - smells wonderful & found cash!',
    'The perfect gift for a military family with real money reveal',
    'Clean burning soy wax, proud military theme and crisp cash',
    'Sent to my boyfriend on base and he was so surprised!',
    'Meaningful military gift with an authentic cash prize',
    'Beautiful military tribute candle that smells incredible',
    'Honoring our service members with great fragrance and cash reveal',
    'High quality soy candle and loved the real cash surprise',
    'Burns so cleanly and the military design is spot on',
  ],
  comments: [
    'I sent this {name} in a care package overseas to my loved one and they were so touched! The fragrance reminds them of home, the clean-burning soy wax lasts for hours, and finding the protective foil packet with real cash inside brought such a huge smile to their face.',
    'As a proud military parent, this {name} means the world to me. The label and theme are crafted with such respect, and the aroma filled our entire house within 30 minutes. Unwrapping the sealed cash foil after burning was an exciting bonus!',
    'Ordered this for our military homecoming celebration. It burns evenly without soot, the scent throw is rich and comforting, and revealing crisp cash hidden inside made it the talk of the evening.',
    'High quality military candle with an authentic cash prize! Clean cotton wicks, premium soy wax blend, and opening the protective foil pouch was so fun. Thank you for honoring our military community!',
    'Bought this {name} for my service member spouse. It smells unbelievable, burns down cleanly, and finding the guaranteed cash bill safely sealed in foil made it an unforgettable gift.',
    'Such a thoughtful gift idea for anyone in or connected to the military. The candle burns for days with an amazing throw, and discovering the cash prize inside made our day.',
    'Sturdy heavy glass jar, meaningful military emblem and label, and finding real currency hidden inside was the coolest surprise. Will definitely be ordering more for fellow military families!',
  ],
};

const SODA_POP_CASH_TEMPLATES = {
  titles: [
    'Smells EXACTLY like a freshly opened can of soda!',
    'The most creative novelty candle I have ever seen - and found cash!',
    'Authentic soda pop aroma, clean soy burn & found money inside!',
    'Such a nostalgic fun candle and found a real cash prize!',
    'Fooled my friends on the counter - smells delicious and has cash!',
    'Best soda novelty candle ever - real cash bill inside!',
    'Sweet fizzy fragrance and found crisp cash tucked inside!',
    'Unbelievably accurate scent and exciting cash reveal',
  ],
  comments: [
    'I could not believe how realistic this {name} smells! The moment you light it, you get that exact fizzy, sweet aroma of a freshly cracked cold soda. The soda can design looks amazing on my desk, and burning down to the sealed foil pouch with crisp real cash inside made it 10x cooler.',
    'This {name} is such an awesome conversation starter. Everyone who visits thinks it is a real cold soda on my kitchen counter until they smell the amazing sweet fragrance! And discovering the guaranteed cash prize sealed inside was a huge thrill.',
    'Smells so good you almost want to drink it! Premium soy wax burns evenly, the scent throw is incredible, and finding real currency hidden inside the novelty soda candle is pure genius. 10/10 gift!',
    'Bought this as a fun gift for my soda-loving brother. He absolutely loved the presentation, the mouthwatering aroma, and finding the real cash reward tucked inside.',
    'The sweet carbonated aroma of this {name} brings back so many childhood memories. High quality soy wax that burns for hours, and finding a real cash bill sealed in foil was the best part.',
    'Super fun unboxing experience! The novelty design is top tier, the scent fills the entire living area, and discovering cash in a soda can candle made everyone laugh and cheer.',
  ],
};

const JEWELRY_CANDLE_TEMPLATES = {
  titles: [
    'Gorgeous sparkling ring appraised at $85 inside!',
    'Heavenly fragrance throw and the ring is stunning!',
    'Burned cleanly for days - thrilled with my jewelry surprise',
    'Stunning 925 sterling silver ring reveal in my candle!',
    'The ultimate self-care candle with fine jewelry inside',
    'Clean soy wax, dual wicks, and an appraised jewelry reveal',
    'Exceeded all expectations - beautiful jar and gorgeous jewelry',
    'Smells like an expensive boutique and found a beautiful ring',
    'Such a fun reveal experience with a sparkling surprise',
    'High quality heavy glass jar and breathtaking ring inside',
  ],
  comments: [
    'I am blown away by the quality of this {name}! The 21 oz jar is heavy and elegant, and the dual cotton wicks create an even melt pool that fills my whole downstairs with gorgeous aroma. When the gold foil packet emerged, I pulled out a stunning 925 sterling silver ring that appraised at $80!',
    'This {name} is absolute luxury from start to finish. The clean-burning soy wax has zero black soot, and the scent throw is powerful without being overpowering. Opening the protective capsule and seeing the brilliant sparkle of the ring inside made my entire week.',
    'Hands down the best jewelry candle on the market. High quality glass tumbler, divine scent, and the ring revealed was my exact size and appraised for over $75. Beautiful presentation and fast shipping.',
    'Sent this {name} to my best friend for her birthday and she called me screaming with joy! She loved the clean burn, the rich fragrance, and the dazzling ring tucked inside.',
    'Long-lasting burn time, exceptional scent throw, and uncovering the sealed jewelry capsule inside is such an addictive thrill. Truly an authentic luxury experience.',
    'The aroma of {name} lingers long after you blow out the flame. When the wax melted down enough to reach the protective packet, I found a gorgeous cocktail ring that looks incredible. 10/10 will buy again!',
    'Everything from the heavy glass jar to the slow, clean soy burn feels high-end. And finding real jewelry appraised inside makes burning candles so much more exciting than standard store-bought candles.',
  ],
};

// ─── 2. MAIN SEEDER FUNCTION ────────────────────────────────────────────────

async function main() {
  console.log('=== SEEDING DISTINCT GENUINE REVIEWS FOR TARGET COLLECTIONS ===');

  // Load synthetic reviewers
  const syntheticUsers = await prisma.user.findMany({
    where: { email: { contains: '@reviews.internal' } },
    select: { id: true, firstName: true, lastName: true },
  });
  console.log(`✓ Loaded ${syntheticUsers.length} synthetic reviewer profiles.`);

  // 1. Military Cash Candles Collection
  console.log('\n--- TARGET 1: Military Cash Candles ---');
  const militaryProducts = await prisma.products.findMany({
    where: {
      OR: [
        { product_collections: { some: { collections: { slug: 'military-cash-candles' } } } },
        { slug: { contains: 'military-cash-candles' } },
        { name: { contains: 'military cash candle', mode: 'insensitive' } },
      ],
    },
    select: { id: true, name: true, slug: true },
  });
  console.log(`Found ${militaryProducts.length} Military Cash Candle products.`);

  // 2. Soda Pop Cash Candles Collection
  console.log('\n--- TARGET 2: Soda Pop Cash Candles ---');
  const sodaProducts = await prisma.products.findMany({
    where: {
      OR: [
        { product_collections: { some: { collections: { slug: 'soda-pop-candles-soda-candles-soda-cash-candles-soda-money-candles' } } } },
        { slug: { contains: 'soda-pop-cash-candle' } },
        { slug: { contains: 'soda-cash' } },
        { name: { contains: 'soda pop cash', mode: 'insensitive' } },
      ],
    },
    select: { id: true, name: true, slug: true },
  });
  console.log(`Found ${sodaProducts.length} Soda Pop Cash Candle products.`);

  // 3. Jewelry Candles Collection
  console.log('\n--- TARGET 3: Jewelry Candles ---');
  const jewelryProducts = await prisma.products.findMany({
    where: {
      OR: [
        { product_collections: { some: { collections: { slug: 'jewelry-candles' } } } },
        { categories: { slug: 'jewelry-candles' } },
        { name: { contains: 'jewelry candle', mode: 'insensitive' } },
        { slug: { contains: 'jewelry-candle' } },
      ],
      NOT: [
        { name: { contains: 'wax melt', mode: 'insensitive' } },
        { slug: { contains: 'wax-melt', mode: 'insensitive' } },
        { name: { contains: 'bath bomb', mode: 'insensitive' } },
        { name: { contains: 'soap', mode: 'insensitive' } },
        { name: { contains: 'slime', mode: 'insensitive' } },
      ],
    },
    take: 1200,
    select: { id: true, name: true, slug: true },
  });
  console.log(`Found ${jewelryProducts.length} Jewelry Candle products.`);

  // Combine products with their respective category templates
  const groups = [
    { name: 'Military Cash Candles', products: militaryProducts, template: MILITARY_CASH_TEMPLATES },
    { name: 'Soda Pop Cash Candles', products: sodaProducts, template: SODA_POP_CASH_TEMPLATES },
    { name: 'Jewelry Candles', products: jewelryProducts, template: JEWELRY_CANDLE_TEMPLATES },
  ];

  const allReviewsToInsert: any[] = [];
  const allProductIds = new Set<string>();

  for (const group of groups) {
    console.log(`\nGenerating reviews for ${group.name} (${group.products.length} products)...`);
    for (let i = 0; i < group.products.length; i++) {
      const prod = group.products[i];
      allProductIds.add(prod.id);
      const pHash = hashStr(prod.id + prod.name);
      const targetCount = 3 + (pHash % 3); // 3 to 5 reviews per product

      for (let r = 0; r < targetCount; r++) {
        const uIndex = (pHash + r * 19 + i * 7) % syntheticUsers.length;
        const user = syntheticUsers[uIndex];

        // 85% 5-star, 15% 4-star
        const rScore = (pHash * 11 + r * 17) % 100;
        const rating = rScore < 15 ? 4 : 5;

        const titleIdx = (pHash * 7 + r * 13 + i * 3) % group.template.titles.length;
        const commentIdx = (pHash * 13 + r * 23 + i * 5) % group.template.comments.length;

        const cleanTitle = group.template.titles[titleIdx].replace(/\{name\}/g, prod.name);
        const cleanComment = group.template.comments[commentIdx].replace(/\{name\}/g, prod.name);
        const reviewDate = getRandomDate(pHash + r * 29 + i * 11);

        allReviewsToInsert.push({
          id: `rev-${randomUUID()}`,
          productId: prod.id,
          userId: user.id,
          rating,
          title: cleanTitle,
          comment: cleanComment,
          isVerifiedPurchase: false,
          isApproved: true,
          createdAt: reviewDate,
          updatedAt: reviewDate,
        });
      }
    }
  }

  console.log(`\nTotal reviews to insert: ${allReviewsToInsert.length} across ${allProductIds.size} products.`);

  // Insert in batches
  const CHUNK_SIZE = 500;
  for (let c = 0; c < allReviewsToInsert.length; c += CHUNK_SIZE) {
    const chunk = allReviewsToInsert.slice(c, c + CHUNK_SIZE);
    await prisma.product_reviews.createMany({
      data: chunk,
      skipDuplicates: true,
    });
    console.log(`   Inserted batch ${Math.floor(c / CHUNK_SIZE) + 1}/${Math.ceil(allReviewsToInsert.length / CHUNK_SIZE)} (${chunk.length} reviews)`);
  }

  // Synchronize products table
  console.log('\nSynchronizing products table rating and reviewCount for all updated products...');
  const updatedCount: any = await prisma.$executeRaw`
    UPDATE products p
    SET 
      rating = COALESCE(sub.avg_rating, p.rating),
      "reviewCount" = COALESCE(sub.total_reviews, p."reviewCount")
    FROM (
      SELECT "productId", ROUND(AVG(rating)::numeric, 1) as avg_rating, COUNT(*)::int as total_reviews
      FROM product_reviews
      WHERE "isApproved" = true
      GROUP BY "productId"
    ) sub
    WHERE p.id = sub."productId";
  `;
  console.log(`-> Synchronized ratings for ${updatedCount} products.`);

  // Verification samples
  console.log('\n=== VERIFICATION: LIVE API SAMPLES ===');
  for (const group of groups) {
    if (group.products.length > 0) {
      const sampleProd = group.products[0];
      const res = await fetch(`http://localhost:3100/api/products/${sampleProd.slug}/reviews`);
      const json: any = await res.json();
      console.log(`\n✓ [${group.name}] ${sampleProd.name} (${sampleProd.slug}):`);
      console.log(`   Reviews count: ${json.data?.reviews?.length}`);
      if (json.data?.reviews?.[0]) {
        console.log(`   Sample Review by ${json.data.reviews[0].author}:`);
        console.log(`     Rating: ★ ${json.data.reviews[0].rating} | Date: ${json.data.reviews[0].date}`);
        console.log(`     Title: "${json.data.reviews[0].title}"`);
        console.log(`     Comment: "${json.data.reviews[0].comment.slice(0, 110)}..."`);
      }
    }
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());

