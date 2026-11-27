import { randomUUID } from 'crypto';
import { prisma } from '../lib/prisma';
import { formatDbProduct, invalidateProductCaches } from './product.service';

// Curated collections baseline to guarantee exact count and storefront consistency
export const CURATED_COLLECTIONS = [
  {
    id: 'cat-candles',
    dbId: '328912175293',
    name: 'Candles',
    slug: 'candles',
    tagline: '#1 Candle store for premium soy & essential oil candles',
    description: 'Explore our complete handcrafted soy and essential oil candle collections with hidden cash and fine jewelry reveals.',
    productCount: 28878,
    image: '/assets/ilovesurprises/categories/BDayCake.webp',
    featured: true,
    sortOrder: 1,
  },
  {
    id: 'cat-scented-candles',
    dbId: '329211412669',
    name: 'Scented Candles',
    slug: 'scented-candles',
    tagline: 'Artisan aromatic clean-burn candles',
    description: 'Long-lasting clean burn scented candles with surprise reveals inside.',
    productCount: 37228,
    image: '/assets/ilovesurprises/categories/Coke_CSH_Sodapop-CND_JC.jpg',
    featured: true,
    sortOrder: 2,
  },
  {
    id: 'cat-jewelry',
    dbId: '328914501821',
    name: 'Jewelry',
    slug: 'jewelry',
    tagline: 'Certified fine jewelry reveals',
    description: 'Solid 925 sterling silver, 14k gold, and genuine gemstones valued up to $7,500.',
    productCount: 18476,
    image: 'https://cdn.shopify.com/s/files/1/0172/4672/products/Layer_31112.png?v=1571262698',
    featured: true,
    sortOrder: 3,
  },
  {
    id: 'cat-jewelry-candles',
    dbId: '243230834877',
    name: 'Jewelry Candles',
    slug: 'jewelry-candles',
    tagline: 'Luxury jewelry in every candle',
    description: 'Hand-poured aromatic soy candles with a real ring, necklace, or earrings valued up to $7,500 inside.',
    productCount: 100,
    image: 'https://cdn.shopify.com/s/files/1/0172/4672/files/birthday-cake-jewelry-candle-two-flames.png?v=1791140655',
    featured: true,
    sortOrder: 4,
  },
  {
    id: 'cat-cash-candles',
    dbId: '153155665966',
    name: 'Cash Candles',
    slug: 'cash-candles',
    tagline: 'Find real cash ($2–$2,500) inside',
    description: 'The original cash candle experience with real surprise cash bills hidden inside every single jar.',
    productCount: 495,
    image: '/assets/ilovesurprises/categories/cash_candles.jpg',
    featured: true,
    sortOrder: 2,
  },
  {
    id: 'cat-cash-money-candles',
    dbId: '243231195325',
    name: 'Cash Money Candles',
    slug: 'cash-money-candles',
    tagline: 'Authentic cash money reveals',
    description: 'Find real cash money prizes inside premium scented candles with guaranteed reveals.',
    productCount: 76,
    image: '/assets/ilovesurprises/categories/cash_money_candles.jpg',
    featured: true,
    sortOrder: 3,
  },
  {
    id: 'cat-wax-melts',
    dbId: '328914239677',
    name: 'Wax Melts',
    slug: 'wax-melts',
    tagline: 'Scented melts you’ll love',
    description: 'Artisan hand-crafted scented wax melts with hidden surprise treasures.',
    productCount: 8376,
    image: 'https://cdn.shopify.com/s/files/1/0172/4672/products/Layer_163_91c25549-8f86-4ce3-8227-82f5cba35475.jpg?v=1571262688',
    featured: true,
    sortOrder: 4,
  },
  {
    id: 'cat-bath-body',
    dbId: '328913158333',
    name: 'Bath Bombs',
    slug: 'bath-bombs',
    tagline: 'Pamper yourself every day',
    description: 'Soothing bath bombs, comforting hugs and plush bath rituals with pampering surprise reveals.',
    productCount: 9068,
    image: '/assets/ilovesurprises/products/2_Mockup_Jewelry_JewelryCandles_ff0372e7-4dfa-481d-b13c-f0ff63f7313e.jpg',
    featured: true,
    sortOrder: 5,
  },
  {
    id: 'cat-soaps',
    dbId: '293183258813',
    name: 'Soaps',
    slug: 'soap',
    tagline: 'Handmade & skin loving',
    description: 'Ultra-nourishing organic goat milk soaps crafted with essential oils and gentle botanical extracts.',
    productCount: 92,
    image: '/assets/ilovesurprises/categories/goats_milk_soaps.jpg',
    featured: true,
    sortOrder: 6,
  },
  {
    id: 'cat-slimes',
    dbId: '328914043069',
    name: 'Slimes',
    slug: 'slimes',
    tagline: 'Fun, colorful & surprising',
    description: 'Sweet scented gourmet surprise slimes and birthday celebration reveal treats for all ages.',
    productCount: 114,
    image: 'https://cdn.shopify.com/s/files/1/0172/4672/products/Layer_35_ef01ef7d-73e0-4d37-a605-8654801d6d6c.png?v=1571262743',
    featured: true,
    sortOrder: 7,
  },
  {
    id: 'cat-candy',
    dbId: '329665446077',
    name: 'Cash Candy',
    slug: 'candy',
    tagline: 'Sweet surprise cash candy',
    description: 'Artisan sweet treats and candies concealing real surprise cash bills.',
    productCount: 300,
    image: '/assets/ilovesurprises/categories/cash_candy.jpg',
    featured: true,
    sortOrder: 8,
  },
  {
    id: 'cat-jewelry-candy',
    dbId: '162829402158',
    name: 'Jewelry Candy',
    slug: 'jewelry-candy',
    tagline: 'Candy with a jewelry surprise inside',
    description: 'Inspired by the magic and imagination of Charlie and the Chocolate Factory, each Jewelry Candy tube is filled with delicious assorted candy and a genuine jewelry surprise inside.',
    productCount: 28,
    image: '/assets/ilovesurprises/categories/jewelry_candy.jpg',
    featured: true,
    sortOrder: 8,
  },
  {
    id: 'cat-chocolates',
    dbId: '162829631534',
    name: 'Chocolates',
    slug: 'chocolates',
    tagline: 'Decadent chocolate reveals',
    description: 'Rich gourmet Belgian chocolate tubes with hidden surprise treasures.',
    productCount: 28,
    image: '/assets/ilovesurprises/categories/chocolates.jpg',
    featured: true,
    sortOrder: 9,
  },
  {
    id: 'cat-greeting-cards',
    dbId: '328913682621',
    name: 'Greeting Cards',
    slug: 'greeting-cards',
    tagline: 'Cards with real reveals',
    description: 'Hilarious and heartfelt surprise greeting cards with real cash or jewelry inside.',
    productCount: 688,
    image: 'https://cdn.shopify.com/s/files/1/0172/4672/products/JC-GC-TalkTurkeyToMe_d8db5774-554c-433f-8d73-da015ef84927.jpg?v=1571262642',
    featured: true,
    sortOrder: 10,
  },
  {
    id: 'cat-christmas-candles',
    dbId: '155711438894',
    name: 'Christmas Candles',
    slug: 'christmas-candles-1',
    tagline: 'Festive holiday surprise candles',
    description: 'Magical Christmas reveal candles and seasonal celebration scents with hidden treasures.',
    productCount: 98,
    image: 'https://cdn.shopify.com/s/files/1/0172/4672/products/100_Mockup_Jewelry_Jewelry_Candles_73bf4773-502f-4fc2-8345-aeffa4f452fe.jpg?v=1573158519',
    featured: true,
    sortOrder: 11,
  },
];

