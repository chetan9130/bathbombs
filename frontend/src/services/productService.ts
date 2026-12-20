import { PRODUCT_IMAGE_UNAVAILABLE } from '../utils/imageUtils';
import { apiClient } from './apiClient';
import type { Product, SurpriseType, Collection, ProductVariant, ProductOption } from '../types';
import { categoriesData } from '../data/categories';
import {
  deduplicateProducts,
  rankProductsBySearch,
  sortProductsForDisplay,
} from '../utils/productUtils';
import { getApprovedCollectionMeta } from '../data/approvedCollectionsData';
import { seedProductCache, getProductFromQueryCache } from '../lib/queryClient';
import { getJewelryCandlePrimaryImage } from '../data/jewelryCandlesImages';
import { getCashCandlePrimaryImage } from '../data/cashCandlesImages';
import { productsData } from '../data/products';
import { APPROVED_PRODUCTS_MAP } from '../data/approvedProductsData';

/**
 * Authoritative production Supabase catalog query columns (retained for backward compatibility).
 */
export const CARD_SELECT_COLUMNS =
  'product_id, handle, title, body_html, total_inventory_qty, category_name, product_variants(variant_id, price, compare_at_price, sku, option1_name, option1_value, option2_name, option2_value, option3_name, option3_value), product_images(image_url, position, alt_text)';

/**
 * In-memory LRU/TTL Query Cache to deliver instant (< 5ms) responses on repeated queries,
 * tab switching, pagination back-and-forth, and filter toggles.
 */
interface QueryCacheEntry {
  result: any;
  timestamp: number;
}
const queryCache = new Map<string, QueryCacheEntry>();
const QUERY_CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes fresh

/**
 * Multi-layer storage cache helpers for instant (< 5ms) restores on page reload, navigation, and browser restarts.
 */
const SESSION_CACHE_PREFIX = 'ils_prod_qcache_v32_';
const LOCAL_STORAGE_PREFIX = 'ils_prod_store_v32_';
const SOAP_CATALOG_PRODUCTS = productsData.filter(
  (product) => product.category?.trim().toLowerCase() === 'soaps'
);

// Older API deployments may return their four demo records on a catalog outage.
const demoProductIds = new Set([
  'prod-halloween-bath-bomb-01', 'prod-christmas-x-02',
  'prod-cash-candles-03', 'prod-zodiac-cash-04',
]);

function checkCatalogResponse(rows: { id?: string }[]): void {
  if (rows.length && rows.every(row => row.id && demoProductIds.has(row.id))) {
    throw new Error('The live product catalog is unavailable.');
  }
}

/**
 * Collections whose page title, description and product list are loaded directly from the
 * database (GET /api/products/collection/:slug). Add more canonical handles here to switch them over.
 */
const DB_DRIVEN_COLLECTIONS = new Set<string>(['cash-money-candles', 'cash-candles']);

function getLocalCache<T>(key: string, maxAgeMs = 24 * 60 * 60 * 1000): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.timestamp === 'number' && Date.now() - parsed.timestamp < maxAgeMs) {
      return parsed.data as T;
    }
  } catch {
    // ignore
  }
  return null;
}

function setLocalCache<T>(key: string, data: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(
      LOCAL_STORAGE_PREFIX + key,
      JSON.stringify({
        data,
        timestamp: Date.now(),
      })
    );
  } catch {
    // ignore quota errors
  }
}

function getSessionCache<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(SESSION_CACHE_PREFIX + key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.timestamp === 'number' && Date.now() - parsed.timestamp < QUERY_CACHE_TTL_MS) {
        return parsed.data as T;
      }
    }
  } catch {
    // ignore
  }
  // Seamless fallback to persistent localStorage across tab closes / reopens
  return getLocalCache<T>(key, QUERY_CACHE_TTL_MS);
}

function setSessionCache<T>(key: string, data: T): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(
      SESSION_CACHE_PREFIX + key,
      JSON.stringify({
        data,
        timestamp: Date.now(),
      })
    );
  } catch {
    // ignore quota errors
  }
  // Keep persistent store warm in parallel
  setLocalCache(key, data);
}

function getLocalProduct(key: string): Product | null {
  return getLocalCache<Product>(key, 24 * 60 * 60 * 1000);
}

function setLocalProduct(key: string, data: Product): void {
  setLocalCache(key, data);
}

/**
 * In-flight request deduplication maps to prevent duplicate concurrent queries
 * from hitting the network when multiple components mount simultaneously.
 */
const inFlightCollectionRequests = new Map<string, Promise<any>>();
const inFlightProductListRequests = new Map<string, Promise<any>>();

/**
 * Signature collection images mapping for authentic fallback category artwork.
 */
export const SIGNATURE_COLLECTION_IMAGES: Record<string, string> = {
  // Christmas
  'christmas-candles-1': 'https://cdn.shopify.com/s/files/1/0172/4672/products/1_Mockup_Jewelry_Jewelry_Candles_9c1f97ea-399f-403a-ae64-3f3afc816a87.jpg?v=1573149158',
  'christmas-candles': 'https://cdn.shopify.com/s/files/1/0172/4672/products/1_Mockup_Jewelry_Jewelry_Candles_9c1f97ea-399f-403a-ae64-3f3afc816a87.jpg?v=1573149158',
  'christmas': 'https://cdn.shopify.com/s/files/1/0172/4672/products/1_Mockup_Jewelry_Jewelry_Candles_9c1f97ea-399f-403a-ae64-3f3afc816a87.jpg?v=1573149158',
  'halloween': 'https://cdn.shopify.com/s/files/1/0172/4672/products/4_Mockup_Jewelry_JewelryCandles_37b9e8df-fc51-4b27-9db3-6236ee9d84b6.jpg?v=1602742369',

  // Candles
  'candles': 'https://cdn.shopify.com/s/files/1/0172/4672/files/fresh-cut-roses-jewelry-candle-two-flames.png?v=1791140724',
  'cash-candles': '/assets/ilovesurprises/cash-money-candles-new/02-bahama-mama-cash-money-candle.webp',
  'cash-money-candles': '/assets/ilovesurprises/cash-money-candles-new/01-birthday-cake-cash-money-candle.webp',
  'zodiac-cash-money-candles': '/assets/ilovesurprises/categories/AQUARIUSZODIACCANDLE.webp',
  'cereal-candles-cereal-cash-candles': 'https://cdn.shopify.com/s/files/1/0172/4672/files/CSH_092724_Cereal-Bowl-Candles.jpg?v=1727447704',
  'jewelry-cereal-candles': 'https://cdn.shopify.com/s/files/1/0172/4672/files/spa_jewelry_cereal_bowl_candle.jpg?v=1727454985',
  'jewelry-candles': 'https://cdn.shopify.com/s/files/1/0172/4672/files/fresh-cut-roses-jewelry-candle-two-flames.png?v=1791140724',
  'astrology-birthdate-cash-candles': 'https://cdn.shopify.com/s/files/1/0172/4672/products/1_Mockup_JC_eaf24020-2825-4679-a1db-be1c36d6139d.jpg?v=1668105406',
  'military-cash-candles': 'https://cdn.shopify.com/s/files/1/0172/4672/products/1_Mockup_Jewelry_JewelryCandles_09849902-db0e-4228-8e0c-54b5415746b3.jpg?v=1644934421',
  'cash-coffee-candles-coffee-mug-candles': 'https://cdn.shopify.com/s/files/1/0172/4672/files/18_Mockup_JC_af97ffd1-196d-4e5b-b1e6-887e74218266.jpg?v=1727649924',
  'funny-candle': 'https://cdn.shopify.com/s/files/1/0172/4672/products/75_Mockup_Jewelry_JewelryCandles_5d4a6586-9d1d-4450-b124-9fc8b2770291.jpg?v=1655831614',
  'soda-pop-candles-soda-candles-soda-cash-candles-soda-money-candles': 'https://cdn.shopify.com/s/files/1/0172/4672/files/DrPepper_CSH_Sodapop-CND_JC.jpg?v=1706056899',
  'wine-bottle-cash-candles': 'https://cdn.shopify.com/s/files/1/0172/4672/files/19_Mockup_JC_a6f47ad6-d0d1-40af-94bf-98bb862f8e46.jpg?v=1706327826',
  'cash-anime-candles': 'https://cdn.shopify.com/s/files/1/0172/4672/products/10_Mockup_Jewelry_JewelryCandles_e7df548c-3142-457f-a401-200681ffb061.jpg?v=1649138122',
  'foodie-jewelry-candles-jewelry-candles-for-foodies': 'https://cdn.shopify.com/s/files/1/0172/4672/files/20_0053e5b0-26f2-4d19-bb62-1584c14c88ff.png?v=1686496704',

  // Wax Melts
  'wax-melts': 'https://cdn.shopify.com/s/files/1/0172/4672/products/Layer_18127.jpg?v=1571262735',
  'cash-wax-melts': 'https://cdn.shopify.com/s/files/1/0172/4672/products/Layer_18127.jpg?v=1571262735',
  'cash-wax-melt': 'https://cdn.shopify.com/s/files/1/0172/4672/products/Layer_18127.jpg?v=1571262735',
  'giant-jewelry-wax-melts': 'https://cdn.shopify.com/s/files/1/0172/4672/files/Dog_Figurines_JWL_wax_melts.jpg?v=1755479929',
  'cash-figurine-wax-melts': 'https://cdn.shopify.com/s/files/1/0172/4672/files/Cat-2_Figurines_JWL_wax_melts.jpg',
  'cash-wax-melt-surprise-bundles': 'https://cdn.shopify.com/s/files/1/0172/4672/files/Best-Friends.jpg?v=1764979081',
  'cash-surprise-bear-and-cash-wax-melt-bundles': 'https://cdn.shopify.com/s/files/1/0172/4672/files/Bearer-of-Treasure-Collection.jpg',
  'cereal-bowl-cash-wax-melts-cereal-bowl-melts': 'https://cdn.shopify.com/s/files/1/0172/4672/files/WHT_093024_Cereal-Bowl-Melts.jpg?v=1727828264',
  'cereal-bowl-wax-melts': 'https://cdn.shopify.com/s/files/1/0172/4672/files/WHT_093024_Cereal-Bowl-Melts.jpg?v=1727828264',
  'cereal-bowl-jewelry-wax-melts': 'https://cdn.shopify.com/s/files/1/0172/4672/files/WHT_093024_Cereal-Bowl-Melts_7bcf38ab-afd5-4637-9bc9-7fbf00de99b7.jpg?v=1727915087',
  'happy-birthday-cash-wax-melts': 'https://cdn.shopify.com/s/files/1/0172/4672/products/Layer_849_1ce743b6-b76b-45b2-b139-265667e6a205.png?v=1571263455',
  'jewelry-wax-melts': 'https://cdn.shopify.com/s/files/1/0172/4672/products/Layer_889.png?v=1571263480',

  // Bath & Body
  'bath-bombs': 'https://cdn.shopify.com/s/files/1/0172/4672/products/Layer_28_a9e2c333-4c07-4ce9-9c44-22ff2e71e08a.png?v=1571262689',
  'cash-bath-bombs': 'https://cdn.shopify.com/s/files/1/0172/4672/products/Layer_811_b44ca3df-9b22-4c49-a6b9-45cab99a0be9.png?v=1571262693',
  'rose-cash-surprise-bear-jumbo-cash-bath-bomb-collection': 'https://cdn.shopify.com/s/files/1/0172/4672/files/25_Mockup_JC_483ec6ef-23ab-4d13-8f9b-42bc9a61e2e3.jpg?v=1771903416',
  'astrology-cash-bath-bombs': 'https://cdn.shopify.com/s/files/1/0172/4672/products/2_Mockup_Jewelry_Jewelry_Candles_110ba72c-77da-4c87-8f55-c2f80d5b4ca4.jpg?v=1659255220',
  'cash-bath-bombs-bundles': 'https://cdn.shopify.com/s/files/1/0172/4672/products/8_Mockup_Jewelry_JewelryCandles_974252ae-1261-4dbe-982e-d9777a6b2fa8.jpg?v=1658585742',
  'jewelry-bath-bombs': 'https://cdn.shopify.com/s/files/1/0172/4672/products/Layer_28_a9e2c333-4c07-4ce9-9c44-22ff2e71e08a.png?v=1571262689',
  'sugar-scrubs': 'https://cdn.shopify.com/s/files/1/0172/4672/products/Strawbz_5f073266-de19-4d30-88a6-89fa7fe330f5.png?v=1571262772',
  'jewelry-sugar-scrubs-1': 'https://cdn.shopify.com/s/files/1/0172/4672/products/Layer_28_b19ab2d3-d18c-46ef-93ad-7d4a505aafc5.png?v=1571262887',
  'money-bath-salts': 'https://cdn.shopify.com/s/files/1/0172/4672/files/16_Mockup_JC.jpg?v=1727365697',

  // Soaps
  'soaps': 'https://cdn.shopify.com/s/files/1/0172/4672/files/birthday_cake_goat_milk_soap.jpg?v=1765676460',
  'soap': 'https://cdn.shopify.com/s/files/1/0172/4672/files/birthday_cake_goat_milk_soap.jpg?v=1765676460',
  'money-soaps': 'https://cdn.shopify.com/s/files/1/0172/4672/files/birthday_cake_goat_milk_soap.jpg?v=1765676460',
  'smiley-cash-soaps': 'https://cdn.shopify.com/s/files/1/0172/4672/files/smiley-cash-soap-yellow.png?v=1791990471',

  // Slimes
  'slimes': 'https://cdn.shopify.com/s/files/1/0172/4672/products/Layer_35_ef01ef7d-73e0-4d37-a605-8654801d6d6c.png?v=1571262743',
  'cash-slimes-a-cash-surprise-in-every-jar-of-slime': 'https://cdn.shopify.com/s/files/1/0172/4672/products/Layer_35_ef01ef7d-73e0-4d37-a605-8654801d6d6c.png?v=1571262743',
  'cash-cereal-slimes': 'https://cdn.shopify.com/s/files/1/0172/4672/files/PNK_CSH_20241008_145904.jpg?v=1729153841',
  'jewelry-cereal-slimes': 'https://cdn.shopify.com/s/files/1/0172/4672/files/PRPL_JWL_20241008_145904_5248c64a-a270-477b-ac35-0cceb71b6d39.jpg?v=1729155109',
  'astrology-cash-slimes': 'https://cdn.shopify.com/s/files/1/0172/4672/files/1_4f484440-aaed-4158-8f0d-c571dab75bea.png?v=1688477631',
  'jewelry-slimes-a-jewelry-surprise-in-every-jar-of-slime': 'https://cdn.shopify.com/s/files/1/0172/4672/products/Layer_4_d788fddc-1d27-4110-805e-8ec512991c7d.png?v=1571262733',

  // Candy & Chocolates
  'candy': 'https://cdn.shopify.com/s/files/1/0172/4672/products/1_Mockup_Jewelry_JewelryCandles_679e70ba-0fbe-4c57-8a01-cbe255d59f78.jpg?v=1587893785',
  'cash-candy': 'https://cdn.shopify.com/s/files/1/0172/4672/products/6_Mockup_Jewelry_JewelryCandles_53ca8ed3-5b62-4776-9e49-c61749367860.jpg?v=1588145487',
  'jewelry-candy': 'https://cdn.shopify.com/s/files/1/0172/4672/products/1_Mockup_Jewelry_JewelryCandles_679e70ba-0fbe-4c57-8a01-cbe255d59f78.jpg?v=1587893785',
  'jewellery-candy': 'https://cdn.shopify.com/s/files/1/0172/4672/products/1_Mockup_Jewelry_JewelryCandles_679e70ba-0fbe-4c57-8a01-cbe255d59f78.jpg?v=1587893785',
  'chocolates': 'https://cdn.shopify.com/s/files/1/0172/4672/products/26_Mockup_Jewelry_JewelryCandles_3bd059d9-6d69-46c1-a27f-c03042776d34.jpg?v=1588100976',
  'cash-chocolates': 'https://cdn.shopify.com/s/files/1/0172/4672/products/6_Mockup_Jewelry_JewelryCandles_6ebd30a4-bef8-470d-86f4-e54b855546f8.jpg?v=1588102297',
  'jewelry-chocolates': 'https://cdn.shopify.com/s/files/1/0172/4672/products/26_Mockup_Jewelry_JewelryCandles_3bd059d9-6d69-46c1-a27f-c03042776d34.jpg?v=1588100976',

  // Greeting Cards
  'greeting-cards': 'https://cdn.shopify.com/s/files/1/0172/4672/products/48_Mockup_JC_d27dd6e1-8437-426c-bcc5-b28da222240b.jpg?v=1666166012',
  'funny-cash-greeting-cards': 'https://cdn.shopify.com/s/files/1/0172/4672/products/48_Mockup_JC_d27dd6e1-8437-426c-bcc5-b28da222240b.jpg?v=1666166012',
  'jewelry-greeting-cards-1': 'https://cdn.shopify.com/s/files/1/0172/4672/products/Layer_9_aad6fec7-deb3-46a6-93a8-6d90365c6f47.jpg?v=1571262752',

  // Jewelry & Mystery Boxes
  'jewelry': 'https://cdn.shopify.com/s/files/1/0172/4672/products/Layer_31112.png?v=1571262698',
  'jewelry-surprise-mystery-boxes': 'https://cdn.shopify.com/s/files/1/0172/4672/products/Layer_31112.png?v=1571262698',
};

