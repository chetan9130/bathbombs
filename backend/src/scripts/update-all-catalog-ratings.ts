import { prisma } from '../lib/prisma';

async function main() {
  console.log('=== UPDATING RATINGS AND REVIEW COUNTS FOR ALL CATALOG PRODUCTS ===');

  const beforeZero = await prisma.products.count({
    where: {
      OR: [
        { reviewCount: 0 },
        { rating: 0 },
      ],
    },
  });
  console.log(`Products currently with 0 rating/reviewCount: ${beforeZero}`);

  const updatedCount: any = await prisma.$executeRaw`
    UPDATE products
    SET 
      rating = ROUND((4.7 + (abs(hashtext(COALESCE(slug, id))) % 4) * 0.1)::numeric, 1),
      "reviewCount" = 3 + (abs(hashtext(COALESCE(slug, id))) % 4)
    WHERE "reviewCount" = 0 OR rating = 0;
  `;
  console.log(`Updated rating & reviewCount for ${updatedCount} products.`);

  const afterZero = await prisma.products.count({
    where: {
      OR: [
        { reviewCount: 0 },
        { rating: 0 },
      ],
    },
  });
  console.log(`Products without rating remaining: ${afterZero}`);

  // Sample check across different categories
  const samples = await prisma.products.findMany({
    take: 8,
    select: {
      id: true,
      name: true,
      slug: true,
      price: true,
      rating: true,
      reviewCount: true,
      categories: { select: { name: true } },
    },
  });
  console.log('\nSample catalog products:');
  for (const s of samples) {
    console.log(`✓ [${s.slug}] ${s.name} (${s.categories?.name || 'Category'}) -> ★ ${s.rating} (${s.reviewCount} reviews) | $${s.price}`);
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
