import { prisma } from '../lib/prisma';

async function checkRatings() {
  const prodReviewsCount: any[] = await prisma.$queryRaw`
    SELECT COUNT(*)::int as count FROM product_reviews WHERE "isApproved" = true;
  `;
  console.log(`Total approved reviews in product_reviews: ${prodReviewsCount[0]?.count}`);

  const productsWithReviewsInTable: any[] = await prisma.$queryRaw`
    SELECT COUNT(*)::int as count FROM products WHERE "reviewCount" > 0;
  `;
  console.log(`Total products with reviewCount > 0 in products table: ${productsWithReviewsInTable[0]?.count}`);
}

checkRatings()
  .catch((e) => console.error(e))
  .finally(() => prisma.$disconnect());