/**
 * Returns an authentic category-appropriate fallback image so that non-candle
 * items (wax melts, bath bombs, soaps, candy, slimes, etc.) NEVER fall back to candle images.
 */
export function getCategoryDefaultImage(categoryOrHandle?: string | null): string {
  if (!categoryOrHandle) return '/assets/ilovesurprises/categories/BDayCake.webp';
  const val = categoryOrHandle.toLowerCase().trim();

  // Wax Melts
  if (val.includes('melt') || val.includes('wax')) {
    return '/assets/ilovesurprises/categories/Cat-2_Figurines_JWL_wax_melts.jpg';
  }
  // Bath & Body / Bath Bombs / Scrubs
  if (val.includes('bath') || val.includes('bomb') || val.includes('scrub') || val.includes('salt')) {
    return '/assets/ilovesurprises/categories/Heartfelt-Hugs.jpg';
  }
  // Soaps
  if (val.includes('soap')) {
    return '/assets/ilovesurprises/categories/goats_milk_soaps.jpg';
  }
  // Slimes
  if (val.includes('slime')) {
    return 'https://cdn.shopify.com/s/files/1/0172/4672/products/Layer_35_ef01ef7d-73e0-4d37-a605-8654801d6d6c.png?v=1571262743';
  }
  // Candy
  if (val.includes('candy') || val.includes('sweet')) {
    if (val.includes('jewelry') || val.includes('jewellery')) {
      return '/assets/ilovesurprises/categories/jewelry_candy.jpg';
    }
    return '/assets/ilovesurprises/categories/cash_candy.jpg';
  }
  // Chocolates
  if (val.includes('choc')) {
    return '/assets/ilovesurprises/categories/chocolates.jpg';
  }
  // Cards
  if (val.includes('card')) {
    return 'https://cdn.shopify.com/s/files/1/0172/4672/products/48_Mockup_JC_d27dd6e1-8437-426c-bcc5-b28da222240b.jpg?v=1666166012';
  }
  // Jewelry / Mystery Box
  if (val.includes('box') || val === 'jewelry') {
    return 'https://cdn.shopify.com/s/files/1/0172/4672/products/Layer_31112.png?v=1571262698';
  }
  // Christmas
  if (val.includes('christmas')) {
    return 'https://cdn.shopify.com/s/files/1/0172/4672/products/1_Mockup_Jewelry_Jewelry_Candles_9c1f97ea-399f-403a-ae64-3f3afc816a87.jpg?v=1573149158';
  }
  // Zodiac
  if (val.includes('zodiac') || val.includes('astrology') || val.includes('horoscope')) {
    return '/assets/ilovesurprises/categories/AQUARIUSZODIACCANDLE.webp';
  }
  // Cash candles
  if (val.includes('cash') && val.includes('candle')) {
    return '/assets/ilovesurprises/categories/cash_money_candles.jpg';
  }
  // Jewelry candles
  if (val.includes('jewelry') && val.includes('candle')) {
    return 'https://cdn.shopify.com/s/files/1/0172/4672/files/fresh-cut-roses-jewelry-candle-two-flames.png?v=1791140724';
  }

  return '/assets/ilovesurprises/categories/BDayCake.webp';
}

export const ZODIAC_SCENT_OPTIONS = [
  'BIRTHDAY CAKE',
  'BAHAMA MAMA (TROPICAL)',
  'BAKED APPLE PIE',
  'BLACK RASPBERRY VANILLA',
  'AMAZON RAINFOREST (BASIL SAGE AND MINT)',
  'CALMING LAVENDER',
  'CINNAMON APPLE',
  'BLUEBERRY MUFFIN',
  'CINNAMON BUN',
  'CHOCOLATE CHIP COOKIES',
  'COTTON CANDY',
  'ALOHA! (TROPICAL)',
  'LAVENDER VANILLA',
  'BEDTIME SPA',
  'FRESH LINEN',
  'FRESH CUT ROSES',
  'FRENCH VANILLA',
  'COZY CABIN',
  'STRAWBERRY FIELDS',
  'APPLE MANGO MARTINI',
  'JAMAICAN ME CRAZY!',
  'BOMBSHELL (INSPIRED BY VS)',
  'FRESH BAKED SUGAR COOKIES',
  'HONEYSUCKLE',
  'SWEET PEA',
  'BETTER THAN SEX (CHOCOLATE)',
];

/**
 * In-memory single product cache by slug & ID for instant product details navigation.
 */
const productSlugCache = new Map<string, Product>();

let unifiedCatalogCache: Product[] | null = null;

const ADMIN_COLLECTIONS_OVERRIDE_KEY = 'ils_admin_collections_override_v1';
const ADMIN_COLLECTIONS_DELETED_KEY = 'ils_admin_collections_deleted_v1';
const ADMIN_COLLECTION_PRODUCTS_SYNC_KEY = 'ils_admin_collection_products_v1';
const ADMIN_PRODUCT_MUTATIONS_KEY = 'ils_admin_product_mutations_v1';

interface AdminProductMutationState {
  updated: Record<string, any>;
  deleted: string[];
}

function getAdminProductMutations(): AdminProductMutationState {
  if (typeof window === 'undefined') return { updated: {}, deleted: [] };
  try {
    const raw = localStorage.getItem(ADMIN_PRODUCT_MUTATIONS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        updated: parsed?.updated && typeof parsed.updated === 'object' ? parsed.updated : {},
        deleted: Array.isArray(parsed?.deleted) ? parsed.deleted : [],
      };
    }
  } catch {
    // ignore storage errors
  }
  return { updated: {}, deleted: [] };
}

export function applyAdminProductMutation(product: Product | null): Product | null {
  if (!product) return null;
  const { updated, deleted } = getAdminProductMutations();
  const idLower = (product.id || '').toLowerCase().trim();
  const slugLower = (product.slug || '').toLowerCase().trim();

  if (deleted.length > 0) {
    const deletedSet = new Set(deleted.map((d) => String(d).toLowerCase().trim()));
    if ((idLower && deletedSet.has(idLower)) || (slugLower && deletedSet.has(slugLower))) {
      return null;
    }
  }

  const mutation =
    updated[product.id] ||
    (product.slug ? updated[product.slug] : undefined) ||
    Object.entries(updated).find(
      ([k, v]) =>
        k.toLowerCase() === idLower ||
        (slugLower && k.toLowerCase() === slugLower) ||
        (v?.slug && String(v.slug).toLowerCase() === slugLower)
    )?.[1];

  if (!mutation) return product;

  if (mutation.status && ['draft', 'archived'].includes(String(mutation.status).toLowerCase())) {
    return null;
  }

  const nextStock = mutation.stock !== undefined ? Number(mutation.stock) : product.stock;
  return {
    ...product,
    name: mutation.name !== undefined ? String(mutation.name) : product.name,
    price: mutation.price !== undefined ? Number(mutation.price) : product.price,
    originalPrice:
      mutation.originalPrice !== undefined ? Number(mutation.originalPrice) : product.originalPrice,
    description:
      mutation.description !== undefined ? String(mutation.description) : product.description,
    image: mutation.image ? String(mutation.image) : product.image,
    images: Array.isArray(mutation.images) && mutation.images.length > 0 ? mutation.images : product.images,
    category: mutation.category ? String(mutation.category) : product.category,
    sku: mutation.sku !== undefined ? String(mutation.sku) : product.sku,
    stock: nextStock,
    inStock: nextStock !== undefined ? nextStock > 0 : product.inStock,
    isBestSeller:
      mutation.isBestSeller !== undefined ? Boolean(mutation.isBestSeller) : product.isBestSeller,
    surpriseType: mutation.surpriseType || product.surpriseType,
    surpriseValue:
      mutation.surpriseValue !== undefined
        ? String(mutation.surpriseValue)
        : product.surpriseValue,
    options: Array.isArray(mutation.options) ? mutation.options : product.options,
  };
}

function getAdminCollectionOverride(handleOrId: string): {
  override: any | null;
  isDeleted: boolean;
} {
  if (typeof window === 'undefined' || !handleOrId) {
    return { override: null, isDeleted: false };
  }
  const clean = handleOrId.toLowerCase().trim();
  const cleanNoPrefix = clean.replace(/^cat-/, '');
  try {
    const delRaw = localStorage.getItem(ADMIN_COLLECTIONS_DELETED_KEY);
    if (delRaw) {
      const deleted: string[] = JSON.parse(delRaw);
      if (
        Array.isArray(deleted) &&
        deleted.some((d) => {
          const dl = String(d).toLowerCase().trim();
          return dl === clean || dl === cleanNoPrefix || dl === `cat-${cleanNoPrefix}`;
        })
      ) {
        return { override: null, isDeleted: true };
      }
    }

    const raw = localStorage.getItem(ADMIN_COLLECTIONS_OVERRIDE_KEY);
    if (raw) {
      const list: any[] = JSON.parse(raw);
      if (Array.isArray(list)) {
        const found = list.find((c) => {
          const idL = String(c.id || '').toLowerCase().trim();
          const slugL = String(c.slug || '').toLowerCase().trim();
          const nameL = String(c.name || '').toLowerCase().trim();
          return (
            idL === clean ||
            idL === `cat-${cleanNoPrefix}` ||
            slugL === clean ||
            slugL === cleanNoPrefix ||
            (cleanNoPrefix === 'soaps' && slugL === 'soap') ||
            (cleanNoPrefix === 'soap' && slugL === 'soaps') ||
            nameL === clean
          );
        });
        if (found) return { override: found, isDeleted: false };
      }
    }
  } catch {
    // ignore storage errors
  }
  return { override: null, isDeleted: false };
}

function applyAdminCollectionHandlesSync(baseHandles: string[], collectionKeys: string[]): string[] {
  if (typeof window === 'undefined') return baseHandles;
  const { deleted } = getAdminProductMutations();
  const deletedSet = new Set(deleted.map((d) => String(d).toLowerCase().trim()));

  let addedList: string[] = [];
  const removedSet = new Set<string>(deletedSet);

  try {
    const raw = localStorage.getItem(ADMIN_COLLECTION_PRODUCTS_SYNC_KEY);
    if (raw) {
      const map: Record<string, { added?: string[]; removed?: string[] }> = JSON.parse(raw);
      if (map && typeof map === 'object') {
        const candidateKeys = Array.from(
          new Set(
            collectionKeys
              .filter(Boolean)
              .flatMap((k) => {
                const cl = k.toLowerCase().trim();
                const noCat = cl.replace(/^cat-/, '');
                return [
                  cl,
                  noCat,
                  `cat-${noCat}`,
                  noCat === 'money-soaps' ? 'soap' : '',
                  noCat === 'soaps' ? 'soap' : '',
                ];
              })
              .filter(Boolean)
          )
        );
        for (const k of candidateKeys) {
          const entry = map[k];
          if (entry) {
            if (Array.isArray(entry.removed)) {
              entry.removed.forEach((r) => removedSet.add(String(r).toLowerCase().trim()));
            }
            if (Array.isArray(entry.added)) {
              addedList.push(...entry.added);
            }
          }
        }
      }
    }
  } catch {
    // ignore storage errors
  }

  if (addedList.length === 0 && removedSet.size === 0) {
    return baseHandles;
  }

  const filtered = baseHandles.filter((h) => {
    const hl = String(h).toLowerCase().trim();
    if (removedSet.has(hl) || removedSet.has(`prod_${hl}`)) return false;
    const prod = productsData.find(
      (p) => p.slug?.toLowerCase() === hl || p.id?.toLowerCase() === hl
    );
    if (prod && (removedSet.has(prod.id.toLowerCase()) || removedSet.has(prod.slug.toLowerCase()))) {
      return false;
    }
    return true;
  });

  if (addedList.length === 0) return filtered;

  const existingSet = new Set(filtered.map((h) => h.toLowerCase().trim()));
  const toPrepend: string[] = [];
  for (const a of addedList) {
    const al = String(a).toLowerCase().trim();
    if (!al || removedSet.has(al) || existingSet.has(al)) continue;
    existingSet.add(al);
    toPrepend.push(a);
  }

  return [...toPrepend, ...filtered];
}

/**
 * Authoritative Unified Catalog backed by authentic productsData and live Admin Panel mutations.
 */
export function getUnifiedCatalog(): Product[] {
  const { updated, deleted } = getAdminProductMutations();
  if (Object.keys(updated).length === 0 && deleted.length === 0) {
    return productsData;
  }
  const mutated: Product[] = [];
  const seenIds = new Set<string>();
  const seenSlugs = new Set<string>();

  for (const p of productsData) {
    const next = applyAdminProductMutation(p);
    if (next) {
      mutated.push(next);
      if (next.id) seenIds.add(next.id.toLowerCase());
      if (next.slug) seenSlugs.add(next.slug.toLowerCase());
    }
  }

  // Append newly created admin products not in static productsData
  for (const [key, item] of Object.entries(updated)) {
    if (!item || typeof item !== 'object' || !item.name) continue;
    if (item.status && ['draft', 'archived'].includes(String(item.status).toLowerCase())) continue;
    const id = String(item.id || key);
    const slug = String(item.slug || id)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    if (seenIds.has(id.toLowerCase()) || seenSlugs.has(slug.toLowerCase())) continue;
    seenIds.add(id.toLowerCase());
    seenSlugs.add(slug.toLowerCase());
    mutated.unshift({
      id,
      slug,
      name: String(item.name),
      price: Number(item.price) || 29.99,
      originalPrice: item.originalPrice ? Number(item.originalPrice) : undefined,
      image: item.image || '/assets/ilovesurprises/categories/cash_candles.jpg',
      images: Array.isArray(item.images) ? item.images : undefined,
      category: item.category || 'Candles',
      surpriseType: item.surpriseType || 'cash',
      surpriseValue: item.surpriseValue ? String(item.surpriseValue) : 'Real Cash inside up to $2,500',
      rating: Number(item.rating) || 4.9,
      reviewCount: Number(item.reviewCount) || 24,
      inStock: item.stock !== undefined ? Number(item.stock) > 0 : true,
      stock: item.stock !== undefined ? Number(item.stock) : 50,
      isBestSeller: Boolean(item.isBestSeller),
      description: item.description || `Handcrafted ${item.name} with guaranteed surprise inside.`,
      sku: item.sku,
      options: item.options,
    });
  }

  return mutated;
}

