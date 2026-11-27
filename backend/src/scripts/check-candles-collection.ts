import { prisma } from '../lib/prisma';

async function checkCandlesCollection() {
  // 1. Check products with category 'Candles' or categoryId 'cat-candles'
  const countCategory = await prisma.products.count({
    where: {
      OR: [
        { categories: { slug: 'candles' } },
        { categories: { name: 'Candles' } },
        { categoryId: 'cat-candles' },
      ],
    },
  });
  console.log(`Products with category 'Candles': ${countCategory}`);

  // 2. Check products with collections matching 'candles'
  const countInCol = await prisma.product_collections.count({
    where: {
      collections: {
        OR: [
          { slug: 'candles' },
          { name: { contains: 'Candles', mode: 'insensitive' } },
        ],
      },
    },
  });
  console.log(`Product relations in collections matching 'candles': ${countInCol}`);

  // 3. Check products with name or slug containing 'candle'
  const countWithCandleInName = await prisma.products.count({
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
  });
  console.log(`Products with 'candle' in name/slug (excluding wax melts): ${countWithCandleInName}`);

  // 4. Test live API response for /api/products?category=candles&limit=8
  const res = await fetch('http://localhost:3100/api/products?category=candles&limit=8');
  const json: any = await res.json();
  const prods = json?.data?.products || [];
  console.log(`\nLive API /api/products?category=candles returned ${prods.length} products (total: ${json?.data?.pagination?.total}):`);
  for (const p of prods) {
    console.log(`  - [${p.slug}] ${p.name} ($${p.price}) | Reviews: ${p.reviewCount}, Rating: ${p.rating}`);
  }
}

checkCandlesCollection().finally(() => prisma.$disconnect());

