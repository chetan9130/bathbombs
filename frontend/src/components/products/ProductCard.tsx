import React, { useState, useMemo } from 'react';
import { Heart, Plus, Minus, Star, ShoppingCart } from 'lucide-react';
import type { Product } from '../../types';
import { resolveProductImage, cacheProduct, getProductImageSrcSet } from '../../services/productService';
import { PRODUCT_IMAGE_UNAVAILABLE } from '../../utils/imageUtils';
import { getProductDisplayRating } from '../../utils/productUtils';

interface ProductCardProps {
  product: Product;
  cartQuantity?: number;
  onAddToCart?: (product: Product) => void;
  onUpdateQuantity?: (productId: string, delta: number) => void;
  onToggleWishlist?: (productId: string) => void;
  onSelectProduct?: (product: Product) => void;
  isWishlisted?: boolean;
  priority?: boolean;
  compact?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = React.memo(({
  product,
  cartQuantity = 0,
  onAddToCart,
  onUpdateQuantity,
  onToggleWishlist,
  onSelectProduct,
  isWishlisted = false,
  priority = false,
  compact = false,
}) => {
  const resolvedInitial = resolveProductImage(product.image, product.name, product.category, product.slug || product.id);
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const currentSrc = failedImage === resolvedInitial ? PRODUCT_IMAGE_UNAVAILABLE : resolvedInitial;

  const handleImageError = () => {
    setFailedImage(resolvedInitial);
  };

  const handleMouseEnter = () => {
    cacheProduct(product);
  };

  const handleCardClick = () => {
    cacheProduct(product);
    onSelectProduct?.(product);
  };

  const isOutOfStock = product.inStock === false || (typeof product.stock === 'number' && product.stock <= 0);

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isOutOfStock) return;
    onAddToCart?.(product);
  };