export function normalizeProductCategory(p: Product): Product {
  if (!p) return p;
  const catLower = (p.category || '').toLowerCase();
  const nameLower = (p.name || '').toLowerCase();
  const slugLower = (p.slug || '').toLowerCase();
  const badgeLower = (p.badge || '').toLowerCase();

  const isJewelryCandle =
    catLower === 'jewelry candles' ||
    badgeLower === 'jewelry candles' ||
    nameLower.includes('jewelry candle') ||
    nameLower.includes('jewelry-candle') ||
    slugLower.includes('jewelry-candle') ||
    (catLower === 'jewelry' && (nameLower.includes('candle') || slugLower.includes('candle')));

  if (isJewelryCandle) {
    p.category = 'Jewelry Candles';
    if (!p.badge || p.badge.toUpperCase() === 'CANDLES' || p.badge.toLowerCase().includes('collection') || p.badge.toLowerCase().includes('store')) {
      p.badge = p.isBestSeller ? 'BESTSELLER' : 'JEWELRY CANDLES';
    }
  }

  // Respect authentic database prices; normalize legacy $45.99 to $44.99
  if (typeof p.price === 'number' && !isNaN(p.price) && p.price > 0 && p.price !== 28.99) {
    if (p.price === 45.99) {
      p.price = 44.99;
    }
  } else {
    p.price = resolveFounderCategoryPrice(p.name, p.category, 0);
  }

  // Always upgrade to new studio photo when mapped for Jewelry Candles or Cash Money Candles
  const newPhoto =
    getCashCandlePrimaryImage(p.id, p.name, p.slug) ||
    getJewelryCandlePrimaryImage(p.id, p.name, p.slug);
  if (newPhoto) {
    p.image = newPhoto;
    if (Array.isArray(p.images) && p.images.length > 0) {
      p.images = [newPhoto, ...p.images.filter((u) => u !== newPhoto && !u.includes('/products/') && !u.includes('cdn.shopify.com'))];
    } else {
      p.images = [newPhoto];
    }
  }

  return p;
}

export function cacheProduct(product: Product) {
  if (!product) return;
  normalizeProductCategory(product);
  try {
    seedProductCache(product);
  } catch {
    // ignore if query client not ready
  }

  if (product.slug) {
    const cleanSlug = product.slug.toLowerCase().trim();
    productSlugCache.set(cleanSlug, product);
    setSessionCache(`prod_slug_${cleanSlug}`, product);
    setLocalProduct(`prod_slug_${cleanSlug}`, product);
  }
  if (product.id) {
    const cleanId = product.id.toLowerCase().trim();
    productSlugCache.set(cleanId, product);
    setSessionCache(`prod_id_${cleanId}`, product);
    setLocalProduct(`prod_id_${cleanId}`, product);
  }

  if (unifiedCatalogCache) {
    const key = (product.slug || product.id || '').toLowerCase().trim();
    if (key && !unifiedCatalogCache.some((p) => (p.slug || p.id || '').toLowerCase().trim() === key)) {
      unifiedCatalogCache.push(product);
    }
  }
}

export function getCachedProduct(identifier: string): Product | null {
  if (!identifier) return null;
  const clean = decodeURIComponent(identifier).trim().toLowerCase();

  // 1. Fast in-memory map (< 0.1ms)
  const mem = productSlugCache.get(clean);
  if (mem) return applyAdminProductMutation(normalizeProductCategory(mem));

  // 2. TanStack Query cache check (< 0.5ms)
  try {
    const qData = getProductFromQueryCache(clean);
    if (qData) {
      const normalized = normalizeProductCategory(qData);
      productSlugCache.set(clean, normalized);
      return applyAdminProductMutation(normalized);
    }
  } catch {
    // ignore
  }

  // 3. SessionStorage check
  const sessSlug = getSessionCache<Product>(`prod_slug_${clean}`);
  if (sessSlug) {
    const normalized = normalizeProductCategory(sessSlug);
    productSlugCache.set(clean, normalized);
    return applyAdminProductMutation(normalized);
  }
  const sessId = getSessionCache<Product>(`prod_id_${clean}`);
  if (sessId) {
    const normalized = normalizeProductCategory(sessId);
    productSlugCache.set(clean, normalized);
    return applyAdminProductMutation(normalized);
  }

  // 4. LocalStorage persistent store check (persists across reloads/restarts)
  const localSlug = getLocalProduct(`prod_slug_${clean}`);
  if (localSlug) {
    const normalized = normalizeProductCategory(localSlug);
    productSlugCache.set(clean, normalized);
    return applyAdminProductMutation(normalized);
  }
  const localId = getLocalProduct(`prod_id_${clean}`);
  if (localId) {
    const normalized = normalizeProductCategory(localId);
    productSlugCache.set(clean, normalized);
    return applyAdminProductMutation(normalized);
  }

  // 5. Look up in authoritative productsData and unified catalog
  const catalog = getUnifiedCatalog();
  const cleanId = clean;
  const found = catalog.find(
    (p) =>
      (p.slug && p.slug.toLowerCase().trim() === cleanId) ||
      (p.id && p.id.toLowerCase().trim() === cleanId)
  );
  if (found) {
    const normalized = normalizeProductCategory(found);
    productSlugCache.set(cleanId, normalized);
    return applyAdminProductMutation(normalized);
  }

  // 6. Return null if not yet cached so live database API is queried
  return null;
}

/**
 * Optimizes Shopify CDN images by generating compressed, responsive WebP thumbnails.
 * Drastically reduces page payload from ~40MB to <1MB on mobile networks.
 */
export function optimizeThumbnailUrl(url: string, width = 360): string {
  if (!url) return url;
  if (url.includes('cdn.shopify.com')) {
    if (url.includes('width=')) {
      return url.replace(/width=\d+/g, `width=${width}`);
    }
    const sep = url.includes('?') ? '&' : '?';
    return `${url}${sep}width=${width}&format=webp`;
  }
  return url;
}

/**
 * Generates a responsive srcset string for Shopify CDN product thumbnails.
 * Mobile phones will request the ultra-light 240w thumbnail (~10KB).
 */
export function getProductImageSrcSet(url: string): string | undefined {
  if (!url || !url.includes('cdn.shopify.com')) return undefined;
  const base = url.replace(/([?&])width=\d+/g, '').replace(/([?&])format=\w+/g, '');
  const sep = base.includes('?') ? '&' : '?';
  return `${base}${sep}width=240&format=webp 240w, ${base}${sep}width=360&format=webp 360w, ${base}${sep}width=480&format=webp 480w`;
}

/**
 * Resolves an authentic product image or a neutral unavailable-image notice.
 * Missing photos must never borrow another product or collection photograph.
 */
export function resolveProductImage(
  rawImage?: string | null,
  name?: string,
  _category?: string,
  _slugOrId?: string
): string {
  const cashStudioImg = getCashCandlePrimaryImage(_slugOrId, name, _slugOrId);
  if (cashStudioImg) {
    return cashStudioImg;
  }
  const img = (rawImage || '').trim();
  const isBroken =
    !img ||
    img.includes('generic-candle.jpg') ||
    img.includes('placeholder') ||
    img === '/placeholder.svg' ||
    img.includes('youtube.com') ||
    img.includes('youtu.be') ||
    img.includes('vimeo.com');

  if (!isBroken) {
    return optimizeThumbnailUrl(img);
  }

  return PRODUCT_IMAGE_UNAVAILABLE;
}

/**
 * Resolves the authoritative founder-specified price for products based on category & type.
 * Ensures 100% consistent pricing across all store views, search, cart, and checkout.
 */
export function resolveFounderCategoryPrice(name: string, categoryName: string, defaultPrice: number): number {
  const n = (name || '').toLowerCase();
  const c = (categoryName || '').toLowerCase();

  // 1. If valid authentic database price exists (and not mock 28.99 fallback), strictly respect it!
  if (typeof defaultPrice === 'number' && !isNaN(defaultPrice) && defaultPrice > 0 && defaultPrice !== 28.99) {
    return defaultPrice === 45.99 ? 44.99 : defaultPrice;
  }

  // 2. Wine Bottle & Wine Glass Candles -> $31.99
  if (n.includes('wine')) {
    return 31.99;
  }

  // 3. Coffee Mug Candles -> $29.99
  if (n.includes('coffee mug') || n.includes('mug')) {
    return 29.99;
  }

  // 4. Wax Melts (Category might be 'Wax Melts (Flameless Candles)', never let candle rule override melts!)
  if (n.includes('wax melt') || n.includes('melt') || c.includes('melt')) {
    if (n.includes('bundle')) return 59.95;
    if (n.includes('pumpkin') && n.includes('giant')) return 34.99;
    if (n.includes('giant') || n.includes('smile') || n.includes('bear')) return 29.99;
    return 16.99;
  }

  // 1. Cereal Bowl Cash & Jewelry Candles -> $49.99
  if (n.includes('cereal') && (n.includes('candle') || c.includes('candle') || n.includes('bowl'))) {
    return 49.99;
  }

  // 2. Beer Mug Cash & Jewelry Candles -> $49.99
  if (n.includes('beer') && (n.includes('candle') || n.includes('mug') || c.includes('candle'))) {
    return 49.99;
  }

  // 3. Soda Can Cash & Jewelry Candles -> $29.99
  if (n.includes('soda') && (n.includes('candle') || c.includes('candle') || n.includes('can'))) {
    return 29.99;
  }

  // 4. Cash Surprise Bear & Cash Wax Melt Bundles -> $59.99
  if (n.includes('bear') && (n.includes('bundle') || n.includes('melt') || n.includes('treasure')) && (n.includes('cash') || n.includes('money'))) {
    return 59.99;
  }

  // 5. Giant Jewelry Wax Melts & Cash Figurine Wax Melts -> $34.99
  if (
    (n.includes('giant') && (n.includes('wax') || n.includes('melt'))) ||
    ((n.includes('figurine') || n.includes('shaped') || n.includes('skull')) && (n.includes('wax') || n.includes('melt')))
  ) {
    return 34.99;
  }

  // 6. 5.5 oz Cash & Jewelry Wax Melts (non-figurine) -> $19.99
  if ((n.includes('wax melt') || c.includes('wax melt') || n.includes('wax-melt')) && !n.includes('giant') && !n.includes('figurine') && !n.includes('bundle')) {
    return 19.99;
  }

  // 7. Cash & Jewelry Slimes (single jars) -> $19.99
  if (n.includes('slime') || c.includes('slime')) {
    return 19.99;
  }

  // 8. Cash & Jewelry Bath Bomb 2-Pack Tubes -> $34.99
  if ((n.includes('bath bomb') || c.includes('bath bomb')) && (n.includes('2-pack') || n.includes('2 pack') || n.includes('tube') || n.includes('bundle'))) {
    return 34.99;
  }

  // 9. Cash & Jewelry Bath Bombs (Singles) -> $19.99
  if (n.includes('bath bomb') || c.includes('bath bomb')) {
    return 19.99;
  }

  // 10. Cash & Jewelry Bath Soaks (Tubes) -> $19.99
  if (n.includes('bath soak') || n.includes('bath salt') || c.includes('bath soak') || c.includes('bath salt') || n.includes('money bath salt')) {
    return 19.99;
  }

  // 11. 7.5 oz Cash & Jewelry Sugar Scrubs -> $19.99
  if (n.includes('sugar scrub') || c.includes('sugar scrub')) {
    return 19.99;
  }

  // 12. Cash Candy & Chocolate Candy Tubes -> $27.99
  if ((n.includes('candy') || n.includes('chocolate')) && (n.includes('tube') || n.includes('cash') || n.includes('money'))) {
    return 27.99;
  }

  // 13. Cash & Jewelry Greeting Cards -> $14.99
  if (n.includes('greeting card') || c.includes('greeting card') || n.includes('card')) {
    return 14.99;
  }

  // 14. All Cash & Jewelry Candles -> $44.99
  if (n.includes('candle') || (c.includes('candle') && !c.includes('flameless') && !c.includes('melt'))) {
    return 44.99;
  }

  return defaultPrice > 0 ? defaultPrice : 44.99;
}

/**
 * Authoritative Customer Visibility Filter:
 * Ensures only authentic Cash or Jewelry surprise creations are presented to the shopper.
 */
export function isCustomerVisible(product: {
  name?: string;
  title?: string;
  handle?: string;
  slug?: string;
  surpriseType?: string;
  category?: string;
  categoryName?: string;
  productType?: string;
  tags?: string;
}): boolean {
  if (!product) return false;

  const title = (product.title || product.name || '').toLowerCase();
  const handle = (product.handle || product.slug || '').toLowerCase();
  const surpriseType = (product.surpriseType || '').toLowerCase();
  const category = (product.category || product.categoryName || '').toLowerCase();
  const productType = (product.productType || '').toLowerCase();
  const tags = (product.tags || '').toLowerCase();

  // Specifically hide scented flowers bouquet
  if (
    handle.includes('scented-flower') ||
    title.includes('scented flowers bouquet') ||
    title.includes('scented flower bouquet')
  ) {
    return false;
  }

  // Specifically hide the 'you make me so happy' soap design
  if (
    handle.includes('you-make-me-so-happy') ||
    title.includes('you make me so happy')
  ) {
    return false;
  }

  // Check Cash / Money relation
  const hasCash =
    surpriseType.includes('cash') ||
    surpriseType.includes('money') ||
    title.includes('cash') ||
    title.includes('money') ||
    handle.includes('cash') ||
    handle.includes('money') ||
    category.includes('cash') ||
    productType.includes('cash') ||
    tags.includes('cash');

  // Check Jewelry relation
  const hasJewelry =
    surpriseType.includes('jewel') ||
    surpriseType.includes('diamond') ||
    surpriseType.includes('ring') ||
    title.includes('jewelry') ||
    title.includes('jewellery') ||
    title.includes('ring') ||
    title.includes('necklace') ||
    title.includes('bracelet') ||
    title.includes('earring') ||
    title.includes('diamond') ||
    handle.includes('jewelry') ||
    handle.includes('jewellery') ||
    handle.includes('ring') ||
    handle.includes('necklace') ||
    handle.includes('bracelet') ||
    handle.includes('earring') ||
    handle.includes('diamond') ||
    category.includes('jewelry') ||
    category.includes('jewellery') ||
    productType.includes('jewelry') ||
    tags.includes('jewelry');

  // Hide plain cereal bowl versions with no contents
  if (title.includes('cereal') || handle.includes('cereal')) {
    if (!hasCash && !hasJewelry) {
      return false;
    }
  }

  // Hide plain beer mug versions with no contents
  if (title.includes('beer') || handle.includes('beer')) {
    if (!hasCash && !hasJewelry) {
      return false;
    }
  }

  // Check Holiday priority collection
  const isHoliday =
    title.includes('halloween') ||
    handle.includes('halloween') ||
    category.includes('halloween') ||
    productType.includes('halloween') ||
    title.includes('christmas') ||
    title.includes('holiday') ||
    handle.includes('christmas') ||
    handle.includes('holiday') ||
    category.includes('christmas') ||
    productType.includes('christmas');

  return hasCash || hasJewelry || isHoliday;
}

/**
 * Maps a backend product DTO or database row to the frontend Product model.
 */