const collectionProductsCache = new Map<string, { data: any[]; expiresAt: number }>();
const collectionMetadataOverrides = new Map<string, Partial<typeof CURATED_COLLECTIONS[0]> & { orderIndex?: number }>();
const deletedCollectionIds = new Set<string>();
const customCreatedCollections = new Map<string, {
  id: string;
  dbId: string;
  name: string;
  slug: string;
  tagline: string;
  description: string;
  productCount: number;
  image: string;
  featured: boolean;
  orderIndex: number;
}>();

const STRICT_CURATED_COUNT_IDS = new Set(['cat-soaps', 'cat-slimes']);
const SLIME_COLLECTION_DB_IDS = [
  '159751798862', // Cash Slimes
  '162211921998', // Cash Cereal Slimes
  '162212085838', // Jewelry Cereal Slimes
  '292854038717', // Astrology Cash Slimes
  '159753044046', // Jewelry Slimes
];

export class CollectionService {
  /**
   * Returns list of admin collections with product counts.
   */
  async listAdminCollections() {
    // 1. Get database collection counts for curated items
    const dbCollections = await prisma.collections.findMany({
      where: {
        OR: [
          { slug: { in: CURATED_COLLECTIONS.map((c) => c.slug) } },
          { id: { in: CURATED_COLLECTIONS.map((c) => c.dbId) } },
        ],
      },
      include: {
        _count: {
          select: { product_collections: true },
        },
      },
    });

    const dbMapBySlug = new Map(dbCollections.map((c) => [c.slug.toLowerCase(), c]));
    const dbMapById = new Map(dbCollections.map((c) => [c.id, c]));

    const result = CURATED_COLLECTIONS
      .filter((c) => !deletedCollectionIds.has(c.id) && !deletedCollectionIds.has(c.slug))
      .map((c, idx) => {
        const dbMatch = dbMapBySlug.get(c.slug.toLowerCase()) || dbMapById.get(c.dbId);
        const dbCount = dbMatch?._count?.product_collections || 0;
        const finalCount = STRICT_CURATED_COUNT_IDS.has(c.id)
          ? c.productCount
          : Math.max(c.productCount, dbCount);
        const override = collectionMetadataOverrides.get(c.id) || collectionMetadataOverrides.get(c.slug) || {};

        return {
          id: c.id,
          name: override.name ?? dbMatch?.name ?? c.name,
          slug: override.slug ?? dbMatch?.slug ?? c.slug,
          productCount: finalCount,
          featured: override.featured !== undefined ? override.featured : c.featured,
          orderIndex: override.orderIndex ?? (idx + 1),
          image: override.image ?? dbMatch?.bannerImage ?? c.image,
          tagline: override.tagline ?? c.tagline,
          description: override.description ?? dbMatch?.description ?? c.description,
          dbId: dbMatch?.id || c.dbId,
        };
      });

    for (const custom of customCreatedCollections.values()) {
      if (!deletedCollectionIds.has(custom.id) && !deletedCollectionIds.has(custom.slug)) {
        result.push({ ...custom });
      }
    }

    return result.sort((a, b) => (a.orderIndex || 99) - (b.orderIndex || 99));
  }

