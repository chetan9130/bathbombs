import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { ArrowRight } from 'lucide-react';
import { productService } from '../../services/productService';
import { deduplicateProducts } from '../../utils/productUtils';
import { ProductCard } from '../products/ProductCard';
import { ProductCardSkeleton } from '../ui/ProductCardSkeleton';
import type { Product, CartItem } from '../../types';

interface NewArrivalsSectionProps {
  cart?: CartItem[];
  wishlistIds?: string[];
  onSelectCollection?: (handle: string) => void;
  onAddToCart?: (product: Product) => void;
  onUpdateQuantity?: (productId: string, delta: number) => void;
  onWishlistToggle?: (product: Product) => void;
  onSelectProduct?: (product: Product) => void;
}

const NEW_ARRIVAL_HANDLES = [
  'astrology-cash-bath-bombs',
  'cash-bath-bombs-bundles',
  'rose-cash-surprise-bear-jumbo-cash-bath-bomb-collection',
  'money-bath-salts',
];

export const NewArrivalsSection: React.FC<NewArrivalsSectionProps> = ({
  cart = [],
  wishlistIds = [],
  onSelectCollection,
  onAddToCart,
  onUpdateQuantity,
  onWishlistToggle,
  onSelectProduct,
}) => {
  const wishlistSet = useMemo(() => new Set(wishlistIds), [wishlistIds]);
  const [showAll, setShowAll] = useState(false);

  const [products, setProducts] = useState<Product[]>(() => {
    const cached: Product[] = [];
    NEW_ARRIVAL_HANDLES.forEach((h) => {
      const c = productService.getCachedCollectionProducts(h, 10);
      if (c && c.length > 0) cached.push(...c);
    });
    return deduplicateProducts(cached).slice(0, 30);
  });
  const [loading, setLoading] = useState(products.length === 0);

  const loadNewArrivals = useCallback(() => {
    if (products.length === 0) setLoading(true);
    Promise.allSettled(
      NEW_ARRIVAL_HANDLES.map((handle) =>
        productService.getProductsByCollection(handle, { page: 1, limit: 12, sort: 'featured' })
      )
    )
      .then((results) => {
        const buckets = results.map((r) => (r.status === 'fulfilled' ? r.value?.products || [] : []));
        const interleaved: Product[] = [];
        const maxLen = Math.max(0, ...buckets.map((b) => b.length));
        for (let i = 0; i < maxLen; i++) {
          for (const bucket of buckets) {
            if (bucket[i]) interleaved.push(bucket[i]);
          }
        }
        const unique = deduplicateProducts(interleaved).slice(0, 30);
        if (unique.length > 0) setProducts(unique);
      })
      .finally(() => setLoading(false));
  }, [products.length]);

  useEffect(() => {
    loadNewArrivals();
  }, [loadNewArrivals]);

  const handleViewAll = () => {
    if (onSelectCollection) {
      onSelectCollection('astrology-cash-bath-bombs');
    } else {
      window.history.pushState(
        { view: 'collection', collectionHandle: 'astrology-cash-bath-bombs' },
        '',
        '/collections/astrology-cash-bath-bombs'
      );
      window.dispatchEvent(
        new CustomEvent('ils_route_change', { detail: { route: 'collection', handle: 'astrology-cash-bath-bombs' } })
      );
    }
  };

  const getProductQuantity = (productId: string) =>
    cart.reduce((sum, item) => (item.product.id === productId ? sum + item.quantity : sum), 0);

  const visibleProducts = showAll ? products : products.slice(0, 15);

  return (
    <section
      id="new-arrivals"
      aria-label="New Arrivals"
      className="relative max-w-[1320px] mx-auto px-4 sm:px-6 py-6 sm:py-8"
    >
      {/* Centered Italic Serif Heading with Flanking Lines + Right Link */}
      <div className="relative flex items-center justify-center mb-6 sm:mb-7">
        <div className="flex items-center justify-center gap-4 sm:gap-6 w-full">
          <span className="h-[1px] flex-1 max-w-[260px] bg-gradient-to-r from-transparent to-[#e8c6d8]" />
          <h2 className="font-hero-serif italic font-bold text-[26px] sm:text-[32px] text-[#a80c55] tracking-tight m-0 text-center shrink-0">
            New Arrivals
          </h2>
          <span className="h-[1px] flex-1 max-w-[260px] bg-gradient-to-l from-transparent to-[#e8c6d8]" />
        </div>

        <button
          type="button"
          onClick={handleViewAll}
          className="hidden md:inline-flex items-center gap-1 absolute right-0 text-[13px] font-bold text-[#a80c55] hover:text-[#d60c6b] transition-colors cursor-pointer bg-transparent border-none"
        >
          <span>Shop All New Arrivals</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 5-Column Product Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4">
        {loading ? (
          Array.from({ length: 10 }).map((_, i) => <ProductCardSkeleton key={i} />)
        ) : (
          visibleProducts.map((product, index) => (
            <ProductCard
              key={`new-${product.id || product.slug || product.name}-${index}`}
              product={product}
              cartQuantity={getProductQuantity(product.id)}
              onAddToCart={onAddToCart}
              onUpdateQuantity={onUpdateQuantity}
              onToggleWishlist={() => onWishlistToggle?.(product)}
              onSelectProduct={onSelectProduct}
              isWishlisted={wishlistSet.has(product.id)}
              compact
            />
          ))
        )}
      </div>

      {!loading && products.length > 15 && (
        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => setShowAll((prev) => !prev)}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full border border-[#e6b8cf] bg-[#fdf5f9] hover:bg-[#d60c6b] hover:text-white hover:border-[#d60c6b] text-[#a80c55] text-[13px] font-bold transition-all cursor-pointer"
          >
            <span>{showAll ? 'Show Fewer New Arrivals' : `Load More New Arrivals (${products.length - 15} more)`}</span>
          </button>
        </div>
      )}
    </section>
  );
};
