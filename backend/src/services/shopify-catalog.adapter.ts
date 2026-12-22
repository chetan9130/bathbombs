import { ProductStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';
import {
  ListProductsQueryDTO,
  ProductOptionDTO,
  ProductResponseDTO,
  ProductVariantDTO,
  ScentOption,
} from '../types/product.types';

let cachedIsShopifySchema: boolean | null = null;

/**
 * Detects once whether the connected PostgreSQL database uses the hosted Shopify import
 * schema (`products.product_id`, `products.handle`, `collections.collection_id`) rather
 * than the Prisma camelCase application schema (`products.id`, `products.slug`).
 */
export async function isShopifyImportSchema(): Promise<boolean> {
  if (cachedIsShopifySchema !== null) return cachedIsShopifySchema;
  try {
    const rows = await prisma.$queryRawUnsafe<Array<{ column_name: string }>>(`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'products'
        AND column_name IN ('id', 'product_id')
    `);
    const names = new Set(rows.map((r) => r.column_name));
    cachedIsShopifySchema = names.has('product_id') && !names.has('id');
  } catch {
    cachedIsShopifySchema = false;
  }
  return cachedIsShopifySchema;
}

const COLLECTION_SLUG_ALIASES: Record<string, string> = {
  'cereal-bowl-candles': 'cereal-candles-cereal-cash-candles',
  'cereal-bowl-wax-melts': 'cereal-bowl-cash-wax-melts-cereal-bowl-melts',
  'cereal-bowl-jewelry-wax-melts': 'cereal-bowl-cash-wax-melts-cereal-bowl-melts',
  'goat-milk-soaps': 'money-soaps',
  'cash-soap': 'money-soaps',
  'cash-soaps': 'money-soaps',
  soap: 'money-soaps',
  soaps: 'money-soaps',
  'cash-slimes': 'cash-slimes-a-cash-surprise-in-every-jar-of-slime',
  slimes: 'cash-slimes-a-cash-surprise-in-every-jar-of-slime',
  'jewelry-slimes': 'jewelry-slimes-a-jewelry-surprise-in-every-jar-of-slime',
  'cash-cards': 'funny-cash-greeting-cards',
  'greeting-cards': 'funny-cash-greeting-cards',
  cards: 'funny-cash-greeting-cards',
  'christmas-candles': 'christmas-candles-1',
  christmas: 'christmas-candles-1',
  'cash-jewelry': 'jewelry-candles',
  'mens-jewelry': 'jewelry',
  'bath-soaks': 'money-bath-salts',
};

function stripHtml(html: string | null | undefined): string {
  if (!html) return '';
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function buildShortDescription(html: string | null | undefined, fallbackTitle: string): string {
  const plain = stripHtml(html);
  if (!plain) return fallbackTitle;
  return plain.length > 220 ? `${plain.slice(0, 217).trimEnd()}...` : plain;
}

function inferSurprise(title: string, handle: string, tags: string | null): { type: string; value: string; badge: string } {
  const hay = `${title} ${handle} ${tags || ''}`.toLowerCase();
  if (hay.includes('cash') || hay.includes('money')) {
    return {
      type: 'cash',
      value: 'Real Cash $2 - $2,500 inside',
      badge: 'REAL CASH INSIDE',
    };
  }
  return {
    type: 'jewelry',
    value: 'Real Jewelry $15 - $7,500 inside',
    badge: 'REAL JEWELRY INSIDE',
  };
}

function inferFallbackProductImage(title: string, handle: string, category: string | null, collections: Array<any>): string {
  for (const c of collections) {
    if (c?.image_url && typeof c.image_url === 'string' && c.image_url.trim()) {
      return c.image_url.trim();
    }
  }
  const hay = `${title} ${handle} ${category || ''}`.toLowerCase();
  if (/greeting\s*card|funny.*card|card/.test(hay)) {
    return 'https://cdn.shopify.com/s/files/1/0172/4672/products/1_Mockup_JC_6102e344-9f87-4b84-9e1b-c778cb41bf47.jpg?v=1666076492';
  }
  if (/bath\s*bomb|bath\s*soak|bath\s*salt|sugar\s*scrub/.test(hay)) {
    return '/assets/bathbombs/col-classic.jpg';
  }
  if (/wax\s*melt|mega\s*melt/.test(hay)) {
    return 'https://cdn.shopify.com/s/files/1/0172/4672/products/Layer_18127.jpg?v=1571262735';
  }
  if (/soap/.test(hay)) {
    return 'https://cdn.shopify.com/s/files/1/0172/4672/files/birthday_cake_goat_milk_soap.jpg?v=1765676460';
  }
  if (/slime/.test(hay)) {
    return 'https://cdn.shopify.com/s/files/1/0172/4672/products/Layer_35_ef01ef7d-73e0-4d37-a605-8654801d6d6c.png?v=1571262743';
  }
  if (/chocolate/.test(hay)) {
    return 'https://cdn.shopify.com/s/files/1/0172/4672/products/26_Mockup_Jewelry_JewelryCandles_3bd059d9-6d69-46c1-a27f-c03042776d34.jpg?v=1588100976';
  }
  if (/candy|candies/.test(hay)) {
    return 'https://cdn.shopify.com/s/files/1/0172/4672/products/6_Mockup_Jewelry_JewelryCandles_53ca8ed3-5b62-4776-9e49-c61749367860.jpg?v=1588145487';
  }
  return 'https://cdn.shopify.com/s/files/1/0172/4672/files/fresh-cut-roses-jewelry-candle-two-flames.png?v=1791140724';
}

function formatShopifyRow(row: any): ProductResponseDTO {
  const rawImages: Array<{ image_url?: string }> = Array.isArray(row.product_images) ? row.product_images : [];
  const rawVariants: Array<any> = Array.isArray(row.product_variants) ? row.product_variants : [];
  const rawOptions: Array<any> = Array.isArray(row.product_options) ? row.product_options : [];
  const rawCollections: Array<any> = Array.isArray(row.product_collections) ? row.product_collections : [];

  const imageSet = new Set<string>();
  for (const img of rawImages) {
    if (img?.image_url && typeof img.image_url === 'string') imageSet.add(img.image_url);
  }
  for (const v of rawVariants) {
    if (v?.image_url && typeof v.image_url === 'string') imageSet.add(v.image_url);
  }
  if (imageSet.size === 0) {
    imageSet.add(
      inferFallbackProductImage(
        String(row.title || ''),
        String(row.handle || ''),
        row.category_name || row.product_type || null,
        rawCollections
      )
    );
  }
  const images = Array.from(imageSet);

  // Build normalized options from product_options + product_option_values
  let options: ProductOptionDTO[] = rawOptions
    .map((o: any, idx: number) => {
      const name = String(o?.source_name || o?.name || `Option ${idx + 1}`).trim();
      const values: string[] = Array.isArray(o?.values)
        ? Array.from(new Set(o.values.map((val: any) => String(val ?? '').trim()).filter(Boolean)))
        : [];
      return {
        id: String(o?.option_key || `${row.product_id}_opt_${idx + 1}`),
        name,
        position: Number(o?.position ?? idx + 1),
        values,
      };
    })
    .filter((o) => o.values.length > 0 && !(o.name.toLowerCase() === 'title' && o.values.length === 1 && o.values[0].toLowerCase() === 'default title'));

  // Synthesize options from variants if product_options table was empty
  if (options.length === 0 && rawVariants.length > 0) {
    const slotDefs: Array<{ nameKey: string; valKey: string; pos: number }> = [
      { nameKey: 'option1_name', valKey: 'option1_value', pos: 1 },
      { nameKey: 'option2_name', valKey: 'option2_value', pos: 2 },
      { nameKey: 'option3_name', valKey: 'option3_value', pos: 3 },
    ];
    for (const slot of slotDefs) {
      const optName = rawVariants.find((v) => v?.[slot.nameKey])?.[slot.nameKey];
      if (!optName) continue;
      const vals = Array.from(
        new Set(rawVariants.map((v) => String(v?.[slot.valKey] ?? '').trim()).filter(Boolean))
      );
      if (vals.length === 0) continue;
      if (String(optName).toLowerCase() === 'title' && vals.length === 1 && vals[0].toLowerCase() === 'default title') {
        continue;
      }
      options.push({
        id: `${row.product_id}_opt_${slot.pos}`,
        name: String(optName).trim(),
        position: slot.pos,
        values: vals,
      });
    }
  }

  // Extract scentOptions, ringSizes, jewelryTypes from options
  const scentOptions: ScentOption[] = [];
  const ringSizesSet = new Set<string>();
  const jewelryTypesSet = new Set<string>();

  for (const opt of options) {
    if (/scent|fragrance/i.test(opt.name)) {
      opt.values.forEach((val, idx) => {
        scentOptions.push({ id: `scent-${idx}-${val.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, name: val });
      });
    }
    if (/ring/i.test(opt.name) || opt.values.some((v) => /^ring\s*size\s*\d+/i.test(v))) {
      for (const val of opt.values) {
        const m = val.match(/\b(5|6|7|8|9|10|11)\b/);
        if (m) ringSizesSet.add(m[1]);
      }
    }
    if (/jewelry/i.test(opt.name)) {
      for (const val of opt.values) {
        if (/surprise/i.test(val)) jewelryTypesSet.add('Surprise Me');
        else if (/necklace/i.test(val)) jewelryTypesSet.add('Necklace');
        else if (/bracelet/i.test(val)) jewelryTypesSet.add('Bracelet');
        else if (/earring/i.test(val)) jewelryTypesSet.add('Earrings');
        else if (/ring/i.test(val)) jewelryTypesSet.add('Ring');
      }
    }
  }

  const productIdKey = String(row.handle || row.product_id);

  // Build variants DTO
  const variants: ProductVariantDTO[] = rawVariants.map((v: any) => {
    const o1n = v?.option1_name ? String(v.option1_name) : null;
    const o1v = v?.option1_value ? String(v.option1_value) : null;
    const o2n = v?.option2_name ? String(v.option2_name) : null;
    const o2v = v?.option2_value ? String(v.option2_value) : null;
    const o3n = v?.option3_name ? String(v.option3_name) : null;
    const o3v = v?.option3_value ? String(v.option3_value) : null;

    const pairs: Array<[string | null, string | null]> = [
      [o1n, o1v],
      [o2n, o2v],
      [o3n, o3v],
    ];
    let scent: string | null = null;
    let ringSize: string | null = null;
    for (const [n, val] of pairs) {
      if (!n || !val) continue;
      if (/scent|fragrance/i.test(n) && !scent) scent = val;
      if (/ring|size/i.test(n) && !ringSize) ringSize = val;
    }

    const rawQty = v?.inventory_qty != null ? Number(v.inventory_qty) : null;
    const isStrictOutOfStock =
      v?.inventory_tracker === 'shopify' &&
      String(v?.inventory_policy || '').toLowerCase() === 'deny' &&
      rawQty !== null &&
      rawQty <= 0;

    const price = Number(v?.price ?? 0);
    const compareRaw = v?.compare_at_price != null ? Number(v.compare_at_price) : null;

    return {
      variantId: String(v.variant_id),
      productId: productIdKey,
      title: [o1v, o2v, o3v].filter(Boolean).join(' / ') || 'Default Title',
      price: Number.isFinite(price) ? price : 0,
      compareAtPrice: compareRaw != null && compareRaw > price ? compareRaw : null,
      sku: v?.sku ? String(v.sku) : null,
      stock: isStrictOutOfStock ? 0 : rawQty && rawQty > 0 ? rawQty : 25,
      inStock: !isStrictOutOfStock,
      ringSize,
      scent,
      option1Name: o1n,
      option1Value: o1v,
      option2Name: o2n,
      option2Value: o2v,
      option3Name: o3n,
      option3Value: o3v,
    };
  });

  const primaryVariant = variants[0];
  const price = primaryVariant ? primaryVariant.price : 0;
  const compareAtPrice = primaryVariant?.compareAtPrice ?? null;
  const totalStock = variants.reduce((sum, v) => sum + (v.stock || 0), 0) || 25;
  const inStock = variants.length === 0 ? true : variants.some((v) => v.inStock !== false);

  const surprise = inferSurprise(String(row.title || ''), String(row.handle || ''), row.tags || null);
  const statusUpper = String(row.status || 'active').toLowerCase() === 'active' ? ProductStatus.ACTIVE : ProductStatus.DRAFT;

  return {
    id: productIdKey,
    name: String(row.title || row.handle || 'Product'),
    slug: String(row.handle || row.product_id),
    shortDescription: buildShortDescription(row.body_html, String(row.title || '')),
    description: row.body_html || null,
    price,
    compareAtPrice,
    imageUrl: images[0] || null,
    images,
    categoryId: row.category_id ? String(row.category_id) : null,
    categoryName: row.category_name ? String(row.category_name) : row.product_type ? String(row.product_type) : 'Bath Bombs',
    badge: surprise.badge,
    rating: 4.9,
    reviewCount: 0,
    stock: totalStock,
    inStock,
    lowStockThreshold: 5,
    sku: primaryVariant?.sku || null,
    isBestSeller: false,
    isNew: false,
    status: statusUpper,
    scentNotes: scentOptions.slice(0, 6).map((s) => s.name),
    scentOptions,
    ringSizes: Array.from(ringSizesSet),
    jewelryTypes: Array.from(jewelryTypesSet),
    options,
    variants,
    limitedBatchInfo: {
      badge: 'Small-Batch Handcrafted',
      urgencyText: 'Made fresh in small batches',
      countdownHours: 4,
      countdownMinutes: 20,
      countdownSeconds: 0,
    },
    surpriseRevealInfo: {
      badge: surprise.badge,
      valueRange: surprise.type === 'cash' ? '$2 – $2,500' : '$15 – $7,500',
      description: surprise.value,
      appraisalCallout: '100% Guaranteed Surprise Inside',
    },
    surpriseType: surprise.type,
    surpriseValue: surprise.value,
    trustBadges: ['Handcrafted in USA', 'Skin-Loving Ingredients', 'Guaranteed Surprise Inside'],
    reviewsSummary: {
      overallRating: 4.9,
      maxRating: 5,
      totalReviews: 0,
      breakdown: [
        { stars: 5, percentage: 92, count: 0 },
        { stars: 4, percentage: 6, count: 0 },
        { stars: 3, percentage: 2, count: 0 },
        { stars: 2, percentage: 0, count: 0 },
        { stars: 1, percentage: 0, count: 0 },
      ],
      appraisedValueRange: surprise.type === 'cash' ? '$2 – $2,500' : '$15 – $7,500',
      guaranteeBadge: '100% Satisfaction Guarantee',
    },
    collections: rawCollections.map((c: any) => ({
      id: String(c.collection_id || c.id || ''),
      name: String(c.title || c.name || ''),
      slug: String(c.handle || c.slug || ''),
    })),
    createdAt: row.created_at ? new Date(row.created_at) : new Date(),
    updatedAt: row.updated_at ? new Date(row.updated_at) : new Date(),
  };
}

const PRODUCT_DETAIL_SELECT_SQL = `
  p.product_id,
  p.handle,
  p.title,
  p.body_html,
  p.vendor,
  p.product_type,
  p.tags,
  p.status,
  p.published,
  p.category_id,
  p.category_name,
  p.created_at,
  p.updated_at,
  COALESCE((
    SELECT jsonb_agg(jsonb_build_object('image_url', i.image_url, 'position', i.position, 'alt_text', i.alt_text) ORDER BY i.position ASC NULLS LAST, i.id ASC)
    FROM product_images i
    WHERE i.product_id = p.product_id
  ), '[]'::jsonb) AS product_images,
  COALESCE((
    SELECT jsonb_agg(jsonb_build_object(
      'option_key', o.option_key,
      'source_name', o.source_name,
      'position', o.position,
      'values', COALESCE((
        SELECT jsonb_agg(ov.value ORDER BY ov.id ASC)
        FROM product_option_values ov
        WHERE ov.product_id = p.product_id AND ov.option_key = o.option_key
      ), '[]'::jsonb)
    ) ORDER BY o.position ASC NULLS LAST)
    FROM product_options o
    WHERE o.product_id = p.product_id
  ), '[]'::jsonb) AS product_options,
  COALESCE((
    SELECT jsonb_agg(jsonb_build_object(
      'variant_id', v.variant_id,
      'position', v.position,
      'sku', v.sku,
      'option1_name', v.option1_name,
      'option1_value', v.option1_value,
      'option2_name', v.option2_name,
      'option2_value', v.option2_value,
      'option3_name', v.option3_name,
      'option3_value', v.option3_value,
      'image_url', v.image_url,
      'price', v.price,
      'compare_at_price', v.compare_at_price,
      'inventory_qty', v.inventory_qty,
      'inventory_tracker', v.inventory_tracker,
      'inventory_policy', v.inventory_policy
    ) ORDER BY v.position ASC NULLS LAST, v.variant_id ASC)
    FROM product_variants v
    WHERE v.product_id = p.product_id
  ), '[]'::jsonb) AS product_variants,
  COALESCE((
    SELECT jsonb_agg(jsonb_build_object('collection_id', c.collection_id, 'title', c.title, 'handle', c.handle, 'image_url', c.image_url))
    FROM (
      SELECT DISTINCT ON (pc.collection_id) col.collection_id, col.title, col.handle, col.image_url
      FROM product_collections pc
      JOIN collections col ON col.collection_id = pc.collection_id
      WHERE pc.product_id = p.product_id
      LIMIT 5
    ) c
  ), '[]'::jsonb) AS product_collections
`;

export async function shopifyGetProductByIdOrSlug(identifier: string): Promise<ProductResponseDTO | null> {
  const clean = identifier.trim();
  if (!clean) return null;
  const rows = await prisma.$queryRawUnsafe<any[]>(
    `
    SELECT ${PRODUCT_DETAIL_SELECT_SQL}
    FROM products p
    WHERE lower(p.handle) = lower($1) OR p.product_id = $1
    LIMIT 1
    `,
    clean
  );
  if (!rows || rows.length === 0) return null;
  return formatShopifyRow(rows[0]);
}

export async function shopifyGetProductsBatch(ids: string[]): Promise<ProductResponseDTO[]> {
  if (!ids || ids.length === 0) return [];
  const cleanIds = ids.map((s) => s.trim()).filter(Boolean);
  if (cleanIds.length === 0) return [];
  const lowerIds = cleanIds.map((s) => s.toLowerCase());

  const rows = await prisma.$queryRawUnsafe<any[]>(
    `
    SELECT ${PRODUCT_DETAIL_SELECT_SQL}
    FROM products p
    WHERE lower(p.handle) = ANY($1::text[]) OR p.product_id = ANY($2::text[])
    `,
    lowerIds,
    cleanIds
  );
  return (rows || []).map(formatShopifyRow);
}

export async function shopifyGetCollectionWithProducts(
  slugOrId: string,
  params: { page?: number; limit?: number; sort?: string } = {}
): Promise<{
  collection: {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    bannerImage: string | null;
    productCount: number;
  };
  products: ProductResponseDTO[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
} | null> {
  const clean = slugOrId.trim();
  const resolved = COLLECTION_SLUG_ALIASES[clean.toLowerCase()] || clean;
  const page = Math.max(1, params.page || 1);
  const limit = Math.max(1, Math.min(100, params.limit || 20));
  const offset = (page - 1) * limit;
  const sort = params.sort || 'featured';

  const colRows = await prisma.$queryRawUnsafe<any[]>(
    `
    SELECT collection_id, handle, title, body_html, image_url, products_count
    FROM collections
    WHERE lower(handle) = lower($1) OR collection_id = $1 OR lower(handle) = lower($2) OR collection_id = $2
    LIMIT 1
    `,
    resolved,
    clean
  );
  if (!colRows || colRows.length === 0) return null;
  const col = colRows[0];

  const countRows = await prisma.$queryRawUnsafe<Array<{ total: number }>>(
    `
    SELECT count(DISTINCT p.product_id)::int AS total
    FROM product_collections pc
    JOIN products p ON p.product_id = pc.product_id
    WHERE pc.collection_id = $1 AND lower(COALESCE(p.status, 'active')) = 'active'
    `,
    col.collection_id
  );
  const total = countRows[0]?.total ?? 0;

  let orderBySql = 'pc.sort_position ASC NULLS LAST, p.created_at DESC NULLS LAST';
  let outerOrderBySql = 'p.sort_position ASC NULLS LAST, p.created_at DESC NULLS LAST';
  if (sort === 'price-asc') {
    orderBySql = '(SELECT MIN(v.price) FROM product_variants v WHERE v.product_id = p.product_id) ASC NULLS LAST';
    outerOrderBySql = 'p.sort_price ASC NULLS LAST';
  } else if (sort === 'price-desc') {
    orderBySql = '(SELECT MIN(v.price) FROM product_variants v WHERE v.product_id = p.product_id) DESC NULLS LAST';
    outerOrderBySql = 'p.sort_price DESC NULLS LAST';
  } else if (sort === 'newest') {
    orderBySql = 'p.created_at DESC NULLS LAST';
    outerOrderBySql = 'p.created_at DESC NULLS LAST';
  }

  const needsPriceSort = sort === 'price-asc' || sort === 'price-desc';
  const productRows = await prisma.$queryRawUnsafe<any[]>(
    `
    WITH dedup AS (
      SELECT DISTINCT ON (p.product_id)
        p.product_id,
        p.handle,
        p.title,
        p.body_html,
        p.vendor,
        p.product_type,
        p.tags,
        p.status,
        p.published,
        p.category_id,
        p.category_name,
        p.created_at,
        p.updated_at,
        pc.sort_position
        ${needsPriceSort ? ', (SELECT MIN(v.price) FROM product_variants v WHERE v.product_id = p.product_id) AS sort_price' : ''}
      FROM product_collections pc
      JOIN products p ON p.product_id = pc.product_id
      WHERE pc.collection_id = $1 AND lower(COALESCE(p.status, 'active')) = 'active'
    ),
    paged AS (
      SELECT *
      FROM dedup p
      ORDER BY ${outerOrderBySql}
      LIMIT $2 OFFSET $3
    )
    SELECT ${PRODUCT_DETAIL_SELECT_SQL}
    FROM paged p
    ORDER BY ${outerOrderBySql}
    `,
    col.collection_id,
    limit,
    offset
  );

  return {
    collection: {
      id: String(col.collection_id),
      name: String(col.title || col.handle),
      slug: String(col.handle),
      description: col.body_html || null,
      bannerImage: col.image_url || null,
      productCount: total,
    },
    products: (productRows || []).map(formatShopifyRow),
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function shopifyListProducts(query: ListProductsQueryDTO): Promise<{
  products: ProductResponseDTO[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
}> {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.max(1, Math.min(100, Number(query.limit) || 20));
  const offset = (page - 1) * limit;

  // If filtering by a specific category/collection slug, delegate to collection lookup first
  if (query.category && !query.search) {
    const colResult = await shopifyGetCollectionWithProducts(String(query.category), {
      page,
      limit,
      sort: query.sortBy || 'featured',
    });
    if (colResult && colResult.products.length > 0) {
      return {
        products: colResult.products,
        pagination: colResult.pagination,
      };
    }
  }

  const whereClauses: string[] = [`lower(COALESCE(p.status, 'active')) = 'active'`];
  const params: any[] = [];

  if (query.search && String(query.search).trim()) {
    params.push(`%${String(query.search).trim()}%`);
    const idx = params.length;
    whereClauses.push(`(p.title ILIKE $${idx} OR p.handle ILIKE $${idx} OR COALESCE(p.tags, '') ILIKE $${idx})`);
  }

  if (query.category && String(query.category).trim()) {
    params.push(`%${String(query.category).trim().replace(/-/g, ' ')}%`);
    const idx = params.length;
    whereClauses.push(`(COALESCE(p.category_name, '') ILIKE $${idx} OR COALESCE(p.product_type, '') ILIKE $${idx} OR p.title ILIKE $${idx})`);
  }

  const whereSql = whereClauses.join(' AND ');

  const countRows = await prisma.$queryRawUnsafe<Array<{ total: number }>>(
    `SELECT count(*)::int AS total FROM products p WHERE ${whereSql}`,
    ...params
  );
  const total = countRows[0]?.total ?? 0;

  let orderBySql = 'p.created_at DESC NULLS LAST';
  if (query.sortBy === 'price-asc') {
    orderBySql = '(SELECT MIN(v.price) FROM product_variants v WHERE v.product_id = p.product_id) ASC NULLS LAST';
  } else if (query.sortBy === 'price-desc') {
    orderBySql = '(SELECT MIN(v.price) FROM product_variants v WHERE v.product_id = p.product_id) DESC NULLS LAST';
  }

  params.push(limit, offset);
  const limIdx = params.length - 1;
  const offIdx = params.length;

  const rows = await prisma.$queryRawUnsafe<any[]>(
    `
    WITH paged AS (
      SELECT p.*
      FROM products p
      WHERE ${whereSql}
      ORDER BY ${orderBySql}
      LIMIT $${limIdx} OFFSET $${offIdx}
    )
    SELECT ${PRODUCT_DETAIL_SELECT_SQL}
    FROM paged p
    `,
    ...params
  );

  return {
    products: (rows || []).map(formatShopifyRow),
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}
