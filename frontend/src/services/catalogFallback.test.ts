import { afterEach, expect, it, vi } from 'vitest';
import { apiClient } from './apiClient';
import { productService } from './productService';
import { productsData } from '../data/products';

afterEach(() => vi.restoreAllMocks());

it('uses catalog products when an older API returns its demo candle listing', async () => {
  const demoIds = [
    'prod-halloween-bath-bomb-01', 'prod-christmas-x-02',
    'prod-cash-candles-03', 'prod-zodiac-cash-04',
  ];
  vi.spyOn(apiClient, 'get').mockResolvedValue({
    data: { products: demoIds.map(id => ({ id })), pagination: { total: 4 } },
  });
  const result = await productService.getProductsByCollection(
    { id: 'candles', handle: 'candles', title: 'Candles', productsCount: 0 },
    { page: 1, limit: 8 },
  );
  expect(result.total).toBeGreaterThan(4);
  expect(result.products).toHaveLength(8);
  for (const product of result.products) {
    expect(productsData.some(p => p.id === product.id && p.image === product.image)).toBe(true);
  }
});
