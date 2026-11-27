import { afterEach, describe, expect, it, vi } from 'vitest';
import { productService } from './productService';
import { adminService } from './adminService';
import { productsData } from '../data/products';

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  productService.clearCache();
});

describe('soap collection', () => {
  it('uses only the approved soap collection for the Soaps category', async () => {
    const collection = await productService.getCollectionByHandle('soap');

    expect(collection).toMatchObject({
      handle: 'money-soaps',
      title: 'Soaps',
      productsCount: 92,
      imageUrl: '/assets/ilovesurprises/categories/goats_milk_soaps.jpg',
    });
  });

  it('shows all available soap catalog products and excludes other categories', async () => {
    const soapProducts = productsData.filter(
      (product) => product.category?.trim().toLowerCase() === 'soaps'
    );
    const getProductsByIds = vi
      .spyOn(productService, 'getProductsByIds')
      .mockImplementation(async (slugs) =>
        slugs
          .map((slug) => soapProducts.find((product) => product.slug === slug))
          .filter((product): product is (typeof soapProducts)[number] => Boolean(product))
      );

    const result = await productService.getProductsByCollection('soap', {
      page: 1,
      limit: 100,
    });

    expect(result.total).toBe(92);
    expect(result.products).toHaveLength(92);
    expect(result.products.every((product) => product.category === 'Soaps')).toBe(true);
    expect(getProductsByIds).toHaveBeenCalledWith(soapProducts.map((product) => product.slug));
  });

  it('provides the local soap collection immediately while the server refreshes', () => {
    const placeholder = productService.getCollectionPlaceholder('soap', {
      page: 1,
      limit: 15,
      sort: 'featured',
    });

    expect(placeholder?.products).toHaveLength(15);
    expect(placeholder?.total).toBe(92);
    expect(placeholder?.products.every((product) => product.category === 'Soaps')).toBe(true);
  });

  it('provides local category products while the product list loads', () => {
    const placeholder = productService.getProductsPlaceholder({
      page: 1,
      limit: 15,
      category: 'Soaps',
    });

    expect(placeholder?.products.length).toBeGreaterThan(0);
    expect(placeholder?.products.every((product) => product.category === 'Soaps')).toBe(true);
  });

  it('does not hydrate the category from a stale broad-search cache entry', () => {
    const staleResult = {
      collection: { handle: 'soap', title: 'Soaps' },
      products: [{ name: 'Cash Bath Bomb' }],
      total: 32379,
      page: 1,
      totalPages: 2159,
    };
    const cacheKey = 'ils_prod_qcache_v7_col_prods_soap_1_15_featured';

    sessionStorage.setItem(
      cacheKey,
      JSON.stringify({ data: staleResult, timestamp: Date.now() })
    );

    expect(
      productService.getCachedCollectionResult('soap', {
        page: 1,
        limit: 15,
        sort: 'featured',
      })
    ).not.toEqual(staleResult);

    sessionStorage.removeItem(cacheKey);
  });

  it('keeps Cash Slimes and Slimes collections strictly limited to authentic slime products', async () => {
    const cashSlimesCol = await productService.getCollectionByHandle(
      'cash-slimes-a-cash-surprise-in-every-jar-of-slime'
    );
    expect(cashSlimesCol?.productsCount).toBe(8);
    expect(cashSlimesCol?.imageUrl).toContain('Layer_35_ef01ef7d-73e0-4d37-a605-8654801d6d6c.png');

    const cashSlimesPlaceholder = productService.getCollectionPlaceholder(
      'cash-slimes-a-cash-surprise-in-every-jar-of-slime',
      { page: 1, limit: 20 }
    );
    expect(cashSlimesPlaceholder?.total).toBe(8);
    expect(cashSlimesPlaceholder?.products).toHaveLength(8);
    expect(
      cashSlimesPlaceholder?.products.every(
        (p) => p.category === 'Slimes' && p.name.toLowerCase().includes('slime')
      )
    ).toBe(true);

    const allSlimesPlaceholder = productService.getCollectionPlaceholder('slimes', {
      page: 1,
      limit: 120,
    });
    expect(allSlimesPlaceholder?.total).toBe(114);
    expect(
      allSlimesPlaceholder?.products.some((p) => p.slug.includes('mystery-jewelry-surprise'))
    ).toBe(false);
  });

  it('synchronizes Admin Panel collection and product edits immediately with the storefront', async () => {
    // 1. Admin edits product price and name
    adminService._recordProductMutation('birthday-cake-cash-slime', {
      name: 'Birthday Cake Cash Slime — Deluxe Edition',
      price: 24.99,
    });
    productService.clearCache();

    const updatedProd = productService.getCachedProduct('birthday-cake-cash-slime');
    expect(updatedProd?.name).toBe('Birthday Cake Cash Slime — Deluxe Edition');
    expect(updatedProd?.price).toBe(24.99);

    // 2. Admin unlinks a product from Cash Slimes collection
    adminService._recordCollectionProductSync(
      'cash-slimes-a-cash-surprise-in-every-jar-of-slime',
      'birthday-cake-cash-slime',
      'remove'
    );
    productService.clearCache();

    const afterRemove = productService.getCollectionPlaceholder(
      'cash-slimes-a-cash-surprise-in-every-jar-of-slime',
      { page: 1, limit: 20 }
    );
    expect(afterRemove?.total).toBe(7);
    expect(afterRemove?.products.some((p) => p.slug === 'birthday-cake-cash-slime')).toBe(false);
  });
});
