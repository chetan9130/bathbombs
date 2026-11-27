/**
 * Bulletproof image resolution and fallback utilities.
 * Ensures that broken images NEVER appear anywhere on the site.
 */

// Self-contained SVG data URI that requires zero network requests and cannot 404 or fail.
export const FALLBACK_SVG_DATA_URI =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300' viewBox='0 0 300 300' fill='none'><rect width='300' height='300' rx='24' fill='%23FFF1F4'/><circle cx='150' cy='150' r='68' fill='%23FFE4E9'/><path d='M150 95 C146 115 135 125 135 140 C135 148 142 155 150 155 C158 155 165 148 165 140 C165 125 154 115 150 95 Z' fill='%23D30915'/><rect x='132' y='155' width='36' height='50' rx='6' fill='%23141219'/><text x='150' y='235' font-family='sans-serif' font-size='13' font-weight='bold' fill='%239B1B32' text-anchor='middle'>I Love Surprises</text></svg>";

// Product cards must never substitute another product's photograph.
export const PRODUCT_IMAGE_UNAVAILABLE =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><rect width='300' height='300' fill='%23f5f5f4'/><text x='150' y='150' font-family='sans-serif' font-size='14' fill='%23716d77' text-anchor='middle'>Image unavailable</text></svg>";

export const FALLBACK_PRIMARY_IMAGE =
  '/assets/ilovesurprises/categories/BDayCake.webp';

/**
 * Authoritative category-to-local-asset fallback dictionary.
 * All paths are guaranteed to exist locally in /public or valid CDN links.
 */
