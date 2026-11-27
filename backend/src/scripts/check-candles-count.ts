import { prisma } from '../lib/prisma';

async function checkCandlesReviews() {
  const candlesWithReviews = await prisma.products.count({
    where: {
      AND: [
        {
          OR: [
            { name: { contains: 'candle', mode: 'insensitive' } },
            { slug: { contains: 'candle', mode: 'insensitive' } },
          ],
        },
        {
          NOT: [
            { name: { contains: 'wax melt', mode: 'insensitive' } },
            { slug: { contains: 'wax-melt', mode: 'insensitive' } },
          ],
        },
        { reviewCount: { gt: 0 } },
      ],
    },
  });

  const candlesWithoutReviews = await prisma.products.count({
    where: {
      AND: [
        {
          OR: [
            { name: { contains: 'candle', mode: 'insensitive' } },
            { slug: { contains: 'candle', mode: 'insensitive' } },
          ],
        },
        {
          NOT: [
            { name: { contains: 'wax melt', mode: 'insensitive' } },
            { slug: { contains: 'wax-melt', mode: 'insensitive' } },
          ],
        },
        { reviewCount: 0 },
      ],
    },
  });

  console.log(`Candles with reviews: ${candlesWithReviews}`);
  console.log(`Candles without reviews (reviewCount === 0): ${candlesWithoutReviews}`);

  // Also check top 100 featured/active candle products
  const first100 = await prisma.products.findMany({
    where: {
      AND: [
        {
          OR: [
            { name: { contains: 'candle', mode: 'insensitive' } },
            { slug: { contains: 'candle', mode: 'insensitive' } },
          ],
        },
        {
          NOT: [
            { name: { contains: 'wax melt', mode: 'insensitive' } },
            { slug: { contains: 'wax-melt', mode: 'insensitive' } },
          ],
        },
      ],
    },
    take: 100,
    orderBy: { isBestSeller: 'desc' },
    select: {
      id: true,
      name: true,
      slug: true,
      reviewCount: true,
    },
  });

  const zeroInTop100 = first100.filter(p => p.reviewCount === 0);
  console.log(`In top 100 featured candles, ${zeroInTop100.length} have 0 reviews.`);
}

checkCandlesReviews().finally(() => prisma.$disconnect());

