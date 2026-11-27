import { prisma } from '../lib/prisma';

async function main() {
  const targets = [
    'jewelry-candles',
    'military-cash-candles',
    'soda-pop-candles-soda-candles-soda-cash-candles-soda-money-candles',
  ];

  console.log('=== INSPECTING TARGET COLLECTIONS ===');

  for (const t of targets) {
    console.log(`\n-----------------------------------------`);
    console.log(`Checking target: ${t}`);

    // Check in collections table
    const colMatches = await prisma.collections.findMany({
      where: {
        OR: [
          { slug: t },
          { slug: { contains: t.split('-')[0] } },
        ],
      },
      select: { id: true, name: true, slug: true },
    });
    console.log(`Collections table matches for "${t}":`, colMatches);

    // Also check products associated with this collection
    const prodByCol = await prisma.products.findMany({
      where: {
        OR: [
          { product_collections: { some: { collections: { slug: t } } } },
          { categories: { slug: t } },
          { slug: { contains: t } },
        ],
      },
      take: 5,
      select: { id: true, name: true, slug: true, price: true, rating: true, reviewCount: true },
    });

    const count = await prisma.products.count({
      where: {
        OR: [
          { product_collections: { some: { collections: { slug: t } } } },
          { categories: { slug: t } },
          { slug: { contains: t } },
        ],
      },
    });

    console.log(`Products count for target "${t}": ${count}`);
    console.log(`Sample products:`, prodByCol);

    // If military or soda pop, also check broader matches
    if (t.includes('military')) {
      const milCount = await prisma.products.count({
        where: {
          OR: [
            { name: { contains: 'military', mode: 'insensitive' } },
            { slug: { contains: 'military', mode: 'insensitive' } },
            { name: { contains: 'army', mode: 'insensitive' } },
            { name: { contains: 'navy', mode: 'insensitive' } },
            { name: { contains: 'marines', mode: 'insensitive' } },
            { name: { contains: 'air force', mode: 'insensitive' } },
            { name: { contains: 'coast guard', mode: 'insensitive' } },
          ],
        },
      });
      console.log(`Broader military products count: ${milCount}`);
    }

    if (t.includes('soda')) {
      const sodaCols = await prisma.collections.findMany({
        where: {
          OR: [
            { name: { contains: 'soda', mode: 'insensitive' } },
            { slug: { contains: 'soda', mode: 'insensitive' } },
          ],
        },
        select: { id: true, name: true, slug: true },
      });
      console.log(`Collections matching 'soda':`, sodaCols);

      const sodaCount = await prisma.products.count({
        where: {
          OR: [
            { name: { contains: 'soda', mode: 'insensitive' } },
            { slug: { contains: 'soda', mode: 'insensitive' } },
            { product_collections: { some: { collections: { slug: { contains: 'soda' } } } } },
          ],
        },
      });
      console.log(`Products matching 'soda': ${sodaCount}`);
    }
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());