export const CATEGORY_IMAGE_FALLBACKS: Record<string, string> = {
  'candles': '/assets/ilovesurprises/categories/BDayCake.webp',
  'jewelry-candles': 'https://cdn.shopify.com/s/files/1/0172/4672/files/fresh-cut-roses-jewelry-candle-two-flames.png?v=1791140724',
  'cash-candles': '/assets/ilovesurprises/cash-money-candles-new/02-bahama-mama-cash-money-candle.webp',
  'cash-money-candles': '/assets/ilovesurprises/cash-money-candles-new/01-birthday-cake-cash-money-candle.webp',
  'wax-melts': '/assets/ilovesurprises/categories/Cat-2_Figurines_JWL_wax_melts.jpg',
  'cash-wax-melts': '/assets/ilovesurprises/categories/Cat-2_Figurines_JWL_wax_melts.jpg',
  'cash-wax-melt': 'https://cdn.shopify.com/s/files/1/0172/4672/products/Layer_18127.jpg?v=1571262735',
  'jewelry-wax-melts': 'https://cdn.shopify.com/s/files/1/0172/4672/products/Layer_889.png?v=1571263480',
  'giant-jewelry-wax-melts': 'https://cdn.shopify.com/s/files/1/0172/4672/files/Dog_Figurines_JWL_wax_melts.jpg?v=1755479929',
  'cash-wax-melt-surprise-bundles': 'https://cdn.shopify.com/s/files/1/0172/4672/files/Best-Friends.jpg?v=1764979081',
  'cash-surprise-bear-and-cash-wax-melt-bundles': '/assets/ilovesurprises/products/Gummy-Bear_Figurines_JWL_wax_melts.jpg',
  'cereal-bowl-cash-wax-melts-cereal-bowl-melts': 'https://cdn.shopify.com/s/files/1/0172/4672/files/WHT_093024_Cereal-Bowl-Melts.jpg?v=1727828264',
  'cereal-bowl-jewelry-wax-melts': 'https://cdn.shopify.com/s/files/1/0172/4672/files/WHT_093024_Cereal-Bowl-Melts_7bcf38ab-afd5-4637-9bc9-7fbf00de99b7.jpg?v=1727915087',
  'bath-bombs': '/assets/ilovesurprises/categories/Heartfelt-Hugs.jpg',
  'bath & body': '/assets/ilovesurprises/categories/Heartfelt-Hugs.jpg',
  'cash-bath-bombs': '/assets/ilovesurprises/categories/Heartfelt-Hugs.jpg',
  'jewelry-bath-bombs': 'https://cdn.shopify.com/s/files/1/0172/4672/products/Layer_28_a9e2c333-4c07-4ce9-9c44-22ff2e71e08a.png?v=1571262689',
  'cash-bath-bombs-bundles': 'https://cdn.shopify.com/s/files/1/0172/4672/products/8_Mockup_Jewelry_JewelryCandles_974252ae-1261-4dbe-982e-d9777a6b2fa8.jpg?v=1658585742',
  'sugar-scrubs': 'https://cdn.shopify.com/s/files/1/0172/4672/products/Strawbz_5f073266-de19-4d30-88a6-89fa7fe330f5.png?v=1571262772',
  'jewelry-sugar-scrubs-1': 'https://cdn.shopify.com/s/files/1/0172/4672/products/Layer_28_b19ab2d3-d18c-46ef-93ad-7d4a505aafc5.png?v=1571262887',
  'money-bath-salts': 'https://cdn.shopify.com/s/files/1/0172/4672/files/16_Mockup_JC.jpg?v=1727365697',
  'soap': '/assets/ilovesurprises/categories/goats_milk_soaps.jpg',
  'soaps': '/assets/ilovesurprises/categories/goats_milk_soaps.jpg',
  'money-soaps': '/assets/ilovesurprises/categories/goats_milk_soaps.jpg',
  'smiley-cash-soaps': 'https://cdn.shopify.com/s/files/1/0172/4672/files/smiley-cash-soap-yellow.png?v=1791990471',
  'slimes': 'https://cdn.shopify.com/s/files/1/0172/4672/products/Layer_35_ef01ef7d-73e0-4d37-a605-8654801d6d6c.png?v=1571262743',
  'cash-slimes-a-cash-surprise-in-every-jar-of-slime': 'https://cdn.shopify.com/s/files/1/0172/4672/products/Layer_35_ef01ef7d-73e0-4d37-a605-8654801d6d6c.png?v=1571262743',
  'cash-cereal-slimes': 'https://cdn.shopify.com/s/files/1/0172/4672/files/PNK_CSH_20241008_145904.jpg?v=1729153841',
  'jewelry-cereal-slimes': 'https://cdn.shopify.com/s/files/1/0172/4672/files/PRPL_JWL_20241008_145904_5248c64a-a270-477b-ac35-0cceb71b6d39.jpg?v=1729155109',
  'candy': '/assets/ilovesurprises/categories/cash_candy.jpg',
  'cash-candy': '/assets/ilovesurprises/categories/cash_candy.jpg',
  'cash candy': '/assets/ilovesurprises/categories/cash_candy.jpg',
  'jewelry-candy': '/assets/ilovesurprises/categories/jewelry_candy.jpg',
  'jewellery-candy': '/assets/ilovesurprises/categories/jewelry_candy.jpg',
  'jewelry candy': '/assets/ilovesurprises/categories/jewelry_candy.jpg',
  'jewellery candy': '/assets/ilovesurprises/categories/jewelry_candy.jpg',
  'chocolates': '/assets/ilovesurprises/categories/chocolates.jpg',
  'cash-chocolates': '/assets/ilovesurprises/categories/chocolates.jpg',
  'jewelry-chocolates': 'https://cdn.shopify.com/s/files/1/0172/4672/products/26_Mockup_Jewelry_JewelryCandles_3bd059d9-6d69-46c1-a27f-c03042776d34.jpg?v=1588100976',
  'greeting-cards': 'https://cdn.shopify.com/s/files/1/0172/4672/products/48_Mockup_JC_d27dd6e1-8437-426c-bcc5-b28da222240b.jpg?v=1666166012',
  'funny-cash-greeting-cards': 'https://cdn.shopify.com/s/files/1/0172/4672/products/48_Mockup_JC_d27dd6e1-8437-426c-bcc5-b28da222240b.jpg?v=1666166012',
  'jewelry-greeting-cards-1': 'https://cdn.shopify.com/s/files/1/0172/4672/products/Layer_9_aad6fec7-deb3-46a6-93a8-6d90365c6f47.jpg?v=1571262752',
  'jewelry': 'https://cdn.shopify.com/s/files/1/0172/4672/products/Layer_31112.png?v=1571262698',
  'jewelry-surprise-mystery-boxes': 'https://cdn.shopify.com/s/files/1/0172/4672/products/Layer_31112.png?v=1571262698',
  'christmas-candles-1': 'https://cdn.shopify.com/s/files/1/0172/4672/products/1_Mockup_Jewelry_Jewelry_Candles_9c1f97ea-399f-403a-ae64-3f3afc816a87.jpg?v=1573149158',
  'christmas-candles': 'https://cdn.shopify.com/s/files/1/0172/4672/products/1_Mockup_Jewelry_Jewelry_Candles_9c1f97ea-399f-403a-ae64-3f3afc816a87.jpg?v=1573149158',
  'zodiac-cash-money-candles': '/assets/ilovesurprises/categories/AQUARIUSZODIACCANDLE.webp',
};

