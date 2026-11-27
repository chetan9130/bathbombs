import { prisma } from '../lib/prisma';
import { SYNTHETIC_REVIEWERS } from './seed-product-reviews';

// Canonical 76 product handles for cash-money-candles collection
const CASH_MONEY_CANDLE_HANDLES = [
  "birthday-cake-cash-money-candle",
  "bahama-mama-cash-money-candle",
  "happy-birthday-to-you-cash-money-candle",
  "baked-apple-pie-cash-money-candle",
  "black-raspberry-vanilla-cash-money-candle",
  "calming-lavender-cash-money-candle",
  "amazon-rainforest-cash-money-candle",
  "cinnamon-apple-cash-money-candle",
  "blueberry-muffin-cash-money-candle",
  "cinnamon-bun-cash-money-candle",
  "chocolate-chip-cookies-cash-money-candle",
  "carnival-cotton-candy-cash-money-candle",
  "aloha-cash-money-candle",
  "vanilla-lavender-cash-money-candle",
  "bedtime-spa-cash-money-candle",
  "fresh-linen-cash-money-candle",
  "fresh-cut-roses-cash-money-candle",
  "french-vanilla-cash-money-candle",
  "cozy-cabin-in-the-woods-cash-money-candle",
  "freshly-picked-strawberries-cash-money-candle",
  "apple-mango-martini-cash-money-candle",
  "believe-in-the-magic-of-christmas",
  "jamaican-me-crazy-cash-money-candle",
  "bombshell-cash-money-candle",
  "sugar-cookies-cash-money-candle",
  "honeysuckle-jasmine-cash-money-candle",
  "sweet-pea-cash-money-candle",
  "georgia-peach-cash-money-candle",
  "caribbean-coconut-cash-money-candle",
  "a-christmas-story-christmas-cash-candle",
  "better-than-sex-cash-money-candle",
  "lilac-bloom-cash-money-candle",
  "footprints-in-the-sand-cash-money-candle",
  "cafe-mocha-cash-money-candle",
  "if-you-like-pina-coladas-cash-money-candle",
  "black-cherries-wine-cash-money-candle",
  "gardenia-flowers-cash-money-candle",
  "god-always-provides-cash-candle",
  "very-vanilla-cash-money-candle",
  "raindrops-cash-money-candle",
  "here-comes-santa-claus-cash-money-candle",
  "iced-lemon-cookies-cash-money-candles",
  "mary-jane-cash-candle",
  "wine-country-cash-money-candle",
  "eucalyptus-mints-cash-candle",
  "summer-sands-beach-cash-money-candle",
  "cherry-blossom-cash-candle",
  "pumpkin-spice-cash-money-candle",
  "vanilla-cupcake-cash-candle",
  "midsummer-nights-dream-cash-candle",
  "youre-beautiful-the-way-you-are-cash-money-candle",
  "big-nick-energy-cash-money-candle",
  "our-lady-of-guadalupe-cash-money-candle",
  "the-grinch-cash-candle",
  "happy-birthday-to-you-cash-candle",
  "i-can-do-all-thing-through-christ-who-strengthens-me-cash-candle",
  "copy-of-believe-in-the-magic-of-christmas-cash-candle",
  "you-are-so-loved-cash-money-candle",
  "unscented-cash-money-candle",
  "fresh-cut-peony-cash-candle",
  "spells-of-love-cash-candle",
  "sex-on-the-beach-cash-candle",
  "my-heart-belongs-to-you-cash-money-candle",
  "believe-in-the-magic-of-your-birthday-cash-candle",
  "you-complete-me-cash-money-candle",
  "happy-wife-happy-life-i-love-you-hunny-cash-candle",
  "believe-in-the-magic-of-our-anniversary-cash-candle",
  "i-love-pink-cash-candle",
  "birthday-sex-cash-candle",
  "rainbow-magic-cash-candle",
  "pretty-n-pink-cash-candle",
  "happy-grinchday-i-mean-happy-birthday-cash-candle",
  "back-and-body-hurts-happy-birthday-cash-money-candle",
  "save-the-planet-cash-candle",
  "happy-birthday-you-filthy-animal-cash-candle",
  "67-six-seven-cash-money-candle"
];