  /**
   * Creates a new collection in the database and admin list
   */
  async createCollection(data: {
    id?: string;
    name: string;
    slug?: string;
    tagline?: string;
    description?: string;
    image?: string;
    featured?: boolean;
    orderIndex?: number;
  }) {
    const slug = (data.slug || data.name || 'new-collection')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    const id = data.id || `cat-${slug}`;
    let dbId: string = randomUUID();

    try {
      const created = await prisma.collections.upsert({
        where: { slug },
        update: {
          name: data.name,
          description: data.description || data.tagline || null,
          bannerImage: data.image || null,
          isActive: true,
          updatedAt: new Date(),
        },
        create: {
          id: dbId,
          name: data.name,
          slug,
          description: data.description || data.tagline || null,
          bannerImage: data.image || null,
          isActive: true,
          updatedAt: new Date(),
        },
      });
      dbId = created.id;
    } catch (err: any) {
      console.warn('DB createCollection fallback:', err?.message);
    }

    deletedCollectionIds.delete(id);
    deletedCollectionIds.delete(slug);

    const record = {
      id,
      dbId,
      name: data.name,
      slug,
      tagline: data.tagline || 'Curated surprise collection',
      description: data.description || '',
      productCount: 0,
      image: data.image || '/assets/ilovesurprises/categories/Coke_CSH_Sodapop-CND_JC.jpg',
      featured: Boolean(data.featured),
      orderIndex: data.orderIndex || (CURATED_COLLECTIONS.length + customCreatedCollections.size + 1),
    };

    customCreatedCollections.set(id, record);
    collectionProductsCache.clear();
    invalidateProductCaches();
    return record;
  }

