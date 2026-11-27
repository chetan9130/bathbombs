import { prisma } from '../lib/prisma';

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

async function main() {
  const prods = await prisma.products.findMany({
    where: {
      OR: [
        { slug: { in: CASH_MONEY_CANDLE_HANDLES } },
        { id: { in: CASH_MONEY_CANDLE_HANDLES } },
      ],
    },
    select: {
      id: true,
      name: true,
      slug: true,
      reviewCount: true,
      rating: true,
      _count: { select: { product_reviews: true } }
    },
  });

  const zeroReviews = prods.filter(p => p.reviewCount === 0 || p._count.product_reviews === 0);
  console.log(`Products with 0 reviews in collection list: ${zeroReviews.length}`);
  for (const p of zeroReviews) {
    console.log(`  [id: ${p.id}, slug: ${p.slug}] ${p.name} -> reviewCount: ${p.reviewCount}, count in product_reviews table: ${p._count.product_reviews}`);
  }
}

main().finally(() => prisma.$disconnect());