  const handleIncrement = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isOutOfStock || (typeof product.stock === 'number' && cartQuantity >= product.stock)) {
      return;
    }
    onUpdateQuantity?.(product.id, 1);
  };

  const handleDecrement = (e: React.MouseEvent) => {
    e.stopPropagation();
    onUpdateQuantity?.(product.id, -1);
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleWishlist?.(product.id);
  };

  const displayRating = useMemo(() => {
    return getProductDisplayRating(product);
  }, [product.id, product.slug, product.name, product.rating, product.reviewCount]);

  return (
    <div
      id={`product-${product.id}`}
      role="button"
      tabIndex={0}
      onClick={handleCardClick}
      onMouseEnter={handleMouseEnter}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleCardClick();
        }
      }}
      aria-label={`View product details for ${product.name}`}
      className="group relative rounded-2xl bg-white border border-[#f2dde8] hover:border-[#e6a4c5] p-3 flex flex-col justify-between shadow-[0_3px_14px_rgba(157,11,82,0.04)] hover:shadow-[0_12px_28px_rgba(157,11,82,0.1)] hover:-translate-y-1 transition-all duration-300 cursor-pointer overflow-hidden select-none"
    >
      {/* Square Product Image with Soft Blush Backdrop */}
      <div className="relative w-full aspect-square rounded-xl overflow-hidden bg-gradient-to-b from-[#fff9fc] to-[#fdf1f6] mb-3 flex items-center justify-center">
        <img
          src={currentSrc}
          srcSet={getProductImageSrcSet(currentSrc)}
          sizes="(max-width: 640px) 180px, (max-width: 1024px) 240px, 320px"
          alt={product.name}
          width={320}
          height={320}
          className="w-full h-full object-contain p-2 transition-transform duration-500 ease-out group-hover:scale-105"
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
          onError={handleImageError}
        />

        {/* Top-Right Wishlist Heart */}
        <button
          type="button"
          onClick={handleWishlist}
          aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className={`absolute top-2 right-2 w-7 h-7 rounded-full flex items-center justify-center transition-all duration-200 cursor-pointer z-10 ${
            isWishlisted
              ? 'bg-[#fdf2f7] text-[#d60c6b] scale-105'
              : 'bg-white/90 hover:bg-white text-[#d60c6b]/80 hover:text-[#d60c6b] shadow-2xs'
          }`}
        >
          <Heart
            className={`w-4 h-4 transition-transform ${
              isWishlisted ? 'fill-[#d60c6b] text-[#d60c6b]' : 'stroke-[1.9]'
            }`}
          />
        </button>
      </div>

      {/* Product Info */}
      <div className="flex-1 flex flex-col justify-between">
        <div>
          <h3 className="text-[13.5px] sm:text-[14px] font-bold text-[#1e1520] group-hover:text-[#d60c6b] leading-snug line-clamp-2 m-0 mb-1.5 min-h-[2.45rem] transition-colors">
            {product.name}
          </h3>

          {/* 5 Gold Stars + Review Count */}
          {!compact && (
            <div className="flex items-center gap-1 mb-1.5">
              <div className="flex items-center gap-0.5 text-[#f5b301]">
                {[0, 1, 2, 3, 4].map((starIdx) => (
                  <Star
                    key={starIdx}
                    className="w-3.5 h-3.5 fill-[#f5b301] text-[#f5b301]"
                  />
                ))}
              </div>
              <span className="text-[11.5px] font-medium text-[#6c5d6b]">
                ({displayRating.reviewCount.toLocaleString()})
              </span>
            </div>
          )}

          {/* Price */}
          <div className="flex items-baseline gap-2 mb-3">
            <span className="text-[16px] sm:text-[17px] font-extrabold text-[#1e1520]">
              ${product.price.toFixed(2)}
            </span>
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="text-[12px] text-[#9b8a97] line-through">
                ${product.originalPrice.toFixed(2)}
              </span>
            )}
          </div>
        </div>

        {/* Full-Width Magenta Add to Cart Button */}
        {isOutOfStock ? (
          <button
            type="button"
            disabled
            className="w-full h-[36px] rounded-lg bg-stone-100 text-stone-400 text-xs font-bold flex items-center justify-center cursor-not-allowed"
          >
            Sold Out
          </button>
        ) : cartQuantity === 0 ? (
          <button
            type="button"
            onClick={handleAdd}
            className="w-full h-[36px] rounded-lg bg-[#d60c6b] hover:bg-[#b5095a] text-white text-[12.5px] font-bold flex items-center justify-center gap-1.5 shadow-[0_4px_12px_rgba(214,12,107,0.22)] hover:shadow-[0_6px_16px_rgba(214,12,107,0.34)] transition-all cursor-pointer"
            aria-label={`Add ${product.name} to cart`}
          >
            <ShoppingCart className="w-3.5 h-3.5 stroke-[2.2]" />
            <span>Add to Cart</span>
          </button>
        ) : (
          <div className="w-full h-[36px] rounded-lg bg-[#d60c6b] text-white flex items-center justify-between px-2 font-bold text-xs shadow-[0_4px_12px_rgba(214,12,107,0.25)]">
            <button
              type="button"
              onClick={handleDecrement}
              className="w-7 h-7 rounded-md flex items-center justify-center hover:bg-black/15 cursor-pointer"
              aria-label={`Decrease ${product.name} quantity`}
            >
              <Minus className="w-3.5 h-3.5 stroke-[2.5]" />
            </button>
            <span className="text-xs font-extrabold">{cartQuantity} in Cart</span>
            <button
              type="button"
              onClick={handleIncrement}
              disabled={typeof product.stock === 'number' && cartQuantity >= product.stock}
              className="w-7 h-7 rounded-md flex items-center justify-center hover:bg-black/15 cursor-pointer disabled:opacity-40"
              aria-label={`Increase ${product.name} quantity`}
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
});

ProductCard.displayName = 'ProductCard';
