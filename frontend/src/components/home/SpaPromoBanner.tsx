import React from 'react';
import { ArrowRight } from 'lucide-react';

interface SpaPromoBannerProps {
  onShopNow?: () => void;
}

export const SpaPromoBanner: React.FC<SpaPromoBannerProps> = ({ onShopNow }) => {
  const handleClick = () => {
    if (onShopNow) {
      onShopNow();
      return;
    }
    const el = document.getElementById('new-arrivals') || document.getElementById('best-sellers');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      aria-label="Turn Your Bath Time Into a Spa Experience"
      className="max-w-[1320px] mx-auto px-4 sm:px-6 py-4 sm:py-6"
    >
      <div className="relative rounded-2xl overflow-hidden border border-[#f1dce6] bg-gradient-to-r from-[#f8e6ee] via-[#fff5f9] to-[#f9e5ef] shadow-[0_8px_28px_rgba(157,11,82,0.08)]">
        <div className="grid grid-cols-1 md:grid-cols-12 items-center min-h-[168px] sm:min-h-[190px]">
          {/* Left Spa Lifestyle Image */}
          <div className="hidden md:block md:col-span-4 h-full relative min-h-[190px]">
            <img
              src="/assets/bathbombs/spa-promo-left.jpg"
              alt="Woman relaxing in a candlelit bubble bath"
              loading="lazy"
              onError={(e) => {
                const img = e.currentTarget;
                if (!img.dataset.fallback) {
                  img.dataset.fallback = '1';
                  img.src = '/assets/bathbombs/hero-rose.jpg';
                }
              }}
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-y-0 right-0 w-20 bg-gradient-to-l from-[#fff5f9] to-transparent pointer-events-none" />
          </div>

          {/* Center Typography & CTA */}
          <div className="md:col-span-5 px-6 py-6 sm:py-7 text-center md:text-left relative z-10">
            <h2 className="font-hero-serif italic font-bold text-[24px] sm:text-[30px] text-[#a80c55] leading-[1.12] m-0 mb-2">
              Turn Your Bath Time
              <br />
              Into a Spa Experience
            </h2>
            <p className="text-[12.5px] sm:text-[13.5px] font-medium text-[#4a3746] m-0 mb-4">
              Aromatherapy Scents • Colorful Fizz • A Surprise Inside!
            </p>
            <button
              type="button"
              onClick={handleClick}
              className="inline-flex items-center justify-center gap-2 h-[38px] px-6 rounded-full bg-[#d60c6b] hover:bg-[#b5095a] text-white text-[13px] font-bold shadow-[0_6px_16px_rgba(214,12,107,0.28)] hover:-translate-y-0.5 transition-all cursor-pointer"
            >
              <span>Shop Now</span>
              <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
            </button>
          </div>

          {/* Right Bath Bombs & Towels Image */}
          <div className="hidden md:block md:col-span-3 h-full relative min-h-[190px]">
            <img
              src="/assets/bathbombs/spa-promo-right.jpg"
              alt="Pink and lavender luxury bath bombs with spa towels"
              loading="lazy"
              onError={(e) => {
                const img = e.currentTarget;
                if (!img.dataset.fallback) {
                  img.dataset.fallback = '1';
                  img.src = '/assets/bathbombs/col-luxury.jpg';
                }
              }}
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#fff5f9] to-transparent pointer-events-none" />
          </div>
        </div>
      </div>
    </section>
  );
};
