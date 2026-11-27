import { prisma } from '../lib/prisma';

async function main() {
  const handles = [
    'birthday-cake-cash-money-candle',
    'bahama-mama-cash-money-candle',
    'fresh-linen-cash-money-candle',
    'summer-sands-beach-cash-money-candle',
    'cinnamon-apple-cash-money-candle',
    'baked-apple-pie-cash-money-candle',
    'eucalyptus-mints-cash-candle',
    'vanilla-cupcake-cash-candle'
  ];

  const prods = await prisma.products.findMany({
    where: { slug: { in: handles } },
    select: {
      name: true,
      slug: true,
      price: true,
      rating: true,
      reviewCount: true,
      product_reviews: {
        take: 2,
        select: {
          title: true,
          comment: true,
          rating: true,
          users: { select: { firstName: true, lastName: true } },
        },
      },
    },
  });

  console.log('--- VERIFICATION: CASH MONEY CANDLE PRODUCTS & UNIQUE REVIEWS ---');
  for (const p of prods) {
    console.log(`\n🕯️ ${p.name} ($${p.price})`);
    console.log(`   ★ ${p.rating} (${p.reviewCount} total reviews)`);
    p.product_reviews.forEach((r: any, idx: number) => {
      console.log(`   Review ${idx + 1} by ${r.users?.firstName} ${r.users?.lastName} (★ ${r.rating}): "${r.title}"`);
      console.log(`     "${r.comment.slice(0, 95)}..."`);
    });
  }
}

main().finally(() => prisma.$disconnect());
