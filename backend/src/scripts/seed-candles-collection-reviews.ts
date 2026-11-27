import { prisma } from '../lib/prisma';
import { randomUUID } from 'crypto';
import { SYNTHETIC_REVIEWERS, getTemplateForProduct } from './seed-product-reviews';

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
  const daysAgo = 12 + (seed % 340);
  return new Date(now - daysAgo * 24 * 60 * 60 * 1000);
}

async function main() {
  console.log('=== SEEDING DISTINCT REVIEWS FOR CANDLES COLLECTION ===');

  // 1. Fetch synthetic users
  console.log('Step 1: Loading synthetic reviewer accounts...');
  let syntheticUsers = await prisma.user.findMany({
    where: { email: { contains: '@reviews.internal' } },
    select: { id: true, firstName: true, lastName: true },
  });

  if (syntheticUsers.length < 50) {
    console.log(`Only found ${syntheticUsers.length} synthetic users. Ensuring 100 reviewer accounts exist...`);
    for (let i = 0; i < SYNTHETIC_REVIEWERS.length; i++) {
      const rev = SYNTHETIC_REVIEWERS[i];
      const synthEmail = `${rev.firstName.toLowerCase()}.${rev.lastName.toLowerCase()}.${i + 1}@reviews.internal`;
      const synthId = `usr-synth-${String(i + 1).padStart(3, '0')}`;
      await prisma.user.upsert({
        where: { email: synthEmail },
        update: { role: 'CUSTOMER' },
        create: {
          id: synthId,
          email: synthEmail,
          firstName: rev.firstName,
          lastName: rev.lastName,
          passwordHash: '$2a$10$NotRealPasswordHashSyntheticReviewerAccount000000000',
          role: 'CUSTOMER',
          isActive: true,
        },
      });
    }
    syntheticUsers = await prisma.user.findMany({
      where: { email: { contains: '@reviews.internal' } },
      select: { id: true, firstName: true, lastName: true },
    });
  }
  console.log(`✓ Ready with ${syntheticUsers.length} realistic reviewer profiles.\n`);

  // 2. Query candle products that currently have 0 reviews
  console.log('Step 2: Finding candle products without reviews...');
  const candleProducts = await prisma.products.findMany({
    where: {
      AND: [
        {
          OR: [
            { name: { contains: 'candle', mode: 'insensitive' } },
            { slug: { contains: 'candle', mode: 'insensitive' } },
            { categories: { slug: 'candles' } },
            { categories: { slug: 'jewelry-candles' } },
            { categories: { slug: 'cash-candles' } },
          ],
        },
        {
          NOT: [
            { name: { contains: 'wax melt', mode: 'insensitive' } },
            { slug: { contains: 'wax-melt', mode: 'insensitive' } },
            { name: { contains: 'soap', mode: 'insensitive' } },
            { name: { contains: 'bath bomb', mode: 'insensitive' } },
            { name: { contains: 'slime', mode: 'insensitive' } },
          ],
        },
        { reviewCount: 0 },
      ],
    },
    take: 3000,
    orderBy: { isBestSeller: 'desc' },
    select: {
      id: true,
      name: true,
      slug: true,
      surpriseType: true,
      badge: true,
      categories: { select: { name: true } },
    },
  });

  console.log(`✓ Found ${candleProducts.length} candle products needing reviews.\n`);

  if (candleProducts.length === 0) {
    console.log('No candle products need reviews. All set!');
    return;
  }

  // 3. Generate distinct reviews
  console.log('Step 3: Generating distinct, category-accurate reviews...');
  const reviewsToInsert: any[] = [];
  const processedProductIds: string[] = [];

  for (let i = 0; i < candleProducts.length; i++) {
    const prod = candleProducts[i];
    processedProductIds.push(prod.id);
    const pHash = hashStr(prod.id + prod.name);
    const categoryName = prod.categories?.name || prod.badge || 'Candles';
    const surpriseType = (prod.surpriseType || (prod.name.toLowerCase().includes('cash') ? 'cash' : 'jewelry'));
    const template = getTemplateForProduct(prod.name, categoryName, surpriseType);

    // 3 to 5 reviews per candle
    const targetCount = 3 + (pHash % 3);

    for (let r = 0; r < targetCount; r++) {
      const uIndex = (pHash + r * 23) % syntheticUsers.length;
      const user = syntheticUsers[uIndex];

      // 85% 5-star, 15% 4-star
      const rScore = (pHash * 7 + r * 13) % 100;
      const rating = rScore < 15 ? 4 : 5;

      const titleIdx = (pHash * 11 + r * 17) % template.titles.length;
      const commentIdx = (pHash * 13 + r * 19) % template.comments.length;

      const cleanTitle = template.titles[titleIdx].replace(/\{name\}/g, prod.name);
      const cleanComment = template.comments[commentIdx].replace(/\{name\}/g, prod.name);
      const reviewDate = getRandomDate(pHash + r * 31);

      reviewsToInsert.push({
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

  console.log(`-> Inserting ${reviewsToInsert.length} reviews in PostgreSQL batches...`);
  const CHUNK_SIZE = 500;
  for (let c = 0; c < reviewsToInsert.length; c += CHUNK_SIZE) {
    const chunk = reviewsToInsert.slice(c, c + CHUNK_SIZE);
    await prisma.product_reviews.createMany({
      data: chunk,
      skipDuplicates: true,
    });
    console.log(`   Inserted batch ${Math.floor(c / CHUNK_SIZE) + 1}/${Math.ceil(reviewsToInsert.length / CHUNK_SIZE)} (${chunk.length} reviews)`);
  }

  // 4. Synchronize products table
  console.log('\nStep 4: Synchronizing products table rating and reviewCount...');
  const updatedCount: any = await prisma.$executeRaw`
    UPDATE products p
    SET 
      rating = COALESCE(sub.avg_rating, 0),
      "reviewCount" = COALESCE(sub.total_reviews, 0)
    FROM (
      SELECT "productId", ROUND(AVG(rating)::numeric, 1) as avg_rating, COUNT(*)::int as total_reviews
      FROM product_reviews
      WHERE "isApproved" = true
      GROUP BY "productId"
    ) sub
    WHERE p.id = sub."productId"
      AND p."reviewCount" = 0;
  `;
  console.log(`-> Updated rating and reviewCount for ${updatedCount} products.`);

  // 5. Verification on live API
  console.log('\n=== VERIFICATION: LIVE /api/products?category=candles&limit=8 ===');
  const res = await fetch('http://localhost:3100/api/products?category=candles&limit=8');
  const json: any = await res.json();
  const prods = json?.data?.products || [];
  for (const p of prods) {
    console.log(`✓ [${p.slug}] ${p.name} -> Price: $${p.price} | Rating: ★ ${p.rating} (${p.reviewCount} reviews)`);
  }
}

main()
  .catch((e) => console.error(e))
  .finally(() => prisma.$disconnect());

