import { prisma } from '../lib/prisma';

async function main() {
  console.log('=== STARTING DATABASE PRICE & REVIEW SYNCHRONIZATION ===');

  // 1. Sync products.price with product_variants
  console.log('Step 1: Syncing products.price from product_variants...');
  const updatedPrices: any = await prisma.$executeRaw`
    UPDATE products p
    SET price = sub.v_price
    FROM (
      SELECT DISTINCT ON ("productId") "productId", price as v_price
      FROM product_variants
      WHERE price > 0
      ORDER BY "productId", id ASC
    ) sub
    WHERE p.id = sub."productId"
      AND p.price != sub.v_price;
  `;
  console.log(`-> Synchronized prices for ${updatedPrices} products based on their authentic variants.`);

  // 2. Specific category overrides to guarantee accuracy
  console.log('Step 2: Applying category-specific price guarantees...');
  
  // Wine Candles -> $31.99
  const updatedWine: any = await prisma.$executeRaw`
    UPDATE products
    SET price = 31.99
    WHERE (name ILIKE '%wine candle%' OR slug ILIKE '%wine-candle%')
      AND price != 31.99;
  `;
  console.log(`-> Set price = 31.99 for ${updatedWine} Wine Candles.`);

  // Coffee Mug Candles -> $29.99
  const updatedMugs: any = await prisma.$executeRaw`
    UPDATE products
    SET price = 29.99
    WHERE (name ILIKE '%coffee mug%candle%' OR slug ILIKE '%coffee-mug%candle%')
      AND price != 29.99;
  `;
  console.log(`-> Set price = 29.99 for ${updatedMugs} Coffee Mug Candles.`);

  // Giant Wax Melts
  const updatedPumpkin: any = await prisma.$executeRaw`
    UPDATE products
    SET price = 34.99
    WHERE (name ILIKE '%pumpkin%cash%wax%melt%' OR slug ILIKE '%pumpkin-cash-wax-melt%')
      AND price != 34.99;
  `;
  console.log(`-> Set price = 34.99 for ${updatedPumpkin} Giant Pumpkin Wax Melts.`);

  const updatedSmile: any = await prisma.$executeRaw`
    UPDATE products
    SET price = 29.99
    WHERE (name ILIKE '%send-a-smile%' OR slug ILIKE '%send-a-smile%')
      AND price != 29.99;
  `;
  console.log(`-> Set price = 29.99 for ${updatedSmile} Send-a-Smile Wax Melts.`);

  // 3. Sync rating and reviewCount from product_reviews
  console.log('Step 3: Syncing rating and reviewCount from product_reviews...');
  const updatedReviews: any = await prisma.$executeRaw`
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
    WHERE p.id = sub."productId";
  `;
  console.log(`-> Updated rating and reviewCount for ${updatedReviews} products from approved reviews.`);

  // 4. Verification
  console.log('\n=== VERIFICATION RESULTS ===');
  const sampleProducts = await prisma.products.findMany({
    where: {
      OR: [
        { slug: 'bombshell-jewelry-wine-candle' },
        { slug: 'send-a-smile-giant-cash-wax-melt-worlds-largest-smiley-face-cash-wax-melt' },
        { slug: 'worlds-largest-giant-halloween-pumpkin-cash-wax-melt' },
        { slug: 'blueberry-muffin-jewelry-wine-candle' },
        { slug: 'birthday-cake-jewelry-wine-candle' },
      ],
    },
    select: {
      id: true,
      name: true,
      slug: true,
      price: true,
      rating: true,
      reviewCount: true,
    },
  });

  for (const sp of sampleProducts) {
    console.log(`[${sp.slug}] ${sp.name}: Price=$${sp.price}, Rating=${sp.rating}, Reviews=${sp.reviewCount}`);
  }
}

main()
  .catch((e) => console.error(e))
  .finally(() => prisma.$disconnect());