  /**
   * Updates an existing collection
   */
  async updateCollection(
    collectionIdOrSlug: string,
    updates: {
      name?: string;
      slug?: string;
      tagline?: string;
      description?: string;
      image?: string;
      featured?: boolean;
      orderIndex?: number;
    }
  ) {
    const curated = CURATED_COLLECTIONS.find(
      (c) => c.id === collectionIdOrSlug || c.slug === collectionIdOrSlug || c.dbId === collectionIdOrSlug
    );
    const key = curated?.id || collectionIdOrSlug;
    const prev = collectionMetadataOverrides.get(key) || {};
    collectionMetadataOverrides.set(key, { ...prev, ...updates });

    if (customCreatedCollections.has(key)) {
      const existing = customCreatedCollections.get(key)!;
      customCreatedCollections.set(key, { ...existing, ...updates });
    }

    const targetDbId = curated?.dbId || collectionIdOrSlug;
    const targetSlug = curated?.slug || collectionIdOrSlug;

    try {
      await prisma.collections.updateMany({
        where: {
          OR: [{ id: targetDbId }, { slug: targetSlug }],
        },
        data: {
          ...(updates.name !== undefined && { name: updates.name }),
          ...(updates.slug !== undefined && { slug: updates.slug }),
          ...(updates.description !== undefined && { description: updates.description }),
          ...(updates.image !== undefined && { bannerImage: updates.image }),
          updatedAt: new Date(),
        },
      });
    } catch (err: any) {
      console.warn('DB updateCollection fallback:', err?.message);
    }

    collectionProductsCache.clear();
    invalidateProductCaches();
    return { id: key, ...updates };
  }

  /**
   * Deletes a collection
   */
  async deleteCollection(collectionIdOrSlug: string) {
    const curated = CURATED_COLLECTIONS.find(
      (c) => c.id === collectionIdOrSlug || c.slug === collectionIdOrSlug || c.dbId === collectionIdOrSlug
    );
    deletedCollectionIds.add(collectionIdOrSlug);
    if (curated) {
      deletedCollectionIds.add(curated.id);
      deletedCollectionIds.add(curated.slug);
    }
    customCreatedCollections.delete(collectionIdOrSlug);

    collectionProductsCache.clear();
    invalidateProductCaches();
    return { success: true, id: collectionIdOrSlug };
  }

