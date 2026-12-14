import React from 'react';
import { productService } from '../../services/productService';

interface CollectionTile {
  id: string;
  title: string;
  slug: string;
  image: string;
  fallbackImage: string;
}

const BATH_BOMB_COLLECTIONS: CollectionTile[] = [
  {
    id: 'classic',
    title: 'Classic\nBath Bombs',
    slug: 'cash-bath-bombs',
    image: '/assets/bathbombs/col-classic.jpg',
    fallbackImage: '/assets/bathbombs/col-gift-sets.jpg',
  },
  {
    id: 'gift-sets',
    title: 'Gift Sets',
    slug: 'cash-bath-bombs-bundles',
    image: '/assets/bathbombs/col-gift-sets.jpg',
    fallbackImage: '/assets/bathbombs/col-luxury.jpg',
  },
  {
    id: 'luxury',
    title: 'Luxury\nCollection',
    slug: 'jewelry-bath-bombs',
    image: '/assets/bathbombs/col-luxury.jpg',
    fallbackImage: '/assets/bathbombs/col-spa.jpg',
  },
  {
    id: 'spa',
    title: 'Spa &\nRelaxation',
    slug: 'money-bath-salts',
    image: '/assets/bathbombs/col-spa.jpg',
    fallbackImage: '/assets/bathbombs/col-luxury.jpg',
  },
  {
    id: 'kids',
    title: 'Kids\nCollection',
    slug: 'astrology-cash-bath-bombs',
    image: '/assets/bathbombs/col-kids.jpg',
    fallbackImage: '/assets/bathbombs/col-gift-sets.jpg',
  },
  {
    id: 'all',
    title: 'All\nCollections',
    slug: 'rose-cash-surprise-bear-jumbo-cash-bath-bomb-collection',
    image: '/assets/bathbombs/col-all.jpg',
    fallbackImage: '/assets/bathbombs/col-classic.jpg',
  },
];

interface CategorySectionProps {
  selectedCategory?: string;
  isLoading?: boolean;
  onSelectCategory?: (categoryId: string) => void;
  onSelectCollection?: (handle: string) => void;
  onViewAllCategories?: () => void;
}

export const CategorySection: React.FC<CategorySectionProps> = React.memo(({
  onSelectCollection,
}) => {
  const handleCardClick = (col: CollectionTile) => {
    if (onSelectCollection) {
      onSelectCollection(col.slug);
    } else {
      window.history.pushState({ view: 'collection', collectionHandle: col.slug }, '', `/collections/${col.slug}`);
      window.dispatchEvent(new CustomEvent('ils_route_change', { detail: { route: 'collection', handle: col.slug } }));
    }
  };

  return (
    <section
      id="shop-by-collection"
      aria-label="Shop by Collection"
      className="max-w-[1320px] mx-auto px-4 sm:px-6 pt-8 sm:pt-10 pb-6 sm:pb-8"
    >
      {/* Centered Italic Serif Heading with Flanking Lines */}
      <div className="flex items-center justify-center gap-4 sm:gap-6 mb-6 sm:mb-8">
        <span className="h-[1px] flex-1 max-w-[260px] bg-gradient-to-r from-transparent to-[#e8c6d8]" />
        <h2 className="font-hero-serif italic font-bold text-[26px] sm:text-[32px] text-[#a80c55] tracking-tight m-0 text-center shrink-0">
          Shop by Collection
        </h2>
        <span className="h-[1px] flex-1 max-w-[260px] bg-gradient-to-l from-transparent to-[#e8c6d8]" />
      </div>

      {/* 6-Column Collection Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 sm:gap-4">
        {BATH_BOMB_COLLECTIONS.map((col) => (
          <button
            key={col.id}
            type="button"
            onClick={() => handleCardClick(col)}
            onMouseEnter={() => {
              productService.getProductsByCollection(col.slug, { page: 1, limit: 15, sort: 'featured' }).catch(() => {});
            }}
            className="group flex flex-col rounded-xl bg-white border border-[#f1dce6] hover:border-[#d60c6b]/50 overflow-hidden shadow-[0_3px_14px_rgba(157,11,82,0.05)] hover:shadow-[0_10px_26px_rgba(157,11,82,0.12)] hover:-translate-y-1 transition-all duration-300 cursor-pointer text-center"
          >
            <div className="relative w-full aspect-[4/3] overflow-hidden bg-[#fdf2f7]">
              <img
                src={col.image}
                alt={col.title.replace('\n', ' ')}
                loading="lazy"
                decoding="async"
                onError={(e) => {
                  const img = e.currentTarget;
                  if (!img.dataset.fallbackApplied) {
                    img.dataset.fallbackApplied = '1';
                    img.src = col.fallbackImage;
                  }
                }}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            </div>

            <div className="px-2.5 py-3 flex-1 flex items-center justify-center bg-white">
              <span className="text-[13px] sm:text-[14px] font-bold text-[#1e1520] group-hover:text-[#d60c6b] leading-snug whitespace-pre-line transition-colors">
                {col.title}
              </span>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
});

CategorySection.displayName = 'CategorySection';
