import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { ArrowRight } from 'lucide-react';
import { productService } from '../../services/productService';
import { deduplicateProducts } from '../../utils/productUtils';
import { ProductCard } from '../products/ProductCard';
import { ProductCardSkeleton } from '../ui/ProductCardSkeleton';
import type { Product, CartItem } from '../../types';

interface FeaturedProductsProps {
  cart?: CartItem[];
  wishlistIds?: string[];
  searchQuery?: string;
  selectedCategory?: string;
  isLoading?: boolean;
  onSelectCategory?: (category: string) => void;
  onSelectCollection?: (handle: string) => void;
  onNavigateToShop?: () => void;
  onAddToCart?: (product: Product) => void;
  onUpdateQuantity?: (productId: string, delta: number) => void;
  onWishlistToggle?: (product: Product) => void;
  onSelectProduct?: (product: Product) => void;
}

const PRIMARY_HANDLE = 'cash-bath-bombs';
const SECONDARY_HANDLE = 'jewelry-bath-bombs';

type SectionStatus = 'loading' | 'success' | 'empty' | 'error';

export const FeaturedProducts: React.FC<FeaturedProductsProps> = ({
  cart = [],
  wishlistIds = [],
  onSelectCollection,
  onNavigateToShop,
  onAddToCart,
  onUpdateQuantity,
  onWishlistToggle,
  onSelectProduct,
}) => {
  const wishlistSet = useMemo(() => new Set(wishlistIds), [wishlistIds]);
  const [showAll, setShowAll] = useState(false);

  const [products, setProducts] = useState<Product[]>(() => {
    const cachedCash = productService.getCachedCollectionProducts(PRIMARY_HANDLE, 25) || [];
    const cachedJewelry = productService.getCachedCollectionProducts(SECONDARY_HANDLE, 15) || [];
    const merged = deduplicateProducts([...cachedCash, ...cachedJewelry]);
    return merged.slice(0, 30);
  });

  const [status, setStatus] = useState<SectionStatus>(() => (products.length > 0 ? 'success' : 'loading'));

  const loadBestSellers = useCallback(() => {
    if (products.length === 0) setStatus('loading');

    Promise.allSettled([
      productService.getProductsByCollection(PRIMARY_HANDLE, { page: 1, limit: 25, sort: 'featured' }),
      productService.getProductsByCollection(SECONDARY_HANDLE, { page: 1, limit: 15, sort: 'featured' }),
    ])
      .then(([cashRes, jewelryRes]) => {
        const cashItems = cashRes.status === 'fulfilled' ? cashRes.value?.products || [] : [];
        const jewelryItems = jewelryRes.status === 'fulfilled' ? jewelryRes.value?.products || [] : [];
        // Interleave cash & jewelry bath bombs so users see rich variety immediately
        const combined: Product[] = [];
        const maxLen = Math.max(cashItems.length, jewelryItems.length);
        for (let i = 0; i < maxLen; i++) {
          if (cashItems[i]) combined.push(cashItems[i]);
          if (jewelryItems[i]) combined.push(jewelryItems[i]);
        }
        const unique = deduplicateProducts(combined).slice(0, 30);
        if (unique.length > 0) {
          setProducts(unique);
          setStatus('success');
        } else {
          setStatus(products.length > 0 ? 'success' : 'empty');
        }
      })
      .catch(() => {
        setStatus(products.length > 0 ? 'success' : 'error');
      });
  }, [products.length]);

  useEffect(() => {
    loadBestSellers();
  }, [loadBestSellers]);

  const handleViewAllClick = () => {
    if (onSelectCollection) {
      onSelectCollection(PRIMARY_HANDLE);
    } else if (onNavigateToShop) {
      onNavigateToShop();
    } else {
      window.history.pushState({ view: 'collection', collectionHandle: PRIMARY_HANDLE }, '', `/collections/${PRIMARY_HANDLE}`);
      window.dispatchEvent(new CustomEvent('ils_route_change', { detail: { route: 'collection', handle: PRIMARY_HANDLE } }));
    }
  };

  const getProductQuantity = (productId: string) =>
    cart.reduce((sum, item) => (item.product.id === productId ? sum + item.quantity : sum), 0);

  const visibleProducts = showAll ? products : products.slice(0, 15);

  return (
    <section
      id="featured"
      data-section="best-sellers"
      aria-label="Best Sellers"
      className="relative max-w-[1320px] mx-auto px-4 sm:px-6 py-6 sm:py-8"
    >
      <div id="best-sellers" className="absolute -top-24" />

      {/* Centered Italic Serif Heading with Flanking Lines + Right Link */}
      <div className="relative flex items-center justify-center mb-6 sm:mb-7">
        <div className="flex items-center justify-center gap-4 sm:gap-6 w-full">
          <span className="h-[1px] flex-1 max-w-[260px] bg-gradient-to-r from-transparent to-[#e8c6d8]" />
          <h2 className="font-hero-serif italic font-bold text-[26px] sm:text-[32px] text-[#a80c55] tracking-tight m-0 text-center shrink-0">
            Best Sellers
          </h2>
          <span className="h-[1px] flex-1 max-w-[260px] bg-gradient-to-l from-transparent to-[#e8c6d8]" />
        </div>

        <button
          type="button"
          onClick={handleViewAllClick}
          className="hidden md:inline-flex items-center gap-1 absolute right-0 text-[13px] font-bold text-[#a80c55] hover:text-[#d60c6b] transition-colors cursor-pointer bg-transparent border-none"
        >
          <span>Shop All Best Sellers</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 5-Column Product Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4">
        {status === 'loading' ? (
          Array.from({ length: 10 }).map((_, i) => <ProductCardSkeleton key={i} />)
        ) : status === 'success' && visibleProducts.length > 0 ? (
          visibleProducts.map((product, index) => (
            <ProductCard
              key={`${product.id || product.slug || product.name}-${index}`}
              product={product}
              cartQuantity={getProductQuantity(product.id)}
              onAddToCart={onAddToCart}
              onUpdateQuantity={onUpdateQuantity}
              onToggleWishlist={() => onWishlistToggle?.(product)}
              onSelectProduct={onSelectProduct}
              isWishlisted={wishlistSet.has(product.id)}
              priority={index < 5}
            />
          ))
        ) : status === 'error' ? (
          <div className="col-span-full py-10 text-center text-sm text-[#6c5d6b]">
            <p className="mb-3">Unable to load bath bomb best sellers right now.</p>
            <button
              type="button"
              onClick={loadBestSellers}
              className="px-5 py-2 rounded-full bg-[#d60c6b] text-white text-xs font-bold cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="col-span-full py-10 text-center text-sm text-[#6c5d6b]">
            No bath bomb products available right now.
          </div>
        )}
      </div>

      {/* Show More / View All Footer Action */}
      {status === 'success' && products.length > 15 && (
        <div className="mt-6 text-center flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setShowAll((prev) => !prev)}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full border border-[#e6b8cf] bg-[#fdf5f9] hover:bg-[#d60c6b] hover:text-white hover:border-[#d60c6b] text-[#a80c55] text-[13px] font-bold transition-all cursor-pointer"
          >
            <span>{showAll ? 'Show Fewer Best Sellers' : `Load More Best Sellers (${products.length - 15} more)`}</span>
          </button>
        </div>
      )}
    </section>
  );
};