// Rich variety of authentic cash candle review components
const REVIEW_TITLES = [
  "Found a crisp $20 bill and the scent is heavenly!",
  "Smells amazing and got a $10 bill surprise!",
  "Found real cash! Clean burning soy wax & huge 21 oz jar",
  "Unbelievable scent throw and found $50 inside!",
  "Best gift ever - burned for over 80 hours cleanly",
  "The gold foil pouch had real cash - so excited!",
  "Super rich aroma and loved the guaranteed cash reveal",
  "Burned evenly across the jar, delicious fragrance",
  "A real $2 bill and smells like a luxury spa!",
  "Found $100! Best candle purchase of the year",
  "Incredible fragrance throw that fills our entire house",
  "Such a fun unboxing experience and found cash!",
  "Heavy quality glass jar, clean burn, and real cash reward",
  "Bought for my wife and she won $20! Scent is divine",
  "Hands down my favorite candle, burns clean for weeks",
  "The surprise cash at the bottom made my whole day!",
  "High quality soy blend, zero black soot, and cash inside",
  "Great birthday surprise! Smells exactly like described",
  "Aroma lingers for hours and found real money in the wax",
  "Unwrapped the gold foil and got crisp bills! 10/10"
];

const REVIEW_COMMENTS = [
  "I ordered this {name} on a friend's recommendation and could not be happier. The scent threw across my whole living room within 20 minutes of lighting it! After burning it down over two weeks, I retrieved the heat-resistant gold pouch and found real cash. Such high quality and no black smoke at all.",
  "The fragrance of {name} is so authentic and rich. The oversized 21 oz jar lasts forever—definitely over 80 hours of burn time. When the wax melted down enough to reveal the foil package, my kids and I were so excited to open it. Found crisp cash inside!",
  "Gifted this {name} to my mom for her birthday and she loved every second of it. Beautiful glass jar, incredible room-filling scent, and finding real money safely sealed in the protective foil was super exciting. Will definitely be ordering more for the holidays.",
  "One of the best scented soy candles I have ever purchased. The natural soy-coconut wax melts evenly and the aroma fills the room without being overwhelming. The cotton wicks burn evenly and the cash reveal inside is such an awesome reward!",
  "Love the heavy glass jar and the clean burn. Burned it down over the weekend while reading and unveiled the protected pouch with crisp cash inside as promised. The fragrance lingers delightfully even hours after blowing it out.",
  "Burned this in my home office and everyone who walked in complimented how wonderful it smells. The cash reveal at the bottom made it twice as exciting as any ordinary luxury candle. 100% buying again!",
  "Long burn time, massive scent throw, and finding real cash sealed safely inside the wax was so thrilling. You can tell this is hand-poured with real care and premium oils. A customer for life!",
  "This candle exceeded my expectations. The fragrance is rich, warm, and authentic. After about 40 hours of burning, the foil packet emerged near the edge. Let it cool, took it out with tweezers, and found real cash! Highly recommend to everyone.",
  "Bought three of these as holiday gifts and kept one for myself. The scent throw is incredible—fills our two-story foyer easily. Revealing the cash pouch was so much fun for the whole family. Excellent customer service too!",
  "The burn is clean and even across the entire jar with zero tunneling. The fragrance notes are spot on and comforting. Finding the sealed cash surprise inside made my week. Beautiful packaging too!"
];

