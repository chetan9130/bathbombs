import { prisma } from '../lib/prisma';

async function main() {
  const prods = await prisma.products.findMany({
    where: {
      name: { contains: 'Jewelry Wine Candle', mode: 'insensitive' }
    },
    select: {
      id: true,
      name: true,
      slug: true,
      price: true,
      product_variants: {
        select: {
          id: true,
          price: true,
          title: true,
        },
      },
    },
  });

  console.log(`Found ${prods.length} Jewelry Wine Candles:`);
  for (const p of prods) {
    console.log(`[${p.id}] ${p.name} -> products.price = ${p.price}, variant.price = ${p.product_variants[0]?.price}`);
  }
}

main()
  .catch((e) => console.error(e))
  .finally(() => prisma.$disconnect());