/**
 * Get verified fallback image for a category slug or name.
 */
export function getCategoryFallback(key?: string): string {
  if (!key) return FALLBACK_PRIMARY_IMAGE;
  const clean = key.toLowerCase().trim();
  if (CATEGORY_IMAGE_FALLBACKS[clean]) return CATEGORY_IMAGE_FALLBACKS[clean];

  // Semantic category match
  if (clean.includes('melt') || clean.includes('wax')) {
    return '/assets/ilovesurprises/categories/Cat-2_Figurines_JWL_wax_melts.jpg';
  }
  if (clean.includes('bath') || clean.includes('bomb') || clean.includes('scrub') || clean.includes('salt')) {
    return '/assets/ilovesurprises/categories/Heartfelt-Hugs.jpg';
  }
  if (clean.includes('soap')) {
    return '/assets/ilovesurprises/categories/goats_milk_soaps.jpg';
  }
  if (clean.includes('slime')) {
    return 'https://cdn.shopify.com/s/files/1/0172/4672/products/Layer_35_ef01ef7d-73e0-4d37-a605-8654801d6d6c.png?v=1571262743';
  }
  if (clean.includes('candy') || clean.includes('sweet')) {
    if (clean.includes('jewelry') || clean.includes('jewellery')) {
      return '/assets/ilovesurprises/categories/jewelry_candy.jpg';
    }
    return '/assets/ilovesurprises/categories/cash_candy.jpg';
  }
  if (clean.includes('choc')) {
    return '/assets/ilovesurprises/categories/chocolates.jpg';
  }
  if (clean.includes('card')) {
    return 'https://cdn.shopify.com/s/files/1/0172/4672/products/48_Mockup_JC_d27dd6e1-8437-426c-bcc5-b28da222240b.jpg?v=1666166012';
  }
  if (clean.includes('box') || clean === 'jewelry') {
    return 'https://cdn.shopify.com/s/files/1/0172/4672/products/Layer_31112.png?v=1571262698';
  }
  if (clean.includes('christmas')) {
    return 'https://cdn.shopify.com/s/files/1/0172/4672/products/1_Mockup_Jewelry_Jewelry_Candles_9c1f97ea-399f-403a-ae64-3f3afc816a87.jpg?v=1573149158';
  }
  if (clean.includes('zodiac') || clean.includes('astrology') || clean.includes('horoscope')) {
    return '/assets/ilovesurprises/categories/AQUARIUSZODIACCANDLE.webp';
  }

  return FALLBACK_PRIMARY_IMAGE;
}

/**
 * Bulletproof error event handler for <img> elements.
 * Multi-tier: tries category/specific fallback -> primary mockup -> inline SVG data URI.
 * Never causes infinite loops.
 */
export function handleImageErrorSafely(
  e: React.SyntheticEvent<HTMLImageElement>,
  preferredFallback?: string
) {
  const img = e.currentTarget;
  const currentSrc = img.src;

  const targetFallback = preferredFallback || FALLBACK_PRIMARY_IMAGE;

  // If haven't tried preferred fallback, try it
  if (!currentSrc.includes(targetFallback)) {
    img.src = targetFallback;
    return;
  }

  // If already tried preferred fallback, try universal primary mockup
  if (!currentSrc.includes(FALLBACK_PRIMARY_IMAGE)) {
    img.src = FALLBACK_PRIMARY_IMAGE;
    return;
  }

  // Final tier: self-contained SVG data URI that cannot fail over network
  img.src = FALLBACK_SVG_DATA_URI;
  img.onerror = null; // Prevent any further triggers
}
