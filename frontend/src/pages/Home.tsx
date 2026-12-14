import React, { useEffect } from 'react';
import { Hero } from '../components/home/Hero';
import { CategorySection } from '../components/home/CategorySection';
import { FeaturedProducts } from '../components/home/FeaturedProducts';
import { SpaPromoBanner } from '../components/home/SpaPromoBanner';
import { NewArrivalsSection } from '../components/home/NewArrivalsSection';
import { ValuePropositionSection } from '../components/home/ValuePropositionSection';
import { ReviewsSection } from '../components/home/ReviewsSection';
import { AffiliateSection } from '../components/home/AffiliateSection';
import { productService } from '../services/productService';
import type { Product, CartItem } from '../types';

interface HomeProps {
  cart?: CartItem[];
  wishlistIds?: string[];
  searchQuery?: string;
  selectedCategory?: string;
  onSelectCategory?: (category: string) => void;
  onSelectCollection?: (handle: string) => void;
  onNavigateToShop?: () => void;
  onViewAllCategories?: () => void;
  onAddToCart: (product: Product) => void;
  onUpdateQuantity: (productId: string, delta: number) => void;
  onWishlistToggle: (product: Product) => void;
  onSelectProduct?: (product: Product) => void;
}

export const Home: React.FC<HomeProps> = ({
  cart = [],
  wishlistIds = [],
  selectedCategory = 'Bath Bombs',
  onSelectCategory,
  onSelectCollection,
  onNavigateToShop,
  onViewAllCategories,
  onAddToCart,
  onUpdateQuantity,
  onWishlistToggle,
  onSelectProduct,
}) => {
  // Pre-warm primary bath bomb collections in idle time
  useEffect(() => {
    const timer = setTimeout(() => {
      productService
        .getProductsByCollection('cash-bath-bombs', { page: 1, limit: 25, sort: 'featured' })
        .catch(() => {});
      productService
        .getProductsByCollection('jewelry-bath-bombs', { page: 1, limit: 15, sort: 'featured' })
        .catch(() => {});
    }, 600);
    return () => clearTimeout(timer);
  }, []);

  return (
    <main className="w-full bg-white overflow-x-hidden animate-in fade-in duration-300">
      {/* 1. Luxury Bath Bombs Hero Carousel + 4-Column Benefit Strip */}
      <Hero />

      {/* 2. Shop by Collection (6 Collection Cards) */}
      <CategorySection
        selectedCategory={selectedCategory}
        onSelectCategory={onSelectCategory}
        onSelectCollection={onSelectCollection}
        onViewAllCategories={onViewAllCategories}
      />

      {/* 3. Best Sellers (Bath Bombs Product Grid) */}
      <FeaturedProducts
        cart={cart}
        wishlistIds={wishlistIds}
        selectedCategory={selectedCategory}
        onSelectCategory={onSelectCategory}
        onSelectCollection={onSelectCollection}
        onNavigateToShop={onNavigateToShop}
        onAddToCart={onAddToCart}
        onUpdateQuantity={onUpdateQuantity}
        onWishlistToggle={onWishlistToggle}
        onSelectProduct={onSelectProduct}
      />

      {/* 4. Mid-Page Spa Experience Promo Banner */}
      <SpaPromoBanner
        onShopNow={() => {
          if (onSelectCollection) {
            onSelectCollection('cash-bath-bombs');
          } else {
            const el = document.getElementById('new-arrivals');
            el?.scrollIntoView({ behavior: 'smooth' });
          }
        }}
      />

      {/* 5. New Arrivals (More Bath Bombs Product Grid) */}
      <NewArrivalsSection
        cart={cart}
        wishlistIds={wishlistIds}
        onSelectCollection={onSelectCollection}
        onAddToCart={onAddToCart}
        onUpdateQuantity={onUpdateQuantity}
        onWishlistToggle={onWishlistToggle}
        onSelectProduct={onSelectProduct}
      />

      {/* 6. Why Choose BathBombs.com? */}
      <ValuePropositionSection />

      {/* 7. What Our Customers Say (Verified Buyer Reviews Carousel) */}
      <ReviewsSection />

      {/* 8. Join Our Rewards & Affiliate Program Banner */}
      <AffiliateSection />
    </main>
  );
};