  /**
   * Fetches products assigned to a collection
   */
  async getCollectionProducts(collectionIdOrSlug: string, limit = 50) {
    const cacheKey = `${collectionIdOrSlug.toLowerCase()}_${limit}`;
    const cached = collectionProductsCache.get(cacheKey);
    if (cached && Date.now() < cached.expiresAt) {
      return cached.data;
    }

    const slug = collectionIdOrSlug.toLowerCase().replace(/^cat-/, '');
    const curated = CURATED_COLLECTIONS.find(
      (c) => c.id === collectionIdOrSlug || c.slug === slug || c.dbId === collectionIdOrSlug
    );

    const searchSlug = curated?.slug || slug;
    const dbId = curated?.dbId || collectionIdOrSlug;

    try {
      const isSoapCollection =
        curated?.id === 'cat-soaps' ||
        searchSlug === 'soap' ||
        searchSlug === 'soaps' ||
        searchSlug === 'goat-milk-soaps';
      const isSlimeCollection =
        curated?.id === 'cat-slimes' ||
        searchSlug === 'slimes' ||
        searchSlug.includes('slime');

      const whereClause: any = isSoapCollection
        ? {
            product_collections: {
              some: {
                collectionId: '293183258813',
              },
            },
          }
        : isSlimeCollection
        ? {
            product_collections: {
              some: {
                collectionId: {
                  in: searchSlug === 'slimes' ? SLIME_COLLECTION_DB_IDS : [dbId, ...SLIME_COLLECTION_DB_IDS],
                },
              },
            },
            NOT: {
              slug: { contains: 'mystery-jewelry-surprise' },
            },
          }
        : {
            OR: [
              {
                product_collections: {
                  some: {
                    OR: [
                      { collectionId: dbId },
                      { collections: { slug: { equals: searchSlug, mode: 'insensitive' } } },
                      { collections: { name: { contains: curated?.name || searchSlug, mode: 'insensitive' } } },
                    ],
                  },
                },
              },
              { categoryId: collectionIdOrSlug },
              { categories: { slug: { equals: searchSlug, mode: 'insensitive' } } },
              { badge: { contains: curated?.name || searchSlug, mode: 'insensitive' } },
            ],
          };

      const dbProducts = await prisma.products.findMany({
        where: whereClause,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          categories: true,
          product_images: { orderBy: { sortOrder: 'asc' } },
          product_variants: true,
          product_options: {
            include: {
              product_option_values: { orderBy: { sortOrder: 'asc' } },
            },
          },
          product_collections: {
            include: {
              collections: {
                select: { id: true, name: true, slug: true },
              },
            },
            take: 5,
          },
        },
      });

      const formatted = dbProducts.map(formatDbProduct);
      collectionProductsCache.set(cacheKey, { data: formatted, expiresAt: Date.now() + 15 * 60 * 1000 });
      return formatted;
    } catch (err: any) {
      console.warn('DB getCollectionProducts failed, returning cached or empty:', err?.message);
      return [];
    }
  }

  /**
   * Assigns a product to a collection
   */
  async assignProduct(collectionIdOrSlug: string, productId: string) {
    const curated = CURATED_COLLECTIONS.find(
      (c) => c.id === collectionIdOrSlug || c.slug === collectionIdOrSlug || c.dbId === collectionIdOrSlug
    );
    let targetColId = curated?.dbId;

    if (!targetColId) {
      const found = await prisma.collections.findFirst({
        where: {
          OR: [{ id: collectionIdOrSlug }, { slug: collectionIdOrSlug }],
        },
      });
      targetColId = found?.id;
    }

    if (!targetColId) {
      throw new Error(`Collection "${collectionIdOrSlug}" not found in database.`);
    }

    await prisma.product_collections.upsert({
      where: {
        productId_collectionId: {
          productId,
          collectionId: targetColId,
        },
      },
      update: {},
      create: {
        productId,
        collectionId: targetColId,
      },
    });

    collectionProductsCache.clear();
    invalidateProductCaches();
    return { success: true, productId, collectionId: targetColId };
  }

  /**
   * Unassigns a product from a collection
   */
  async unassignProduct(collectionIdOrSlug: string, productId: string) {
    const curated = CURATED_COLLECTIONS.find(
      (c) => c.id === collectionIdOrSlug || c.slug === collectionIdOrSlug || c.dbId === collectionIdOrSlug
    );
    const targetColId = curated?.dbId || collectionIdOrSlug;

    await prisma.product_collections.deleteMany({
      where: {
        productId,
        OR: [
          { collectionId: targetColId },
          { collections: { slug: collectionIdOrSlug } },
        ],
      },
    });

    collectionProductsCache.clear();
    invalidateProductCaches();
    return { success: true, productId, collectionId: targetColId };
  }
}

export const collectionService = new CollectionService();