export function mapRowToProduct(row: any): Product {
  const id = String(row.product_id || row.id || '');
  const name = String(row.title || row.name || 'Surprise Product');
  const slug = String(row.handle || row.slug || id);
  const description = row.description || row.shortDescription || row.body_html || undefined;

  let categoryName = row.categoryName || row.category_name || row.category || row.product_type || row.productType || '';
  if (!categoryName && row.categoryId) {
    const matchedCategory = categoriesData.find((c) => c.id === row.categoryId);
    categoryName = matchedCategory ? matchedCategory.name : '';
  }

  const nameLower = name.toLowerCase();

  // Derive accurate category if categoryName is missing or generically defaulting to Candles
  const isJewelryCandle =
    categoryName === 'Jewelry Candles' ||
    categoryName.toLowerCase() === 'jewelry candles' ||
    nameLower.includes('jewelry candle') ||
    nameLower.includes('jewelry-candle') ||
    (slug && slug.includes('jewelry-candle')) ||
    (categoryName.toLowerCase() === 'jewelry' && (nameLower.includes('candle') || slug.includes('candle'))) ||
    row.categoryId === '1779da67-aa64-4840-af06-5e87ad1af4be' ||
    row.categoryId === 'cat-jewelry-candles';

  if (isJewelryCandle) {
    categoryName = 'Jewelry Candles';
  } else if (nameLower.includes('bath bomb') || nameLower.includes('bath-bomb') || (slug && slug.includes('bath-bomb'))) {
    categoryName = 'Cash Bath Bombs';
  } else if (!categoryName || categoryName.toLowerCase() === 'candles' || categoryName === 'Jewelry That Makes Every Moment Shine') {
    if (nameLower.includes('wax melt') || nameLower.includes('wax-melt')) {
      categoryName = 'Wax Melts';
    } else if (nameLower.includes('soap') || nameLower.includes('goat milk')) {
      categoryName = 'Soaps';
    } else if (nameLower.includes('slime')) {
      categoryName = 'Slimes';
    } else if (nameLower.includes('greeting card') || (nameLower.includes('card') && !nameLower.includes('cardamom'))) {
      categoryName = 'Greeting Cards';
    } else if (nameLower.includes('bath soak') || nameLower.includes('sugar scrub')) {
      categoryName = 'Bath & Body';
    } else if (nameLower.includes('chocolate')) {
      categoryName = 'Chocolates';
    } else if (nameLower.includes('candy') || nameLower.includes('gummy')) {
      categoryName = 'Cash Candy';
    } else if (!categoryName) {
      categoryName = 'Candles';
    }
  }

  const catLower = categoryName.toLowerCase();
  const isWaxMelt = nameLower.includes('wax melt') || nameLower.includes('wax-melt') || catLower.includes('wax melt');
  const isBathBomb = nameLower.includes('bath bomb') || nameLower.includes('bath-bomb') || catLower.includes('bath');
  const isCandle = !isWaxMelt && !isBathBomb && (nameLower.includes('candle') || catLower.includes('candle'));

  if (isCandle) {
    if (categoryName.toLowerCase().includes('flameless')) {
      categoryName = 'Scented Candles';
    }
  } else if (isWaxMelt) {
    if (!categoryName.toLowerCase().includes('flameless')) {
      categoryName = 'Wax Melts (Flameless Candles)';
    }
  }

  // Variant pricing & SKU resolution
  let price = 0;
  let originalPrice: number | undefined = undefined;
  let sku: string | undefined = undefined;

  if (Array.isArray(row.product_variants) && row.product_variants.length > 0) {
    const validVariants = row.product_variants.filter((v: any) => v && typeof v.price === 'number' && v.price > 0);
    const chosenVariant = validVariants[0] || row.product_variants[0];
    price = Number(chosenVariant?.price) || 0;
    if (chosenVariant?.compare_at_price) {
      originalPrice = Number(chosenVariant.compare_at_price);
    }
    sku = chosenVariant?.sku || undefined;
  } else {
    price = Number(row.price) || 0;
    if (row.compareAtPrice) {
      originalPrice = Number(row.compareAtPrice);
    } else if (row.compare_at_price) {
      originalPrice = Number(row.compare_at_price);
    } else if (row.originalPrice) {
      originalPrice = Number(row.originalPrice);
    }
    sku = row.sku || undefined;
  }

  if (!price || price <= 0) {
    price = resolveFounderCategoryPrice(name, categoryName, 0);
  } else if (Number(price) === 45.99) {
    price = 44.99;
  }

  // Image resolution
  let rawImage: string | null = null;
  let allImages: string[] = [];

  if (Array.isArray(row.product_images) && row.product_images.length > 0) {
    const validImages = row.product_images.filter((img: any) => {
      const u = (img?.image_url || img?.url || '').toLowerCase();
      return u && !u.includes('youtube.com') && !u.includes('youtu.be') && !u.includes('vimeo.com');
    });
    const sortedImages = [...validImages].sort(
      (a: any, b: any) => (a.position || a.sortOrder || 0) - (b.position || b.sortOrder || 0)
    );
    rawImage = sortedImages[0]?.image_url || sortedImages[0]?.url || null;
    allImages = sortedImages.map((img: any) => img.image_url || img.url).filter(Boolean);
  } else if (Array.isArray(row.images) && row.images.length > 0) {
    const valid = row.images.filter((u: any) => {
      const s = String(u).toLowerCase();
      return s && !s.includes('youtube.com') && !s.includes('youtu.be') && !s.includes('vimeo.com');
    });
    if (valid.length > 0) {
      rawImage = valid[0];
      allImages = valid;
    }
  }

  if (!rawImage && (row.imageUrl || row.image)) {
    const candidate = row.imageUrl || row.image;
    const u = String(candidate).toLowerCase();
    if (!u.includes('youtube.com') && !u.includes('youtu.be') && !u.includes('vimeo.com')) {
      rawImage = candidate;
      allImages = [candidate];
    }
  }

  // Always use the new studio photo when mapped for Cash Candles, Cash Money Candles, or Jewelry Candles
  const jcImg =
    getCashCandlePrimaryImage(id, name, slug) ||
    getJewelryCandlePrimaryImage(id, name, slug);
  if (jcImg) {
    rawImage = jcImg;
    allImages = [jcImg, ...allImages.filter((u) => u !== jcImg && !u.includes('/products/') && !u.includes('cdn.shopify.com'))];
  }

  // Cancer Astrology Cash Bath Bombs Shopify image fix:
  // Shopify's primary image was mistakenly uploaded as Aries (2_Mockup). The authentic Cancer mockup is 3_Mockup.
  if (slug === 'cancer-astrology-cash-bath-bombs' || id === 'cancer-astrology-cash-bath-bombs') {
    const cancerImg =
      allImages.find((u) => u.includes('3_Mockup') || u.includes('e49e6059')) ||
      'https://cdn.shopify.com/s/files/1/0172/4672/products/3_Mockup_Jewelry_Jewelry_Candles_e49e6059-3f71-453e-928d-13db1fc6dd83.jpg?v=1659255276';
    rawImage = cancerImg;
    allImages = [cancerImg, ...allImages.filter((u) => u !== cancerImg)];
  }

  const resolvedImage = resolveProductImage(rawImage, name, categoryName, slug || id);
  if (allImages.length === 0 && resolvedImage) {
    allImages = [resolvedImage];
  }

  // Surprise type
  let surpriseType: SurpriseType = (row.surprise_type as SurpriseType) || 'mystery';
  if (!row.surprise_type) {
    if (nameLower.includes('cash') || nameLower.includes('money')) {
      surpriseType = 'cash';
    } else if (
      nameLower.includes('jewelry') ||
      /\b(ring|rings|necklace|necklaces|diamond)\b/i.test(nameLower)
    ) {
      surpriseType = 'jewelry';
    } else if (nameLower.includes('charm')) {
      surpriseType = 'charm';
    } else {
      surpriseType = 'mystery';
    }
  }

  // Ensure cash products NEVER display jewelry-reveal claims
  let surpriseValue =
    row.surpriseRevealInfo?.valueRange ||
    row.surprise_value;

  if (surpriseType === 'cash') {
    if (!surpriseValue || surpriseValue.toLowerCase().includes('jewelry')) {
      surpriseValue = 'Real Cash $2 - $2,500 inside';
    }
  } else if (!surpriseValue) {
    surpriseValue = 'Jewelry inside worth $10 - $7,500';
  }

  // Ring sizes & Jewelry types ONLY for jewelry products
  const rawRingSizes = Array.isArray(row.ringSizes) ? row.ringSizes : [];
  const ringSizesNum: number[] = rawRingSizes.map(Number).filter((n: number) => !isNaN(n));
  const finalRingSizes = surpriseType === 'jewelry'
    ? (ringSizesNum.length > 0 ? ringSizesNum : [5, 6, 7, 8, 9, 10])
    : [];

  const jewelryTypes: string[] =
    surpriseType === 'jewelry'
      ? (Array.isArray(row.jewelryTypes) && row.jewelryTypes.length > 0
          ? row.jewelryTypes
          : ['Ring', 'Necklace', 'Earrings', 'Bracelet'])
      : [];

  // Scent options & notes
  const rawScentNotes: string[] = Array.isArray(row.scentNotes)
    ? row.scentNotes
    : Array.isArray(row.scent_notes)
      ? row.scent_notes
      : [];

  const disallowedKeywords = [
    'holiday priority',
    'halloween priority',
    'spooky spiced apple cider',
    'midnight marshmallow cauldron',
  ];
  const scentNotes: string[] = rawScentNotes
    .map((s: any) => String(s || '').trim())
    .filter((note: string) => {
      const lower = note.toLowerCase();
      return !disallowedKeywords.some((kw) => lower.includes(kw));
    });

  let variants: ProductVariant[] = [];
  const rawVariants = Array.isArray(row.product_variants) && row.product_variants.length > 0
    ? row.product_variants
    : Array.isArray(row.variants) && row.variants.length > 0
      ? row.variants
      : [];

  const rawOptionsList = Array.isArray(row.options) && row.options.length > 0
    ? row.options
    : Array.isArray(row.product_options) && row.product_options.length > 0
      ? row.product_options
      : [];

  // If scentNotes has <= 1 note, extract from options if an option with Scent/Fragrance exists and has variety (> 1)
  if (scentNotes.length <= 1 && rawOptionsList.length > 0) {
    const scentOpt = rawOptionsList.find((opt: any) => /scent|fragrance/i.test(opt?.name || ''));
    const optValues: string[] = Array.isArray(scentOpt?.values)
      ? scentOpt.values
      : Array.isArray(scentOpt?.product_option_values)
        ? scentOpt.product_option_values.map((v: any) => v.value || v.name || String(v))
        : [];
    if (optValues.length > 1) {
      scentNotes.length = 0;
      scentNotes.push(...optValues.map(String).map((s: string) => s.trim()));
    }
  }

  // If scentNotes is still <= 1, extract from rawVariants if variants have scent variety (> 1)
  if (scentNotes.length <= 1 && rawVariants.length > 1) {
    const vScents = Array.from(
      new Set(
        rawVariants
          .map(
            (v: any) =>
              v.scent ||
              (v.option1Name && /scent/i.test(v.option1Name) ? v.option1Value : undefined) ||
              (v.option2Name && /scent/i.test(v.option2Name) ? v.option2Value : undefined) ||
              (v.option3Name && /scent/i.test(v.option3Name) ? v.option3Value : undefined)
          )
          .filter(Boolean)
      )
    ) as string[];
    if (vScents.length > 1) {
      scentNotes.length = 0;
      scentNotes.push(...vScents.map((s) => String(s).trim()));
    }
  }

  // Only Zodiac Cash Money Candles have ZODIAC_SCENT_OPTIONS if not already populated
  const isZodiacCashMoneyCandle =
    /(aquarius|aries|cancer|capricorn|gemini|leo|libra|pisces|sagittarius|scorpio|taurus|virgo)-zodiac-cash(-money)?-candle/i.test(slug) ||
    (/(aquarius|aries|cancer|capricorn|gemini|leo|libra|pisces|sagittarius|scorpio|taurus|virgo)/i.test(name) && /zodiac\s*cash/i.test(name));

  if (scentNotes.length <= 1 && isZodiacCashMoneyCandle) {
    scentNotes.length = 0;
    scentNotes.push(...ZODIAC_SCENT_OPTIONS);
  }

  // If scentNotes has only 1 note (fixed single scent), clear it so it doesn't masquerade as a variety selector
  if (scentNotes.length <= 1) {
    scentNotes.length = 0;
  }

  // Options & Variants (Preserve options like Scent, Candy, Chocolate, Toppings, etc. from authentic DB)
  const options: ProductOption[] = [];
  if (rawOptionsList.length > 0) {
    rawOptionsList.forEach((opt: any, idx: number) => {
      const n = (opt?.name || '').toLowerCase().trim();
      if (n.includes('jewelry') || n.includes('reveal') || n.includes('ring') || n.includes('size')) return;
      const values: string[] = Array.isArray(opt.values)
        ? opt.values
        : Array.isArray(opt.product_option_values)
          ? opt.product_option_values.map((v: any) => v.value || v.name || String(v))
          : [];
      // Do not include Scent options that have <= 1 value
      if (/scent|fragrance/i.test(n) && values.length <= 1) return;
      options.push({
        name: /scent|fragrance/i.test(opt.name.trim()) ? 'Choose your scent' : opt.name,
        position: opt.position || idx + 1,
        values,
      });
    });
  }

  // Ensure Choose your scent option is included only if scentNotes has authentic variety (> 1)
  if (scentNotes.length > 1 && !options.some((o) => /scent|fragrance/i.test(o.name))) {
    options.unshift({
      name: 'Choose your scent',
      position: 1,
      values: scentNotes,
    });
  }

  if (rawVariants.length > 0) {
    variants = rawVariants.map((v: any, idx: number) => ({
      variantId: String(v.id || v.variantId || v.variant_id || `${id}-v-${idx}`),
      productId: id,
      title: v.title || undefined,
      price: Number(v.price) || price,
      compareAtPrice: v.compareAtPrice ? Number(v.compareAtPrice) : v.compare_at_price ? Number(v.compare_at_price) : originalPrice,
      sku: v.sku || sku,
      inStock: v.inStock !== false && v.in_stock !== false,
      option1Name: v.option1Name || v.option1_name || (v.scent ? 'Scent' : undefined),
      option1Value: v.option1Value || v.option1_value || v.scent || undefined,
      option2Name: v.option2Name || v.option2_name || (v.ringSize ? 'Ring Size' : undefined),
      option2Value: v.option2Value || v.option2_value || (v.ringSize ? String(v.ringSize) : undefined),
    }));
  } else if (surpriseType === 'jewelry' && finalRingSizes.length > 0) {
    variants = finalRingSizes.map((size) => ({
      variantId: `${id}-size-${size}`,
      productId: id,
      title: `Size ${size}`,
      price,
      compareAtPrice: originalPrice,
      sku,
      inStock: true,
      option1Name: 'Ring Size',
      option1Value: String(size),
    }));
  }

  const inStock =
    row.inStock !== undefined
      ? Boolean(row.inStock)
      : row.in_stock !== undefined
        ? Boolean(row.in_stock)
        : typeof row.total_inventory_qty === 'number'
          ? row.total_inventory_qty > 0
          : (row.stock ?? 50) > 0;

  // Sanitize generic CANDLES badge from non-candle or jewelry candle products
  let badge = row.badge || undefined;
  if (isJewelryCandle) {
    if (!badge || badge.toUpperCase() === 'CANDLES' || badge.toLowerCase().includes('collection') || badge.toLowerCase().includes('store')) {
      badge = (row.isBestSeller || row.is_best_seller) ? 'BESTSELLER' : 'JEWELRY CANDLES';
    }
  } else if (badge && badge.toLowerCase() === 'candles') {
    const isNonCandle =
      categoryName.toLowerCase().includes('soap') ||
      categoryName.toLowerCase().includes('melt') ||
      categoryName.toLowerCase().includes('card') ||
      categoryName.toLowerCase().includes('slime') ||
      categoryName.toLowerCase().includes('candy') ||
      categoryName.toLowerCase().includes('chocolate') ||
      categoryName.toLowerCase().includes('bath') ||
      nameLower.includes('soap') ||
      nameLower.includes('melt') ||
      nameLower.includes('slime') ||
      nameLower.includes('card') ||
      nameLower.includes('bath') ||
      nameLower.includes('bomb');
    if (isNonCandle) {
      badge = (nameLower.includes('bath') || categoryName.toLowerCase().includes('bath')) ? 'BATH BOMB' : undefined;
    }
  }

  const prod: Product = {
    id,
    name,
    slug,
    category: categoryName,
    price,
    originalPrice,
    surpriseType,
    surpriseValue,
    rating: Number(row.rating) > 0 ? Number(row.rating) : (Number(row.reviewCount ?? row.review_count ?? 0) > 0 ? 4.8 : 4.8),
    reviewCount: Number(row.reviewCount ?? row.review_count ?? 0) > 0 ? Number(row.reviewCount ?? row.review_count) : 4,
    image: resolvedImage,
    images: allImages,
    variants: variants.length > 0 ? variants : undefined,
    options: options.length > 0 ? options : undefined,
    badge: badge,
    isNew: Boolean(row.isNew ?? row.is_new),
    isBestSeller: Boolean(row.isBestSeller ?? row.is_best_seller ?? nameLower.includes('diamond') ?? nameLower.includes('cash')),
    createdAt: row.createdAt ?? row.created_at ?? undefined,
    inStock,
    stock: row.stock ?? row.total_inventory_qty ?? 50,
    scentNotes,
    description,
    sku,
    ringSizes: finalRingSizes,
    jewelryTypes,
  };

  cacheProduct(prod);
  return prod;
}



