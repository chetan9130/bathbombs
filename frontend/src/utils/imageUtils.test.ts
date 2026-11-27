import { describe, expect, it } from 'vitest';
import { resolveProductImage } from '../services/productService';
import { PRODUCT_IMAGE_UNAVAILABLE } from './imageUtils';

describe('product image identity', () => {
  it.each(['Candles', 'Wax Melts', 'Bath Bombs', 'Soaps', 'Slimes', 'Candy', 'Chocolates', 'Greeting Cards'])(
    'does not replace a missing %s product photo with a category photo', category => {
      expect(resolveProductImage(null, 'Unmapped product', category, 'unmapped-product')).toBe(PRODUCT_IMAGE_UNAVAILABLE);
    }
  );
  it('preserves the actual product image', () => {
    expect(resolveProductImage('/uploads/blue-bowl.jpg', 'Blue Bowl', 'Wax Melts', 'blue-bowl')).toBe('/uploads/blue-bowl.jpg');
  });
});