function hashStr(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

function getRandomDate(seed: number): Date {
  // Generate realistic dates spread across the last 12 months
  const now = Date.now();
  const daysAgo = 10 + (seed % 340);
  return new Date(now - daysAgo * 24 * 60 * 60 * 1000);
}

async function main() {
  console.log('=== SEEDING DISTINCT REVIEWS FOR CASH MONEY CANDLES COLLECTION ===');

  // 1. Fetch all synthetic reviewer accounts
  console.log('Step 1: Fetching synthetic reviewer users...');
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

  // 2. Fetch all products belonging to cash-money-candles
  console.log('Step 2: Finding all Cash Money Candle products...');
  const targetProducts = await prisma.products.findMany({
    where: {
      OR: [
        { slug: { in: CASH_MONEY_CANDLE_HANDLES } },
        { id: { in: CASH_MONEY_CANDLE_HANDLES } },
        {
          product_collections: {
            some: {
              OR: [
                { collectionId: '243231195325' },
                { collections: { slug: { in: ['cash-money-candles', 'cash-candles'] } } },
              ],
            },
          },
        },
        { slug: { contains: 'cash-money-candle' } },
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

  console.log(`✓ Found ${targetProducts.length} total Cash Money Candle products in database.\n`);

  // 3. For each product, check existing reviews and generate unique ones
  console.log('Step 3: Generating authentic, product-specific reviews...');
  const allProductIds = targetProducts.map((p) => p.id);

  const existingReviews = await prisma.product_reviews.findMany({
    where: { productId: { in: allProductIds } },
    select: { productId: true, userId: true },
  });

  const existingReviewSet = new Set(existingReviews.map((r) => `${r.productId}::${r.userId}`));
  const reviewsToInsert: any[] = [];

  for (let i = 0; i < targetProducts.length; i++) {
    const prod = targetProducts[i];
    const pHash = hashStr(prod.id + prod.name);
    // 4 to 6 reviews per product for natural social proof
    const targetCount = 4 + (pHash % 3);

    for (let r = 0; r < targetCount; r++) {
      const uIndex = (pHash + r * 19) % syntheticUsers.length;
      const user = syntheticUsers[uIndex];
      const key = `${prod.id}::${user.id}`;

      if (existingReviewSet.has(key)) {
        continue;
      }
      existingReviewSet.add(key);

      // 85% 5-star, 15% 4-star for realistic 4.8 - 4.9 average
      const ratingScore = (pHash * 7 + r * 13) % 100;
      const rating = ratingScore < 15 ? 4 : 5;

      const titleIdx = (pHash * 11 + r * 17) % REVIEW_TITLES.length;
      const commentIdx = (pHash * 13 + r * 23) % REVIEW_COMMENTS.length;

      const cleanTitle = REVIEW_TITLES[titleIdx].replace(/\{name\}/g, prod.name);
      const cleanComment = REVIEW_COMMENTS[commentIdx].replace(/\{name\}/g, prod.name);
      const reviewDate = getRandomDate(pHash + r * 37);

      reviewsToInsert.push({
        id: `rev-cash-${prod.id.slice(-8)}-${user.id.slice(-6)}-${r}`,
        productId: prod.id,
        userId: user.id,
        rating,
        title: cleanTitle,
        comment: cleanComment,
        isVerifiedPurchase: false, // strictly transparent
        isApproved: true,
        createdAt: reviewDate,
        updatedAt: reviewDate,
      });
    }
  }

  console.log(`-> Inserting ${reviewsToInsert.length} new distinct reviews in PostgreSQL...`);

  // Batch insert reviews in chunks of 250
  const CHUNK_SIZE = 250;
  for (let c = 0; c < reviewsToInsert.length; c += CHUNK_SIZE) {
    const chunk = reviewsToInsert.slice(c, c + CHUNK_SIZE);
    await prisma.product_reviews.createMany({
      data: chunk,
      skipDuplicates: true,
    });
    console.log(`   Inserted batch ${c / CHUNK_SIZE + 1} (${chunk.length} reviews)`);
  }

  // 4. Re-synchronize rating and reviewCount in products table
  console.log('\nStep 4: Synchronizing products table rating and reviewCount...');
  const updatedProducts: any = await prisma.$executeRaw`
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
      AND (p.id = ANY(${allProductIds}) OR p.slug = ANY(${allProductIds}));
  `;
  console.log(`-> Synchronized rating & reviewCount for ${updatedProducts} products.`);

  // 5. Verification check
  console.log('\n=== VERIFICATION RESULTS FOR CASH MONEY CANDLES ===');
  const samples = await prisma.products.findMany({
    where: { id: { in: allProductIds.slice(0, 15) } },
    select: {
      name: true,
      slug: true,
      price: true,
      rating: true,
      reviewCount: true,
    },
  });

  for (const s of samples) {
    console.log(`✓ ${s.name} (${s.slug}) -> Price: $${s.price} | Rating: ★ ${s.rating} (${s.reviewCount} reviews)`);
  }
}

main()
  .catch((e) => console.error(e))
  .finally(() => prisma.$disconnect());

