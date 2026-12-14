import React, { useState, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  ArrowRight,
  Truck,
  Gift,
  Leaf,
  ShieldCheck,
} from 'lucide-react';
import type { HeroContentConfig } from '../../types/admin';

interface HeroProps {
  onShopSurprises?: () => void;
  onBecomeConsultant?: () => void;
  config?: HeroContentConfig;
}

const HERO_SLIDES = [
  {
    id: 'rose-luxury',
    eyebrow: 'HANDCRAFTED • LUXURIOUS • FUN',
    titleLine1: 'Luxury',
    titleLine2: 'Bath Bombs',
    subtitle: 'Turn Every Bath into a Relaxing, Spa-Like Experience',
    bullets: [
      'Skin-Loving Ingredients',
      'Relaxing Aromas',
      'A Surprise in Every Bath Bomb!',
    ],
    ctaLabel: 'Shop Bath Bombs',
    image: '/assets/bathbombs/hero-rose.jpg',
    imageAlt: 'Handcrafted rose petal bath bomb fizzing in warm spa water with candles',
  },
  {
    id: 'lavender-spa',
    eyebrow: 'AROMATHERAPY • HAND-PRESSED • PURE',
    titleLine1: 'Spa-Grade',
    titleLine2: 'Fizz Rituals',
    subtitle: 'Unwind with Botanical Oils & Hidden Cash or Jewelry Surprises',
    bullets: [
      'Natural Essential Oils & Shea Butter',
      'Vibrant, Non-Staining Bath Color',
      'Guaranteed Surprise Inside Select Bombs',
    ],
    ctaLabel: 'Explore Spa Collection',
    image: '/assets/bathbombs/hero-lavender.jpg',
    imageAlt: 'Lavender bath bomb fizzing in serene violet water with candles and lavender sprigs',
  },
];

const BENEFIT_ITEMS = [
  {
    id: 'shipping',
    icon: Truck,
    title: 'Fast & Free Shipping',
    subtitle: 'On orders $50+',
  },
  {
    id: 'surprise',
    icon: Gift,
    title: 'Surprise Inside',
    subtitle: 'In select bath bombs',
  },
  {
    id: 'ingredients',
    icon: Leaf,
    title: 'Skin-Loving Ingredients',
    subtitle: 'Gentle & nourishing',
  },
  {
    id: 'satisfaction',
    icon: ShieldCheck,
    title: '100% Satisfaction',
    subtitle: 'Love it or your money back',
  },
];

export const Hero: React.FC<HeroProps> = ({ onShopSurprises }) => {
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6500);
    return () => clearInterval(timer);
  }, []);

  const currentSlide = HERO_SLIDES[activeSlide];

  const handleShopClick = () => {
    if (onShopSurprises) {
      onShopSurprises();
      return;
    }
    const el = document.getElementById('best-sellers') || document.getElementById('featured');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section id="hero" className="w-full bg-white">
      {/* Full-Width Hero Carousel Banner */}
      <div className="relative w-full overflow-hidden bg-[#fdf3f7] min-h-[380px] sm:min-h-[430px] lg:min-h-[470px] flex items-center">
        {/* Background Photography */}
        <img
          key={currentSlide.id}
          src={currentSlide.image}
          alt={currentSlide.imageAlt}
          loading="eager"
          fetchPriority="high"
          className="absolute inset-0 w-full h-full object-cover object-right sm:object-center transition-opacity duration-500"
        />

        {/* Soft Left Blush-White Scrim for Crisp Headline Contrast */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#fff8fb]/96 via-[#fff6fa]/85 sm:via-[#fff6fa]/68 to-transparent pointer-events-none"
        />

        {/* Content Container */}
        <div className="relative z-10 max-w-[1320px] mx-auto w-full px-6 sm:px-12 lg:px-16 py-10 sm:py-12">
          <div className="max-w-[460px]">
            <p className="text-[10.5px] sm:text-[11.5px] font-extrabold uppercase tracking-[0.2em] text-[#5e4758] mb-2.5 m-0">
              {currentSlide.eyebrow}
            </p>

            <h1 className="font-hero-serif font-bold text-[#a80c55] text-[40px] sm:text-[52px] lg:text-[60px] leading-[1.03] tracking-tight m-0 mb-3.5">
              {currentSlide.titleLine1}
              <br />
              {currentSlide.titleLine2}
            </h1>

            <p className="text-[15px] sm:text-[17px] font-semibold text-[#2d1f2b] leading-snug m-0 mb-4 max-w-[360px]">
              {currentSlide.subtitle}
            </p>

            <ul className="list-none p-0 m-0 space-y-2 mb-6">
              {currentSlide.bullets.map((bullet) => (
                <li key={bullet} className="flex items-center gap-2 text-[13.5px] sm:text-[14.5px] font-medium text-[#2d1f2b]">
                  <CheckCircle2 className="w-[18px] h-[18px] text-[#d60c6b] fill-[#d60c6b] stroke-white shrink-0" />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={handleShopClick}
              className="inline-flex items-center justify-center gap-2.5 h-[44px] sm:h-[48px] px-7 sm:px-8 rounded-full bg-[#d60c6b] hover:bg-[#b5095a] text-white font-bold text-[14px] sm:text-[15px] shadow-[0_8px_22px_rgba(214,12,107,0.32)] hover:shadow-[0_12px_28px_rgba(214,12,107,0.42)] hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer"
            >
              <span>{currentSlide.ctaLabel}</span>
              <ArrowRight className="w-4 h-4 stroke-[2.4]" />
            </button>
          </div>
        </div>

        {/* Left / Right Carousel Arrows */}
        <button
          type="button"
          onClick={() => setActiveSlide((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
          aria-label="Previous slide"
          className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-[#9d0b52] shadow-md items-center justify-center transition-all cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length)}
          aria-label="Next slide"
          className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-[#9d0b52] shadow-md items-center justify-center transition-all cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        {/* Bottom Pagination Dots */}
        <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
          {HERO_SLIDES.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => setActiveSlide(idx)}
              aria-label={`Go to slide ${idx + 1}`}
              className={`h-2.5 rounded-full transition-all cursor-pointer border-none ${
                idx === activeSlide
                  ? 'w-2.5 bg-[#d60c6b]'
                  : 'w-2.5 bg-white/80 hover:bg-white border border-[#d60c6b]/30'
              }`}
            />
          ))}
        </div>
      </div>

      {/* 4-Column Trust / Benefit Strip Directly Below Hero */}
      <div className="w-full bg-white border-b border-[#f3e3ec]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-4 sm:py-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {BENEFIT_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-center sm:justify-start lg:justify-center gap-3"
                >
                  <div className="w-10 h-10 rounded-full bg-[#fdf2f7] text-[#d60c6b] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5 stroke-[1.7]" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13px] sm:text-[14px] font-bold text-[#1e1520] leading-tight">
                      {item.title}
                    </div>
                    <div className="text-[11.5px] sm:text-[12px] text-[#6c5d6b] leading-tight mt-0.5">
                      {item.subtitle}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
