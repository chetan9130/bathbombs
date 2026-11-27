import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useProducts, useProductsByCollection } from './useProducts';
import { productService } from '../services/productService';
import { APPROVED_COLLECTIONS_MAP } from '../data/approvedCollectionsData';
import { productsData } from '../data/products';

let root: Root;
let container: HTMLDivElement;
let client: QueryClient;
beforeEach(() => {
  (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
  localStorage.clear();
  sessionStorage.clear();
  productService.clearCache();
  container = document.createElement('div');
  root = createRoot(container);
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
});
afterEach(async () => {
  await act(async () => root.unmount());
  client.clear();
  vi.restoreAllMocks();
});

function Probe({ handle, page = 1 }: { handle: string; page?: number }) {
  const result = useProductsByCollection(handle, { page, limit: 8 });
  return <div>{result.isLoading ? 'loading' : result.products.map(p => p.slug).join(',')}</div>;
}
async function render(handle: string, page = 1) {
  await act(async () => {
    root.render(<QueryClientProvider client={client}><Probe handle={handle} page={page} /></QueryClientProvider>);
  });
}

describe('catalog loading without substitute products', () => {
  it('never synthesizes a cold collection page for any approved collection or alias', () => {
    for (const meta of Object.values(APPROVED_COLLECTIONS_MAP)) {
      for (const handle of new Set([meta.canonicalHandle, ...meta.aliases])) {
        for (const sort of ['featured', 'price-asc', 'price-desc', 'newest'] as const) {
          for (let page = 1; page <= Math.max(1, Math.ceil(meta.productHandles.length / 8)); page++) {
            expect(productService.getCachedCollectionResult(handle, { page, limit: 8, sort }), `${handle}/${page}/${sort}`).toBeNull();
          }
        }
      }
    }
  });

  it('shows skeleton state during a delayed cereal request, then only the returned products', async () => {
    let resolve!: (value: any) => void;
    vi.spyOn(productService, 'getProductsByCollection').mockReturnValue(new Promise(r => { resolve = r; }));
    const placeholder = vi.spyOn(productService, 'getCollectionPlaceholder');
    await render('cereal-bowl-wax-melts');
    expect(container.textContent).toBe('loading');
    expect(placeholder).not.toHaveBeenCalled();
    await act(async () => {
      resolve({ collection: null, products: [productsData[0]], total: 1, page: 1, totalPages: 1 });
      await new Promise(r => setTimeout(r, 20));
    });
    expect(container.textContent).toBe(productsData[0].slug);
  });

  it('does not carry previous cards into another collection or page', async () => {
    vi.spyOn(productService, 'getProductsByCollection')
      .mockResolvedValueOnce({ collection: null, products: [productsData[0]], total: 20, page: 1, totalPages: 3 })
      .mockImplementation(() => new Promise(() => {}));
    await render('first');
    await act(async () => { await new Promise(r => setTimeout(r, 20)); });
    expect(container.textContent).toBe(productsData[0].slug);
    await render('first', 2);
    expect(container.textContent).toBe('loading');
    await render('second');
    expect(container.textContent).toBe('loading');
  });

  it('does not show local catalog guesses while shop results load', async () => {
    vi.spyOn(productService, 'getProducts').mockImplementation(() => new Promise(() => {}));
    const placeholder = vi.spyOn(productService, 'getProductsPlaceholder');
    function ShopProbe() {
      const result = useProducts({ searchQuery: 'cereal' });
      return createElement('div', null, result.isLoading ? 'loading' : result.products.length);
    }
    await act(async () => root.render(<QueryClientProvider client={client}><ShopProbe /></QueryClientProvider>));
    expect(container.textContent).toBe('loading');
    expect(placeholder).not.toHaveBeenCalled();
  });
});