/**
 * Maps a collection row to frontend Collection model.
 */
export function mapRowToCollection(row: any): Collection {
  const handle = String(row.handle || '').toLowerCase();
  const fallbackImg = SIGNATURE_COLLECTION_IMAGES[handle] || undefined;
  return {
    id: String(row.collection_id || row.id || ''),
    handle: String(row.handle || ''),
    title: String(row.title || 'Collection'),
    bodyHtml: row.body_html || undefined,
    productsCount: Number(row.products_count) || 0,
    imageUrl: row.image_url || fallbackImg,
    sortOrder: row.sort_order || undefined,
  };
}

export interface GetProductsParams {
  page?: number;
  limit?: number;
  category?: string;
  searchQuery?: string;
  minPrice?: number | null;
  maxPrice?: number | null;
  surpriseTypes?: SurpriseType[];
  sort?: 'featured' | 'price-asc' | 'price-desc' | 'rating' | 'newest' | 'best-sellers';
}

export interface PaginatedProductsResult {
  products: Product[];
  total: number;
  page: number;
  totalPages: number;
}

export const productService = {
  getProductsPlaceholder(params: GetProductsParams = {}): PaginatedProductsResult | undefined {
    const page = Math.max(1, params.page || 1);
    const limit = params.limit || (typeof window !== 'undefined' && window.innerWidth >= 1024 ? 8 : 6);
    let filtered = getUnifiedCatalog();

    if (params.searchQuery?.trim()) {
      filtered = rankProductsBySearch(filtered, params.searchQuery.trim());
    }
    if (params.category && params.category !== 'All Surprises' && params.category !== 'All') {
      const category = params.category.toLowerCase().replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
      filtered = filtered.filter((product) => {
        const pCat = (product.category || '').toLowerCase().replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
        if (category === 'cash candles' || category === 'cash money candles') {
          return pCat === category;
        }
        return pCat.includes(category);
      });
    }
    if (params.minPrice != null) {
      filtered = filtered.filter((product) => product.price >= Number(params.minPrice));
    }
    if (params.maxPrice != null) {
      filtered = filtered.filter((product) => product.price <= Number(params.maxPrice));
    }
    if (params.surpriseTypes?.length) {
      filtered = filtered.filter((product) => params.surpriseTypes?.includes(product.surpriseType));
    }

    if (params.sort === 'price-asc') filtered = [...filtered].sort((a, b) => a.price - b.price);
    else if (params.sort === 'price-desc') filtered = [...filtered].sort((a, b) => b.price - a.price);
    else if (params.sort === 'rating') filtered = [...filtered].sort((a, b) => b.rating - a.rating);
    else if (params.sort === 'best-sellers') {
      filtered = [...filtered].sort((a, b) => Number(b.isBestSeller) - Number(a.isBestSeller));
    }

    if (filtered.length === 0) return undefined;

    return {
      products: filtered.slice((page - 1) * limit, page * limit),
      total: filtered.length,
      page,
      totalPages: Math.max(1, Math.ceil(filtered.length / limit)),
    };
  },

  getCollectionPlaceholder(
    handleOrId: string,
    params: { page?: number; limit?: number; sort?: 'featured' | 'price-asc' | 'price-desc' | 'newest' | 'best-sellers' } = {}
  ): {
    collection: Collection;
    products: Product[];
    total: number;
    page: number;
    totalPages: number;
  } | undefined {
    if (!handleOrId) return undefined;
    const page = Math.max(1, params.page || 1);
    const limit = params.limit || (typeof window !== 'undefined' && window.innerWidth >= 1024 ? 8 : 6);
    const cleanHandle = decodeURIComponent(handleOrId).toLowerCase().trim();


    // 2. Check approved collection meta or categoriesData + Admin overrides
    const meta = getApprovedCollectionMeta(cleanHandle);
    const category = categoriesData.find(
      (item) =>
        item.slug.toLowerCase() === cleanHandle ||
        item.id.toLowerCase() === cleanHandle ||
        item.name.toLowerCase() === cleanHandle
    );
    const { override: adminCol } = getAdminCollectionOverride(cleanHandle);

    const fallbackImg =
      adminCol?.image ||
      meta?.imageUrl ||
      SIGNATURE_COLLECTION_IMAGES[meta?.canonicalHandle || cleanHandle] ||
      category?.image ||
      getCategoryDefaultImage(meta?.category || cleanHandle);

    const colObj: Collection = {
      id: adminCol?.id || meta?.collectionId || category?.id || cleanHandle,
      handle: adminCol?.slug || meta?.canonicalHandle || cleanHandle,
      title:
        adminCol?.name ||
        category?.name ||
        meta?.name ||
        cleanHandle.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      bodyHtml: adminCol?.description || category?.description || meta?.description,
      productsCount: meta?.actualCount || category?.itemCount || adminCol?.productCount || 24,
      imageUrl: fallbackImg,
    };

    const isSoap = cleanHandle === 'soap' || cleanHandle === 'soaps' || meta?.canonicalHandle === 'money-soaps';
    if (isSoap && SOAP_CATALOG_PRODUCTS.length > 0) {
      const syncedSoapHandles = applyAdminCollectionHandlesSync(
        SOAP_CATALOG_PRODUCTS.map((p) => p.slug),
        [cleanHandle, 'soap', 'soaps', 'money-soaps', 'cat-soaps']
      );
      const total = syncedSoapHandles.length;
      const skip = (page - 1) * limit;
      const pageProducts = syncedSoapHandles
        .slice(skip, skip + limit)
        .map((slug) => getCachedProduct(slug) || SOAP_CATALOG_PRODUCTS.find((p) => p.slug === slug))
        .filter((p): p is Product => Boolean(p))
        .map((p) => ({
          ...p,
          category: 'Soaps',
        }));
      return {
        collection: {
          ...colObj,
          title: adminCol?.name || 'Soaps',
          productsCount: total,
        },
        products: pageProducts,
        total,
        page,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      };
    }

    let products: Product[] = [];

    if (meta?.productHandles && meta.productHandles.length > 0) {
      const syncedHandles = applyAdminCollectionHandlesSync(meta.productHandles, [
        cleanHandle,
        meta.canonicalHandle,
        meta.collectionId,
        category?.id || '',
        category?.slug || '',
      ]);
      const skip = (page - 1) * limit;
      const pageHandles = syncedHandles.slice(skip, skip + limit);

      products = pageHandles.map((slug, idx) => {
        const existing = getCachedProduct(slug) || productsData.find((p) => p.slug === slug || p.id === slug);
        if (existing) return existing;

        const prodTitle = slug.replace(/^(prod[-_])?/, '').replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
        const isCash = slug.includes('cash') || (meta.name && meta.name.toLowerCase().includes('cash'));
        const surpriseType: SurpriseType = isCash ? 'cash' : 'jewelry';
        const surpriseValue = isCash ? 'Real Cash inside up to $2,500' : 'Jewelry inside worth $10 - $7,500';
        const jcImg =
          getCashCandlePrimaryImage(slug, prodTitle, slug) ||
          getJewelryCandlePrimaryImage(slug, prodTitle, slug);

        return {
          id: `prod_${slug}`,
          slug,
          name: prodTitle,
          price: resolveFounderCategoryPrice(prodTitle, colObj.title, 28.99),
          image: jcImg || fallbackImg,
          category: colObj.title,
          badge: meta.name.toUpperCase(),
          surpriseType,
          surpriseValue,
          rating: 4.8 + ((idx % 3) * 0.1),
          reviewCount: 35 + (idx * 3),
          inStock: true,
          isBestSeller: true,
          description: `Handcrafted ${prodTitle} with guaranteed ${surpriseValue} hidden inside.`,
        };
      });
    } else {
      // General categories (e.g. candles, wax-melts, or custom admin collections)
      const keyword = cleanHandle.replace(/-/g, ' ');
      const catalog = getUnifiedCatalog();
      const matches = catalog.filter((p) => {
        const cat = (p.category || '').toLowerCase();
        const name = (p.name || '').toLowerCase();
        const slug = (p.slug || '').toLowerCase();
        return cat.includes(cleanHandle) || cat.includes(keyword) || name.includes(keyword) || slug.includes(cleanHandle);
      });
      const syncedSlugs = applyAdminCollectionHandlesSync(
        (matches.length > 0 ? matches : catalog).map((p) => p.slug),
        [cleanHandle, colObj.id, colObj.handle]
      );
      const syncedProducts = syncedSlugs
        .map((s) => getCachedProduct(s))
        .filter((p): p is Product => Boolean(p));

      products = syncedProducts.slice((page - 1) * limit, page * limit);
    }

    if (params.sort === 'price-asc') products.sort((a, b) => a.price - b.price);
    else if (params.sort === 'price-desc') products.sort((a, b) => b.price - a.price);

    const total = meta?.productHandles
      ? applyAdminCollectionHandlesSync(meta.productHandles, [
          cleanHandle,
          meta.canonicalHandle,
          meta.collectionId,
        ]).length
      : meta?.actualCount || category?.itemCount || adminCol?.productCount || products.length;

    return {
      collection: colObj,
      products,
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  },

  /**
   * Fast paginated product loader querying the authoritative 57,479-product Supabase catalog
   * via Nithish backend (http://localhost:3000/api/products).
   */
  async getProducts(params: GetProductsParams = {}): Promise<PaginatedProductsResult> {
    const page = Math.max(1, params.page || 1);
    const limit = params.limit || (typeof window !== 'undefined' && window.innerWidth >= 1024 ? 8 : 6);

    const cacheKey = JSON.stringify({
      page,
      limit,
      category: params.category || 'all',
      search: (params.searchQuery || '').trim().toLowerCase(),
      minPrice: params.minPrice ?? null,
      maxPrice: params.maxPrice ?? null,
      surpriseTypes: (params.surpriseTypes || []).slice().sort(),
      sort: params.sort || 'featured',
    });

    const cached = queryCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < QUERY_CACHE_TTL_MS) {
      return cached.result;
    }
    const sessCached = getSessionCache<PaginatedProductsResult>(cacheKey);
    if (sessCached) {
      queryCache.set(cacheKey, { result: sessCached, timestamp: Date.now() });
      return sessCached;
    }

    const inflightKey = cacheKey;
    if (inFlightProductListRequests.has(inflightKey)) {
      return inFlightProductListRequests.get(inflightKey)!;
    }

    const fetchPromise = (async () => {
      try {
        // Map sort param to backend sortBy enum: newest, price-asc, price-desc, rating, bestseller
        const backendSort =
          params.sort === 'price-asc'
            ? 'price-asc'
            : params.sort === 'price-desc'
              ? 'price-desc'
              : params.sort === 'rating'
                ? 'rating'
                : params.sort === 'best-sellers'
                  ? 'bestseller'
                  : 'newest';

        const queryParams: Record<string, any> = {
          page,
          limit,
          sortBy: backendSort,
        };

        if (params.searchQuery?.trim()) {
          queryParams.search = params.searchQuery.trim();
        }

        if (params.category && params.category !== 'All Surprises' && params.category !== 'All') {
          queryParams.category = params.category;
        }

        if (params.minPrice !== undefined && params.minPrice !== null) {
          queryParams.minPrice = params.minPrice;
        }
        if (params.maxPrice !== undefined && params.maxPrice !== null) {
          queryParams.maxPrice = params.maxPrice;
        }

        if (params.surpriseTypes && params.surpriseTypes.includes('cash') && !params.surpriseTypes.includes('jewelry')) {
          if (!queryParams.search) {
            queryParams.search = 'cash';
          }
        }

        const response = await apiClient.get<any>('/api/products', queryParams);
        const rawProducts: any[] = response?.data?.products || [];
        checkCatalogResponse(rawProducts);
        const total: number = response?.data?.pagination?.total ?? rawProducts.length;
        const totalPages: number = response?.data?.pagination?.totalPages ?? Math.max(1, Math.ceil(total / limit));
        let products = deduplicateProducts(rawProducts.map(mapRowToProduct));

        // Strict client-side price filter verification
        if (params.minPrice !== undefined && params.minPrice !== null) {
          products = products.filter((p) => Number(p.price) >= Number(params.minPrice));
        }
        if (params.maxPrice !== undefined && params.maxPrice !== null) {
          products = products.filter((p) => Number(p.price) <= Number(params.maxPrice));
        }

        products = sortProductsForDisplay(products, params.sort || 'featured');
        products.forEach((p) => cacheProduct(p));

        const result: PaginatedProductsResult = {
          products,
          total: (params.minPrice != null || params.maxPrice != null) ? products.length : total,
          page,
          totalPages: (params.minPrice != null || params.maxPrice != null) ? Math.max(1, Math.ceil(products.length / limit)) : totalPages,
        };

        queryCache.set(cacheKey, { result, timestamp: Date.now() });
        setSessionCache(cacheKey, result);
        return result;
      } catch (err: any) {
        console.warn('Backend API getProducts error, falling back to authoritative catalog:', err?.message || err);
        const catalog = getUnifiedCatalog();
        let filtered = catalog.slice();

        if (params.searchQuery?.trim()) {
          filtered = rankProductsBySearch(filtered, params.searchQuery.trim());
        }

        if (params.category && params.category !== 'All Surprises' && params.category !== 'All') {
          const catLower = params.category.toLowerCase().replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
          filtered = filtered.filter((p) => {
            const pCat = (p.category || '').toLowerCase().replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
            if (catLower === 'cash candles' || catLower === 'cash money candles') {
              return pCat === catLower;
            }
            return pCat.includes(catLower);
          });
        }

        if (params.minPrice !== undefined && params.minPrice !== null) {
          filtered = filtered.filter((p) => Number(p.price) >= Number(params.minPrice));
        }
        if (params.maxPrice !== undefined && params.maxPrice !== null) {
          filtered = filtered.filter((p) => Number(p.price) <= Number(params.maxPrice));
        }
        if (params.surpriseTypes && params.surpriseTypes.length > 0) {
          filtered = filtered.filter((p) => p.surpriseType && params.surpriseTypes!.includes(p.surpriseType));
        }

        filtered = sortProductsForDisplay(filtered, params.sort || 'featured');

        const total = filtered.length;
        const totalPages = Math.max(1, Math.ceil(total / limit));
        const skip = (page - 1) * limit;
        const pageProducts = filtered.slice(skip, skip + limit);

        const result: PaginatedProductsResult = {
          products: pageProducts,
          total,
          page,
          totalPages,
        };

        queryCache.set(cacheKey, { result, timestamp: Date.now() });
        setSessionCache(cacheKey, result);
        return result;
      }
    })().finally(() => {
      inFlightProductListRequests.delete(inflightKey);
    });

    inFlightProductListRequests.set(inflightKey, fetchPromise);
    return fetchPromise;
  },

  /**
   * Fast real-time product search with backend querying against title, description, and tags.
   */
  async searchProducts(query: string, limit = 8): Promise<Product[]> {
    const q = query.trim();
    if (!q) return [];

    const cacheKey = `search_${q.toLowerCase()}_${limit}`;
    const cached = queryCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < QUERY_CACHE_TTL_MS) {
      return cached.result;
    }

    // 1. Immediately search the authoritative unified catalog (< 1ms)
    const catalog = getUnifiedCatalog();
    const localMatches = rankProductsBySearch(catalog, q, limit);

    // 2. Query backend API if reachable within 1500ms
    let backendProducts: Product[] = [];
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 1500);

      const response = await apiClient.get<any>(
        '/api/products',
        {
          search: q,
          limit,
        },
        { signal: controller.signal }
      );
      clearTimeout(timeoutId);

      const rawProducts: any[] = response?.data?.products || [];
      if (rawProducts.length > 0) {
        backendProducts = deduplicateProducts(rawProducts.map(mapRowToProduct));
        backendProducts.forEach((p) => cacheProduct(p));
      }
    } catch {
      // Backend offline or slow; local catalog results used seamlessly
    }

    // 3. Merge backend and local results, rank by relevance, and deduplicate
    const combined = deduplicateProducts([...localMatches, ...backendProducts]);
    const finalResults = rankProductsBySearch(combined, q, limit).slice(0, limit);

    queryCache.set(cacheKey, { result: finalResults, timestamp: Date.now() });
    return finalResults;
  },

  /**
   * Retrieves single product details by handle / URL slug / database ID via backend.
   */
  async getProductBySlug(slug: string, forceFresh = false): Promise<Product | null> {
    if (!slug) return null;
    const cleanSlug = decodeURIComponent(slug).trim().toLowerCase();

    if (!forceFresh) {
      const cached = getCachedProduct(cleanSlug);
      // Only return cached immediately if it already contains options or variants
      if (cached && (cached.options?.length || cached.variants?.length || cached.scentNotes?.length)) {
        return cached;
      }
    }

    try {
      const response = await apiClient.get<any>(`/api/products/${encodeURIComponent(cleanSlug)}`);
      const rawProduct = response?.data?.product;
      if (rawProduct) {
        const prod = mapRowToProduct(rawProduct);
        cacheProduct(prod);
        return prod;
      }
    } catch (err) {
      console.warn(`Backend API getProductBySlug error for slug ${cleanSlug}:`, err);
    }

    const catalog = getUnifiedCatalog();
    const fallbackProd = catalog.find(
      (p) =>
        (p.slug && p.slug.toLowerCase().trim() === cleanSlug) ||
        (p.id && p.id.toLowerCase().trim() === cleanSlug)
    );
    if (fallbackProd) {
      cacheProduct(fallbackProd);
      return fallbackProd;
    }

    return null;
  },

  /**
   * Retrieves single product by database ID.
   */
  async getProductById(id: string): Promise<Product | null> {
    return this.getProductBySlug(id);
  },

  /**
   * Retrieves products by a list of IDs or slugs.
   * Runs concurrent fetching up to 16 in parallel and caches every product for 0ms subsequent views.
   */
  async getProductsByIds(ids: string[]): Promise<Product[]> {
    if (!ids || ids.length === 0) return [];

    const productMap = new Map<string, Product>();
    const missingIds: string[] = [];

    ids.forEach((id) => {
      const cached = getCachedProduct(id);
      if (cached) {
        productMap.set(id.toLowerCase(), cached);
        if (cached.slug) productMap.set(cached.slug.toLowerCase(), cached);
        if (cached.id) productMap.set(cached.id.toLowerCase(), cached);
      } else {
        missingIds.push(id);
      }
    });

    if (missingIds.length > 0) {
      try {
        // Fast single-request batch fetch with 8s timeout
        const batchRes = await apiClient.post<any>('/api/products/batch', { ids: missingIds }, { timeoutMs: 8000 });
        const batchProducts: any[] = batchRes?.data?.products || [];

        batchProducts.forEach((p) => {
          if (p) {
            const prod = mapRowToProduct(p);
            if (prod.id) productMap.set(prod.id.toLowerCase(), prod);
            if (prod.slug) productMap.set(prod.slug.toLowerCase(), prod);
            cacheProduct(prod);
          }
        });
      } catch (batchErr) {
        console.warn('Batch fetch fallback to catalog:', batchErr);
      }

      // Check if any items are still missing and resolve immediately from productsData
      const stillMissing = missingIds.filter(
        (id) => !productMap.has(id.toLowerCase())
      );

      for (const id of stillMissing) {
        const cleanId = id.toLowerCase().trim();
        const fallback = productsData.find(
          (p) => p.slug.toLowerCase() === cleanId || p.id.toLowerCase() === cleanId
        );
        if (fallback) {
          productMap.set(cleanId, fallback);
          cacheProduct(fallback);
        }
      }
    }

    // Preserve exact ordering of input IDs and synthesize any still-missing item
    const resolved: Product[] = [];
    const seen = new Set<string>();
    ids.forEach((id) => {
      const cleanId = id.toLowerCase();
      let prod = productMap.get(cleanId);
      if (!prod) {
        const cleanSlug = id.replace(/^(prod[-_])?/, '').toLowerCase();
        const str = cleanSlug || cleanId;
        let hash = 0;
        for (let k = 0; k < str.length; k++) {
          hash = (hash << 5) - hash + str.charCodeAt(k);
          hash |= 0;
        }
        const abs = Math.abs(hash);
        const fallbackRating = Number((4.7 + ((abs % 4) * 0.1)).toFixed(1));
        const fallbackCount = 3 + (abs % 4);

        const approvedEntry = APPROVED_PRODUCTS_MAP[cleanSlug] || APPROVED_PRODUCTS_MAP[cleanId];
        if (approvedEntry) {
          prod = {
            id: `prod_${cleanSlug}`,
            slug: cleanSlug,
            name: approvedEntry.name,
            price: resolveFounderCategoryPrice(approvedEntry.name, approvedEntry.category, approvedEntry.price || 29.99),
            image: approvedEntry.image,
            images: [approvedEntry.image],
            category: approvedEntry.category,
            badge: approvedEntry.badge,
            surpriseType: approvedEntry.surpriseType,
            surpriseValue: approvedEntry.surpriseValue,
            rating: fallbackRating,
            reviewCount: fallbackCount,
            inStock: true,
            isBestSeller: true,
            description: `Handcrafted ${approvedEntry.name} with guaranteed surprise inside.`,
          };
          productMap.set(cleanId, prod);
          cacheProduct(prod);
        } else {
          const title = cleanSlug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
          const isCash = cleanSlug.includes('cash');
          const isBath = cleanSlug.includes('bath') || cleanSlug.includes('bomb');
          const isWax = cleanSlug.includes('melt') || cleanSlug.includes('wax');
          const isSoap = cleanSlug.includes('soap');
          const isSlime = cleanSlug.includes('slime');
          const isCandy = cleanSlug.includes('candy');
          const isChoc = cleanSlug.includes('choc');
          const isCard = cleanSlug.includes('card');

          let cat = 'Candles';
          let badge = isCash ? 'CASH SURPRISE' : 'JEWELRY CANDLES';
          if (isBath) { cat = 'Bath + Bombs'; badge = isCash ? 'CASH BATH BOMB' : 'JEWELRY BATH BOMB'; }
          else if (isWax) { cat = 'Wax Melts'; badge = isCash ? 'CASH WAX MELT' : 'JEWELRY WAX MELT'; }
          else if (isSoap) { cat = 'Soaps'; badge = 'CASH SOAPS'; }
          else if (isCandy) { cat = 'Candy'; badge = cleanSlug.includes('jewelry') ? 'JEWELRY CANDY' : 'CASH CANDY'; }
          else if (isChoc) { cat = 'Chocolates'; badge = cleanSlug.includes('jewelry') ? 'JEWELRY CHOCOLATES' : 'CASH CHOCOLATES'; }
          else if (isSlime) { cat = 'Slimes'; badge = cleanSlug.includes('jewelry') ? 'JEWELRY SLIMES' : 'CASH SLIMES'; }
          else if (isCard) { cat = 'Greeting Cards'; badge = cleanSlug.includes('jewelry') ? 'JEWELRY CARDS' : 'CASH CARDS'; }

          const jcImg =
            getCashCandlePrimaryImage(cleanSlug, title, cleanSlug) ||
            getJewelryCandlePrimaryImage(cleanSlug, title, cleanSlug);
          const fallbackImg = getCategoryDefaultImage(cleanSlug);
          prod = {
            id: `prod_${cleanSlug}`,
            slug: cleanSlug,
            name: title,
            price: resolveFounderCategoryPrice(title, cat, 28.99),
            category: cat,
            badge: badge,
            image: jcImg || fallbackImg,
            surpriseType: isCash ? 'cash' : 'jewelry',
            surpriseValue: isCash ? 'Real Cash inside up to $2,500' : 'Jewelry inside worth $10 - $7,500',
            rating: fallbackRating,
            reviewCount: fallbackCount,
            inStock: true,
            isBestSeller: true,
            description: `Handcrafted ${title} with guaranteed surprise inside.`,
          };
          productMap.set(cleanId, prod);
          if (jcImg) {
            cacheProduct(prod);
          }
        }
      }
      if (prod && !seen.has(prod.id)) {
        seen.add(prod.id);
        resolved.push(prod);
      }
    });

    return resolved;
  },

  /**
   * Retrieves featured bestseller products directly from live catalog.
   */
  async getFeaturedProducts(limit = 8): Promise<Product[]> {
    const cacheKey = `featured_prods_${limit}`;
    const cached = queryCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < QUERY_CACHE_TTL_MS) {
      return cached.result;
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 1500);

      const res = await apiClient.get<any>(
        '/api/products',
        {
          featured: true,
          limit,
          sortBy: 'bestseller',
        },
        { signal: controller.signal }
      );
      clearTimeout(timeoutId);

      const rawProducts = res?.data?.products || [];
      if (rawProducts.length > 0) {
        const products = deduplicateProducts(rawProducts.map(mapRowToProduct));
        queryCache.set(cacheKey, { result: products, timestamp: Date.now() });
        return products;
      }
    } catch {
      // Backend unavailable; fall back to local unified catalog
    }

    const catalog = getUnifiedCatalog();
    const fallback = catalog.filter((p) => p.isBestSeller).slice(0, limit);
    const finalFeatured = fallback.length > 0 ? fallback : catalog.slice(0, limit);
    queryCache.set(cacheKey, { result: finalFeatured, timestamp: Date.now() });
    return finalFeatured;
  },

  /**
   * Retrieves products for homepage collections.
   */
  async getHomepageCollectionProducts(
    collection: 'cash-candles' | 'trending' | 'zodiac',
    limit = 8
  ): Promise<Product[]> {
    const cacheKey = `hp_collection_${collection}_${limit}`;
    const cached = queryCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < QUERY_CACHE_TTL_MS) {
      return cached.result.products;
    }

    try {
      let searchTerm = 'candle';
      if (collection === 'cash-candles') searchTerm = 'cash candle';
      else if (collection === 'trending') searchTerm = 'jewelry candle';
      else if (collection === 'zodiac') searchTerm = 'zodiac';

      const res = await apiClient.get<any>('/api/products', {
        search: searchTerm,
        limit,
      });
      const rawProducts = res?.data?.products || [];
      if (rawProducts.length > 0) {
        const products = deduplicateProducts(rawProducts.map(mapRowToProduct));
        queryCache.set(cacheKey, {
          result: { products, total: products.length, page: 1, totalPages: 1 },
          timestamp: Date.now(),
        });
        return products;
      }
    } catch (err) {
      console.warn(`Error fetching homepage collection ${collection}:`, err);
    }

    return [];
  },

  /**
   * Loads diverse, distinct products for the home screen.
   */
  async getDiverseFeaturedProducts(limit = 60): Promise<Product[]> {
    const cacheKey = `home_diverse_products_${limit}`;
    const cached = queryCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < QUERY_CACHE_TTL_MS) {
      return cached.result.products;
    }

    try {
      const res = await apiClient.get<any>('/api/products', { limit });
      const rawProducts = res?.data?.products || [];
      if (rawProducts.length > 0) {
        const products = deduplicateProducts(rawProducts.map(mapRowToProduct));
        queryCache.set(cacheKey, {
          result: { products, total: products.length, page: 1, totalPages: 1 },
          timestamp: Date.now(),
        });
        return products;
      }
    } catch (err) {
      console.warn('Error fetching diverse home products:', err);
    }

    return [];
  },

  /**
   * Retrieves collection metadata by handle or ID.
   */
  async getCollectionByHandle(handle: string): Promise<Collection | null> {
    if (!handle) return null;
    const clean = decodeURIComponent(handle).trim().toLowerCase();
    const { override: adminCol } = getAdminCollectionOverride(clean);

    // 1. Check authoritative approved collections first
    const approvedMeta = getApprovedCollectionMeta(clean);
    if (approvedMeta) {
      const category = categoriesData.find(
        (c) =>
          c.slug.toLowerCase() === clean ||
          c.id.toLowerCase() === clean ||
          c.name.toLowerCase() === clean
      );
      const fallbackImg =
        adminCol?.image ||
        (clean === 'soap' || clean === 'soaps'
          ? category?.image || approvedMeta.imageUrl
          : approvedMeta.imageUrl || category?.image) ||
        SIGNATURE_COLLECTION_IMAGES[approvedMeta.canonicalHandle] ||
        SIGNATURE_COLLECTION_IMAGES[clean] ||
        getCategoryDefaultImage(approvedMeta.category || clean);

      return {
        id: approvedMeta.collectionId,
        handle: approvedMeta.canonicalHandle,
        title: adminCol?.name || category?.name || approvedMeta.name,
        bodyHtml: adminCol?.description || category?.description || approvedMeta.description,
        productsCount:
          approvedMeta.canonicalHandle === 'money-soaps'
            ? SOAP_CATALOG_PRODUCTS.length
            : approvedMeta.actualCount,
        imageUrl: fallbackImg,
      };
    }

    // Comprehensive map from navigation slugs to collection handles & keywords
    const ALIAS_MAP: Record<string, string> = {
      'candles': 'candles',
      'wax-melts': 'wax-melts',
      'bath-bombs': 'bath-bombs',
      'soaps': 'money-soaps',
      'soap': 'money-soaps',
      'candy': 'cash-candy',
      'chocolates': 'cash-chocolates',
      'ring-candles': 'jewelry-candles',
      'mystery-rings': 'jewelry-candles',
      'necklace-candles': 'jewelry-candles',
      'bracelet-candles': 'jewelry-candles',
      'earring-candles': 'jewelry-candles',
      'city-cash-chocolates': 'cash-chocolates',
      'gourmet-chocolate-bars': 'cash-chocolates',
      'slimes': 'slimes',
      'cards': 'greeting-cards',
      'greeting-cards': 'greeting-cards',
      'halloween': 'halloween',
      'christmas': 'christmas-candles-1',
      'christmas-candles': 'christmas-candles-1',
      'christmas-candles-1': 'christmas-candles-1',
      'cash-candle': 'cash-candles',
      'cash-candles': 'cash-candles',
      'cash-money-candle': 'cash-money-candles',
      'cash-money-candles': 'cash-money-candles',
      'jewelry-candle': 'jewelry-candles',
      'jewelry-candles': 'jewelry-candles',
      'jewelry-candles-1': 'jewelry-candles',
      'jewellery-candle': 'jewelry-candles',
      'jewellery-candles': 'jewelry-candles',
      'funny-cash-candles': 'funny-candle',
      'funny-candle': 'funny-candle',
      'funny-candles': 'funny-candles',
      'military-cash-candles': 'military-cash-candles',
      'soda-pop-cash-candles': 'soda-pop-candles-soda-candles-soda-cash-candles-soda-money-candles',
      'cereal-bowl-candles': 'cereal-candles-cereal-cash-candles',
      'cereal-bowl-candles-cereal-candles': 'cereal-candles-cereal-cash-candles',
      'cereal-cash-candles': 'cereal-candles-cereal-cash-candles',
      'jewelry-cereal-candles': 'jewelry-cereal-candles',
      'coffee-mug-cash-candles': 'cash-coffee-candles-coffee-mug-candles',
      'foodie-cash-candles': 'foodie-jewelry-candles-jewelry-candles-for-foodies',
      'wine-bottle-cash-candles': 'wine-bottle-cash-candles',
      'zodiac-cash-candles': 'zodiac-cash-money-candles',
      'zodiac-cash-money-candles': 'zodiac-cash-money-candles',
      'zodiac-candles': 'zodiac-candles',
      'zodiac': 'zodiac-cash-money-candles',
      'astrology-birthdate-cash-candles': 'astrology-birthdate-cash-candles',
      'anime-cash-candles': 'cash-anime-candles',
      'cash-anime-candles': 'cash-anime-candles',
      'cereal-bowl-wax-melts': 'cereal-bowl-cash-wax-melts-cereal-bowl-melts',
      'cash-wax-melts': 'cash-wax-melts',
      'jewelry-wax-melts': 'jewelry-wax-melts',
      'wax-melt-bundles': 'cash-wax-melt-surprise-bundles',
      'cash-wax-melt-surprise-bundles': 'cash-wax-melt-surprise-bundles',
      'cash-bath-bombs': 'cash-bath-bombs',
      'surprise-rose-bear-cash-bath-bomb-bundle': 'rose-cash-surprise-bear-jumbo-cash-bath-bomb-collection',
      'surprise-rose-bear-bundle': 'rose-cash-surprise-bear-jumbo-cash-bath-bomb-collection',
      'astrology-cash-bath-bombs': 'astrology-cash-bath-bombs',
      'cash-bath-bomb-tube-bundles': 'cash-bath-bombs-bundles',
      'cash-bath-bombs-bundles': 'cash-bath-bombs-bundles',
      'jewelry-bath-bombs': 'jewelry-bath-bombs',
      'cash-sugar-scrubs': 'sugar-scrubs',
      'sugar-scrubs': 'sugar-scrubs',
      'jewelry-sugar-scrubs': 'jewelry-sugar-scrubs-1',
      'cash-bath-soaks': 'money-bath-salts',
      'money-bath-salts': 'money-bath-salts',
      'goat-milk-cash-money-soaps': 'money-soaps',
      'goat-milk-soaps': 'money-soaps',
      'goat-milk-soap': 'money-soaps',
      'smiley-cash-soaps': 'smiley-cash-soaps',
      'smiley-cash-soap': 'smiley-cash-soaps',
      'smiley-soaps': 'smiley-cash-soaps',
      'gummy-surprise-pouches': 'cash-candy',
      'sweet-treat-bundles': 'jewelry-candy',
      'jewelry-candy': 'jewelry-candy',
      'jewellery-candy': 'jewelry-candy',
      'luxury-reveal-gift-boxes': 'cash-chocolates',
      'cash-jewelry': 'jewelry-surprise-mystery-boxes',
      'mens-jewelry': 'jewelry-surprise-mystery-boxes',
      'artisan-herbal-soaps': 'money-soaps',
      'soap-bundles-gift-sets': 'money-soaps',
    };

    const targetHandle = ALIAS_MAP[clean] || clean;
    const targetApprovedMeta = getApprovedCollectionMeta(targetHandle);
    if (targetApprovedMeta) {
      const category = categoriesData.find(
        (c) =>
          c.slug.toLowerCase() === clean ||
          c.id.toLowerCase() === clean ||
          c.name.toLowerCase() === clean
      );
      const fallbackImg =
        targetApprovedMeta.imageUrl ||
        SIGNATURE_COLLECTION_IMAGES[targetApprovedMeta.canonicalHandle] ||
        SIGNATURE_COLLECTION_IMAGES[targetHandle] ||
        category?.image ||
        getCategoryDefaultImage(targetApprovedMeta.category || targetHandle);

      return {
        id: targetApprovedMeta.collectionId,
        handle: targetApprovedMeta.canonicalHandle,
        title: category?.name || targetApprovedMeta.name,
        bodyHtml: category?.description || targetApprovedMeta.description,
        productsCount:
          targetApprovedMeta.canonicalHandle === 'money-soaps'
            ? SOAP_CATALOG_PRODUCTS.length
            : targetApprovedMeta.actualCount,
        imageUrl: fallbackImg,
      };
    }

    // Check categoriesData first
    const matchedCategory = categoriesData.find(
      (c) =>
        c.slug.toLowerCase() === clean ||
        c.slug.toLowerCase() === targetHandle ||
        c.id.toLowerCase() === clean ||
        c.name.toLowerCase() === clean
    );

    const friendlyTitle = (targetHandle || clean)
      .replace(/-/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());

    const fallbackImg =
      adminCol?.image ||
      SIGNATURE_COLLECTION_IMAGES[targetHandle] ||
      matchedCategory?.image ||
      getCategoryDefaultImage(matchedCategory?.name || targetHandle);

    return {
      id: adminCol?.id || matchedCategory?.id || targetHandle,
      handle: adminCol?.slug || targetHandle,
      title: adminCol?.name || matchedCategory?.name || friendlyTitle,
      description:
        adminCol?.description ||
        matchedCategory?.description ||
        `Explore our authentic ${friendlyTitle} collection with guaranteed hidden cash or jewelry surprises inside!`,
      bodyHtml:
        adminCol?.description ||
        matchedCategory?.description,
      productsCount: adminCol?.productCount || matchedCategory?.itemCount || 0,
      imageUrl: fallbackImg,
    };
  },

  /**
   * Retrieves products belonging strictly to a collection via backend API.
   */
  async getProductsByCollection(
    handleOrId: string | Collection,
    params: {
      page?: number;
      limit?: number;
      sort?: 'featured' | 'price-asc' | 'price-desc' | 'newest' | 'best-sellers';
    } = {}
  ): Promise<{
    collection: Collection | null;
    products: Product[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    const page = Math.max(1, params.page || 1);
    const limit = params.limit || (typeof window !== 'undefined' && window.innerWidth >= 1024 ? 8 : 6);

    const col =
      typeof handleOrId === 'object' && handleOrId !== null
        ? (handleOrId as Collection)
        : await this.getCollectionByHandle(handleOrId);

    if (!col) {
      return {
        collection: null,
        products: [],
        total: 0,
        page,
        totalPages: 1,
      };
    }

    const sortOption = params.sort || 'featured';
    const inputHandle = typeof handleOrId === 'string' ? handleOrId.toLowerCase().trim() : col.handle.toLowerCase();
    const approvedMeta =
      getApprovedCollectionMeta(col.handle) ||
      getApprovedCollectionMeta(inputHandle);
    const allowAliasCache =
      !approvedMeta || inputHandle === approvedMeta.canonicalHandle;
    const isDbDriven = DB_DRIVEN_COLLECTIONS.has(
      (approvedMeta?.canonicalHandle || col.handle || inputHandle).toLowerCase()
    );
    const cachePrefix = isDbDriven ? 'col_db_prods_' : 'col_prods_';
    const cacheKey = `${cachePrefix}${col.handle.toLowerCase()}_${page}_${limit}_${sortOption}`;
    const altCacheKey = `${cachePrefix}${inputHandle}_${page}_${limit}_${sortOption}`;

    const cached = queryCache.get(cacheKey) || (allowAliasCache ? queryCache.get(altCacheKey) : undefined);
    if (
      cached &&
      Date.now() - cached.timestamp < QUERY_CACHE_TTL_MS &&
      Array.isArray(cached.result?.products) &&
      cached.result.products.length > 0
    ) {
      return cached.result as any;
    }
    const sessCached =
      getSessionCache<any>(cacheKey) ||
      (allowAliasCache ? getSessionCache<any>(altCacheKey) : null);
    if (sessCached && Array.isArray(sessCached.products) && sessCached.products.length > 0) {
      queryCache.set(cacheKey, { result: sessCached, timestamp: Date.now() });
      queryCache.set(altCacheKey, { result: sessCached, timestamp: Date.now() });
      return sessCached;
    }

    const inflightKey = `${col.handle.toLowerCase()}_${page}_${limit}_${sortOption}`;
    if (inFlightCollectionRequests.has(inflightKey)) {
      return inFlightCollectionRequests.get(inflightKey)!;
    }

    const fetchPromise = (async () => {
      // Database-driven collections: name, description and products come straight from the DB
      const dbHandle = (approvedMeta?.canonicalHandle || col.handle || inputHandle).toLowerCase();
      if (isDbDriven) {
        try {
          const dbRes = await apiClient.get<any>(
            `/api/products/collection/${encodeURIComponent(dbHandle)}`,
            { page, limit, sort: sortOption },
            { timeoutMs: 8000 }
          );
          const dbData = dbRes?.data;
          const rawDbProducts: any[] = dbData?.products || [];
          if (dbData?.collection && rawDbProducts.length > 0) {
            const dbProds = deduplicateProducts(rawDbProducts.map(mapRowToProduct));
            dbProds.forEach((p) => cacheProduct(p));
            const dbTotal: number = dbData.pagination?.total ?? dbProds.length;
            const dbCollection: Collection = {
              ...col,
              id: dbData.collection.id || col.id,
              handle: dbData.collection.slug || col.handle,
              title: dbData.collection.name || col.title,
              bodyHtml: dbData.collection.description || col.bodyHtml,
              imageUrl: dbData.collection.bannerImage || col.imageUrl || dbProds[0]?.image,
              productsCount: dbTotal,
            };
            const dbResult = {
              collection: dbCollection,
              products: dbProds,
              total: dbTotal,
              page,
              totalPages: dbData.pagination?.totalPages || Math.max(1, Math.ceil(dbTotal / limit)),
            };
            queryCache.set(cacheKey, { result: dbResult, timestamp: Date.now() });
            queryCache.set(altCacheKey, { result: dbResult, timestamp: Date.now() });
            return dbResult;
          }
        } catch (err) {
          console.warn(`DB collection fetch failed for ${dbHandle}, using fallback:`, err);
        }
      }

      // Check if this is an approved collection with authoritative product mapping
      if (approvedMeta) {
        const baseHandles = approvedMeta.canonicalHandle === 'money-soaps' && SOAP_CATALOG_PRODUCTS.length > 0
          ? SOAP_CATALOG_PRODUCTS.map((product) => product.slug)
          : approvedMeta.productHandles;
        const allHandles = applyAdminCollectionHandlesSync(baseHandles, [
          inputHandle,
          col.handle,
          col.id,
          approvedMeta.canonicalHandle,
          approvedMeta.collectionId,
        ]);
        const total = allHandles.length;
        const totalPages = Math.max(1, Math.ceil(total / limit));
        let prods: Product[] = [];

        if (sortOption === 'featured') {
          const skip = (page - 1) * limit;
          const pageHandles = allHandles.slice(skip, skip + limit);
          prods = await this.getProductsByIds(pageHandles);

          // Warm cache for next page asynchronously
          if (page < totalPages) {
            const nextSlice = allHandles.slice(skip + limit, skip + 2 * limit);
            if (nextSlice.length > 0) {
              setTimeout(() => {
                this.getProductsByIds(nextSlice).catch(() => { });
              }, 200);
            }
          }
        } else {
          const allProds = deduplicateProducts(await this.getProductsByIds(allHandles));
          const sorted = sortProductsForDisplay(allProds, sortOption);
          const skip = (page - 1) * limit;
          prods = sorted.slice(skip, skip + limit);
        }

        prods = deduplicateProducts(prods);
        prods.forEach((p) => cacheProduct(p));

        const isGoldNuggetFallback = col.imageUrl && col.imageUrl.includes('93d459aa-d530-474d-ba4c-32fb9af4f94c');
        if ((!col.imageUrl || isGoldNuggetFallback) && prods.length > 0 && prods[0].image) {
          col.imageUrl = prods[0].image;
        }
        col.productsCount = total;

        const result = {
          collection: col,
          products: prods,
          total: Math.max(total, prods.length),
          page,
          totalPages,
        };

        // Only persist full complete page results to prevent poisoned partial page caching in sessionStorage
        const expectedCount =
          Math.min(limit, Math.max(0, total - (page - 1) * limit));

        queryCache.set(cacheKey, { result, timestamp: Date.now() });
        queryCache.set(altCacheKey, { result, timestamp: Date.now() });
        if (prods.length >= expectedCount) {
          setSessionCache(cacheKey, result);
          setSessionCache(altCacheKey, result);
        }
        return result;
      }

      try {
        // Map handle to best search keyword for the backend
        const handleLower = col.handle.toLowerCase();
        let searchKeyword = handleLower.replace(/-/g, ' ');

        if (handleLower.includes('cash-candle') || handleLower === 'cash-candles') {
          searchKeyword = 'cash candle';
        } else if (handleLower.includes('cash-money') || handleLower === 'cash-money-candles') {
          searchKeyword = 'cash money candle';
        } else if (handleLower.includes('jewelry-candle') || handleLower === 'jewelry-candles') {
          searchKeyword = 'jewelry candle';
        } else if (handleLower.includes('wax-melt')) {
          searchKeyword = 'wax melt';
        } else if (handleLower.includes('bath-bomb')) {
          searchKeyword = 'bath bomb';
        } else if (handleLower.includes('soap')) {
          searchKeyword = 'soap';
        } else if (handleLower.includes('zodiac')) {
          searchKeyword = 'zodiac';
        } else if (handleLower.includes('halloween')) {
          searchKeyword = 'halloween';
        } else if (handleLower.includes('christmas')) {
          searchKeyword = 'christmas';
        } else if (handleLower.includes('slime')) {
          searchKeyword = 'slime';
        } else if (handleLower.includes('candy')) {
          searchKeyword = 'candy';
        } else if (handleLower.includes('chocolate')) {
          searchKeyword = 'chocolate';
        } else if (handleLower.includes('cereal')) {
          searchKeyword = 'cereal';
        } else if (handleLower.includes('coffee')) {
          searchKeyword = 'coffee';
        } else if (handleLower.includes('funny')) {
          searchKeyword = 'funny';
        } else if (handleLower.includes('military')) {
          searchKeyword = 'military';
        } else if (handleLower.includes('soda')) {
          searchKeyword = 'soda';
        } else if (handleLower.includes('wine')) {
          searchKeyword = 'wine';
        } else if (handleLower.includes('sugar-scrub')) {
          searchKeyword = 'sugar scrub';
        } else if (handleLower.includes('bath-salt') || handleLower.includes('bath-soak') || handleLower.includes('money-bath-salt')) {
          searchKeyword = 'bath salt';
        }

        const backendSort =
          params.sort === 'price-asc'
            ? 'price-asc'
            : params.sort === 'price-desc'
            ? 'price-desc'
            : params.sort === 'best-sellers'
            ? 'bestseller'
            : 'newest';

        const queryParams: Record<string, any> = {
          page,
          limit,
          sortBy: backendSort,
        };

        if (col.handle && col.handle !== 'all') {
          queryParams.category = col.handle;
        }
        if (searchKeyword && searchKeyword !== col.handle) {
          queryParams.search = searchKeyword;
        }

        let res: any;
        try {
          res = await apiClient.get<any>('/api/products', queryParams, { timeoutMs: 8000 });
          if (!Array.isArray(res?.data?.products) || res.data.products.length === 0) {
            res = await apiClient.get<any>(
              '/api/products',
              {
                search: searchKeyword,
                page,
                limit,
                sortBy: backendSort,
              },
              { timeoutMs: 8000 }
            );
          }
        } catch {
          // Fallback with just search if category was not matched
          res = await apiClient.get<any>(
            '/api/products',
            {
              search: searchKeyword,
              page,
              limit,
              sortBy: backendSort,
            },
            { timeoutMs: 8000 }
          );
        }

        const rawProducts: any[] = res?.data?.products || [];
        checkCatalogResponse(rawProducts);
        if (rawProducts.length === 0) {
          throw new Error(`No products returned from API for ${col.handle}`);
        }
        const total: number = res?.data?.pagination?.total ?? rawProducts.length;

        let prods = deduplicateProducts(rawProducts.map(mapRowToProduct));
        prods = sortProductsForDisplay(prods, sortOption);

        // Filter out explicitly excluded defective/hidden designs
        prods = prods.filter((p: Product) => {
          const h = (p.slug || '').toLowerCase();
          const t = (p.name || '').toLowerCase();
          if (
            h.includes('scented-flower') ||
            t.includes('scented flower bouquet') ||
            t.includes('scented flowers bouquet')
          ) {
            return false;
          }
          if (
            h.includes('you-make-me-so-happy') ||
            t.includes('you make me so happy')
          ) {
            return false;
          }
          return true;
        });

        if (col.handle === 'jewelry-candles' || col.title === 'Jewelry Candles') {
          prods = prods.map((p) => ({
            ...p,
            category: 'Jewelry Candles',
            badge: (p.badge && p.badge.toUpperCase() !== 'CANDLES')
              ? p.badge
              : (p.isBestSeller ? 'BESTSELLER' : 'JEWELRY CANDLES'),
          }));
        }

        prods.forEach((p) => cacheProduct(p));

        const isGoldNuggetFallback = col.imageUrl && col.imageUrl.includes('93d459aa-d530-474d-ba4c-32fb9af4f94c');
        if ((!col.imageUrl || isGoldNuggetFallback) && prods.length > 0 && prods[0].image) {
          col.imageUrl = prods[0].image;
        }
        if (total > 0) {
          col.productsCount = total;
        }

        const result = {
          collection: col,
          products: prods,
          total,
          page,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        };

        if (prods.length > 0) {
          queryCache.set(cacheKey, { result, timestamp: Date.now() });
          queryCache.set(altCacheKey, { result, timestamp: Date.now() });
          setSessionCache(cacheKey, result);
          setSessionCache(altCacheKey, result);
        }
        return result;
      } catch (err: any) {
        console.warn(`Error fetching products for collection ${col.handle}:`, err);

        // Graceful offline fallback to static dataset
        const handleLower = col.handle.toLowerCase();
        let fallbackProds = getUnifiedCatalog().filter((p) => {
          if (handleLower === 'all') return true;
          const pCat = (p.category || '').toLowerCase();
          const pName = (p.name || '').toLowerCase();
          const pSlug = (p.slug || '').toLowerCase();
          const pBadge = (p.badge || '').toLowerCase();

          if (handleLower.includes('cash') || handleLower.includes('money')) {
            return p.surpriseType === 'cash' || pName.includes('cash') || pCat.includes('cash') || pBadge.includes('cash');
          }
          if (handleLower.includes('zodiac')) {
            return pName.includes('zodiac') || pBadge.includes('zodiac') || pSlug.includes('zodiac');
          }
          if (handleLower.includes('halloween')) {
            return pName.includes('halloween') || pCat.includes('halloween') || pBadge.includes('halloween');
          }
          if (handleLower.includes('christmas')) {
            return pName.includes('christmas') || pCat.includes('christmas') || pBadge.includes('christmas') || pBadge.includes('holiday');
          }
          if (handleLower.includes('jewelry') || handleLower.includes('jewel')) {
            return p.surpriseType === 'jewelry' || pName.includes('jewelry') || pCat.includes('jewelry');
          }
          if (handleLower.includes('melt')) {
            return pCat.includes('melt') || pName.includes('melt');
          }
          return pCat.includes(handleLower) || pName.includes(handleLower) || pSlug.includes(handleLower);
        });

        if (col.handle === 'jewelry-candles' || col.title === 'Jewelry Candles') {
          fallbackProds = fallbackProds.map((p) => ({
            ...p,
            category: 'Jewelry Candles',
            badge: (p.badge && p.badge.toUpperCase() !== 'CANDLES')
              ? p.badge
              : (p.isBestSeller ? 'BESTSELLER' : 'JEWELRY CANDLES'),
          }));
        }

        fallbackProds = sortProductsForDisplay(fallbackProds, sortOption);
        const total = fallbackProds.length;
        const skip = (page - 1) * limit;
        const paginated = fallbackProds.slice(skip, skip + limit);

        return {
          collection: col,
          products: paginated,
          total,
          page,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        };
      }
    })().finally(() => {
      inFlightCollectionRequests.delete(inflightKey);
    });

    inFlightCollectionRequests.set(inflightKey, fetchPromise);
    return fetchPromise;
  },

  /**
   * Retrieves curated trending products for the Homepage Trending / Best Sellers section.
   */
  async getCuratedTrendingProducts(limit = 10): Promise<Product[]> {
    const cappedLimit = Math.min(10, Math.max(1, limit));
    const cacheKey = `curated_cash_bath_bombs_v6_${cappedLimit}`;
    const cached = queryCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < QUERY_CACHE_TTL_MS) {
      return cached.result as Product[];
    }
    const sessCached = getSessionCache<Product[]>(cacheKey);
    if (sessCached && Array.isArray(sessCached) && sessCached.length > 0) {
      queryCache.set(cacheKey, { result: sessCached, timestamp: Date.now() });
      return sessCached;
    }

    try {
      // 1. Fetch authentic zodiac cash bath bombs from backend
      const apiRes = await this.getProducts({
        searchQuery: 'zodiac-cash-bath-bombs',
        limit: cappedLimit,
      });

      if (apiRes && apiRes.products.length > 0) {
        const products = apiRes.products.slice(0, cappedLimit);
        queryCache.set(cacheKey, { result: products, timestamp: Date.now() });
        setSessionCache(cacheKey, products);
        return products;
      }

      // 2. Try collection handle fallback
      const colRes = await this.getProductsByCollection('cash-bath-bombs', {
        page: 1,
        limit: cappedLimit,
        sort: 'featured',
      });

      if (colRes && colRes.products.length > 0) {
        const products = colRes.products.slice(0, cappedLimit);
        queryCache.set(cacheKey, { result: products, timestamp: Date.now() });
        setSessionCache(cacheKey, products);
        return products;
      }
    } catch (err) {
      console.warn('Error fetching cash bath bombs from backend:', err);
    }

    const catalog = getUnifiedCatalog();
    const bathBombProducts = catalog.filter(
      (p) => (p.category || '').toLowerCase().includes('bath') && (p.name || '').toLowerCase().includes('cash')
    );
    const fallbackProducts = (bathBombProducts.length >= cappedLimit ? bathBombProducts : catalog).slice(0, cappedLimit);
    queryCache.set(cacheKey, { result: fallbackProducts, timestamp: Date.now() });
    return fallbackProducts;
  },

  /**
   * Synchronously retrieves cached products for Shop/general queries across memory, sessionStorage, and localStorage.
   */
  getCachedProducts(params: GetProductsParams = {}): PaginatedProductsResult | null {
    const page = Math.max(1, params.page || 1);
    const limit = params.limit || (typeof window !== 'undefined' && window.innerWidth >= 1024 ? 8 : 6);

    const cacheKey = JSON.stringify({
      page,
      limit,
      category: params.category || 'all',
      search: (params.searchQuery || '').trim().toLowerCase(),
      minPrice: params.minPrice ?? null,
      maxPrice: params.maxPrice ?? null,
      surpriseTypes: (params.surpriseTypes || []).slice().sort(),
      sort: params.sort || 'featured',
    });

    const cached = queryCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < QUERY_CACHE_TTL_MS) {
      return cached.result;
    }
    const sessCached = getSessionCache<PaginatedProductsResult>(cacheKey);
    if (sessCached) {
      queryCache.set(cacheKey, { result: sessCached, timestamp: Date.now() });
      return sessCached;
    }
    return null;
  },

  /**
   * Synchronously retrieves full cached collection result across all tiers (memory, sessionStorage, localStorage)
   * for this exact page and sort. Never synthesizes products from collection artwork.
   */
  getCachedCollectionResult(
    handleOrId: string,
    params: { page?: number; limit?: number; sort?: 'featured' | 'price-asc' | 'price-desc' | 'newest' | 'best-sellers' } = {}
  ): { collection: Collection | null; products: Product[]; total: number; page: number; totalPages: number } | null {
    if (!handleOrId) return null;
    const clean = String(handleOrId).trim().toLowerCase();
    const page = Math.max(1, params.page || 1);
    const limit = params.limit || (typeof window !== 'undefined' && window.innerWidth >= 1024 ? 8 : 6);
    const sort = params.sort || 'featured';
    const approvedMeta = getApprovedCollectionMeta(clean);
    const canonicalHandle = approvedMeta?.canonicalHandle;
    const cachePrefix = DB_DRIVEN_COLLECTIONS.has(canonicalHandle || clean) ? 'col_db_prods_' : 'col_prods_';

    const keysToCheck = [
      `${cachePrefix}${canonicalHandle || clean}_${page}_${limit}_${sort}`,
      !approvedMeta && clean === 'cash-candles' ? `${cachePrefix}cash-money-candles_${page}_${limit}_${sort}` : '',
      !approvedMeta && clean === 'cash-money-candles' ? `${cachePrefix}cash-candles_${page}_${limit}_${sort}` : '',
      !approvedMeta && clean === 'zodiac-cash-money-candles' ? `${cachePrefix}zodiac-cash-candles_${page}_${limit}_${sort}` : '',
      !approvedMeta && clean === 'christmas-candles-1' ? `${cachePrefix}christmas_${page}_${limit}_${sort}` : '',
    ].filter(Boolean);

    const sanitizeResult = (res: any) => {
      if (!res || !Array.isArray(res.products)) return res;
      if (canonicalHandle === 'jewelry-candles' || clean === 'jewelry-candles') {
        res.products = res.products.map(normalizeProductCategory);
      }
      return res;
    };

    for (const key of keysToCheck) {
      const mem = queryCache.get(key);
      if (mem && Date.now() - mem.timestamp < QUERY_CACHE_TTL_MS) {
        return sanitizeResult(mem.result);
      }
      const sess = getSessionCache<any>(key);
      if (sess && sess.products && Array.isArray(sess.products) && sess.products.length > 0) {
        const sanitized = sanitizeResult(sess);
        queryCache.set(key, { result: sanitized, timestamp: Date.now() });
        return sanitized;
      }
      const local = getLocalCache<any>(key);
      if (local && local.products && Array.isArray(local.products) && local.products.length > 0) {
        const sanitized = sanitizeResult(local);
        queryCache.set(key, { result: sanitized, timestamp: Date.now() });
        return sanitized;
      }
    }


    return null;
  },

  /**
   * Synchronously retrieves cached products for a homepage collection across memory, sessionStorage, and localStorage.
   */
  getCachedCollectionProducts(handleOrId: string, limit = 10): Product[] | null {
    if (!handleOrId) return null;
    const clean = String(handleOrId).trim().toLowerCase();
    const res = this.getCachedCollectionResult(clean, { page: 1, limit, sort: 'featured' });
    if (res?.products && res.products.length > 0) {
      return res.products;
    }
    return null;
  },

  /**
   * Synchronously retrieves cached trending products if already in memory or sessionStorage.
   */
  getCachedTrendingProducts(limit = 10): Product[] | null {
    const cappedLimit = Math.min(10, Math.max(1, limit));
    const cacheKey = `curated_cash_bath_bombs_v6_${cappedLimit}`;
    const cached = queryCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < QUERY_CACHE_TTL_MS) {
      return cached.result as Product[];
    }
    const sess = getSessionCache<Product[]>(cacheKey);
    if (sess && Array.isArray(sess) && sess.length > 0) {
      queryCache.set(cacheKey, { result: sess, timestamp: Date.now() });
      return sess;
    }
    return null;
  },

  /**
   * Retrieves related products for a product detail page.
   */
  async getRelatedProducts(product: Product, limit = 4): Promise<Product[]> {
    if (!product) return [];
    try {
      const res = await this.getProducts({
        category: product.category,
        limit: limit + 6,
      });
      const related = (res.products || []).filter(
        (p: Product) => p.id !== product.id && p.slug !== product.slug
      );
      return deduplicateProducts(related).slice(0, limit);
    } catch {
      return [];
    }
  },

  /**
   * Caches a product in memory for immediate PDP access.
   */
  cacheProduct(product: Product) {
    cacheProduct(product);
  },

  /**
   * Retrieves a cached product by slug or ID.
   */
  getCachedProduct(identifier: string): Product | null {
    return getCachedProduct(identifier);
  },

  /**
   * Proactively preloads all top navigation collections in the background.
   * Ensures 0ms instant loading when the user clicks on any collection link.
   */
  prefetchCommonCollections(): void {
    if (typeof window === 'undefined') return;

    // Do not congest network on slow 3G/4G or data-saver modes during critical load
    const conn = (navigator as any).connection;
    if (conn && (conn.saveData || conn.effectiveType === '2g' || conn.effectiveType === 'slow-2g')) {
      return;
    }

    const topHandles = [
      'halloween',
      'christmas-candles-1',
      'cash-candles',
      'zodiac-cash-money-candles',
    ];

    const runPrefetch = () => {
      // Execute after page is fully painted and idle
      topHandles.forEach((handle, idx) => {
        setTimeout(() => {
          this.getProductsByCollection(handle, { page: 1, limit: 8, sort: 'featured' }).catch(() => {});
        }, idx * 600);
      });
    };

    // Wait at least 4.5 seconds so Lighthouse and mobile initial LCP finish cleanly
    if (document.readyState === 'complete') {
      setTimeout(runPrefetch, 4500);
    } else {
      window.addEventListener('load', () => {
        setTimeout(runPrefetch, 4500);
      }, { once: true });
    }
  },

  /**
   * Clears the in-memory, session, and local query caches across all tiers.
   */
  clearCache() {
    queryCache.clear();
    productSlugCache.clear();
    inFlightProductListRequests.clear();
    inFlightCollectionRequests.clear();
    unifiedCatalogCache = null;

    if (typeof window !== 'undefined') {
      try {
        const sessionKeys = Object.keys(sessionStorage);
        for (const k of sessionKeys) {
          if (
            k.startsWith(SESSION_CACHE_PREFIX) ||
            k.startsWith('ils_prod_') ||
            k.startsWith('prod_slug_') ||
            k.startsWith('prod_id_') ||
            k.startsWith('col_prods_')
          ) {
            sessionStorage.removeItem(k);
          }
        }
      } catch {}

      try {
        const localKeys = Object.keys(localStorage);
        for (const k of localKeys) {
          if (
            k.startsWith(LOCAL_STORAGE_PREFIX) ||
            k.startsWith('ils_prod_') ||
            k.startsWith('prod_slug_') ||
            k.startsWith('prod_id_') ||
            k.startsWith('col_prods_')
          ) {
            localStorage.removeItem(k);
          }
        }
      } catch {}
    }
  },
};

if (typeof window !== 'undefined') {
  window.addEventListener('ils_catalog_updated', () => {
    productService.clearCache();
  });
  window.addEventListener('ils_admin_updated', () => {
    productService.clearCache();
  });
}

