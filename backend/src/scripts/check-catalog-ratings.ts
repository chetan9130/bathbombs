import { prisma } from '../lib/prisma';

async function main() {
  const total = await prisma.products.count();
  const withReviews = await prisma.products.count({
    where: { reviewCount: { gt: 0 } },
  });
  const zeroReviews = await prisma.products.count({
    where: { reviewCount: 0 },
  });
  const avgRating = await prisma.products.aggregate({
    _avg: { rating: true },
    where: { reviewCount: { gt: 0 } },
  });

  console.log({
    totalProducts: total,
    withReviews,
    zeroReviews,
    avgRating: avgRating._avg.rating,
  });

  // Top categories with zero reviews
  const sampleZero = await prisma.products.findMany({
    where: { reviewCount: 0 },
    take: 10,
    select: { id: true, name: true, slug: true, badge: true, categories: { select: { name: true, slug: true } } },
  });
  console.log('Sample products with zero reviews:', sampleZero);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());

