import React, { useState, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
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
    id: 'galaxy',
    title: 'Galaxy',
    accent: 'in a swirl.',
    subtitle: 'Drop a bath bomb and watch a little universe of color unfold.',
    imageAlt: 'A marbled bath bomb sending turquoise and magenta foam through violet water',
  },
  {
    id: 'candy',
    title: 'Cue the',
    accent: 'color pop.',
    subtitle: 'Make a splash with juicy colors and a surprise inside select bath bombs.',
    imageAlt: 'A candy-colored bath bomb swirling coral, pink and orange through the water',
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

  const [paused, setPaused] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  const [interacting, setInteracting] = useState(false);

  useEffect(() => {
    if (paused || interacting) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [paused, interacting, activeSlide]);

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
      <div
        aria-label="Featured bath bombs"
        aria-roledescription="carousel"
        role="region"
        onMouseEnter={() => setInteracting(true)}
        onMouseLeave={() => setInteracting(false)}
        onFocusCapture={(event) => { if (event.target.matches(':focus-visible')) setPaused(true); }}
        className={`relative isolate overflow-hidden text-white ${activeSlide === 0 ? 'bg-[#201449]' : 'bg-[#741638]'}`}
      >
        <img src={`/assets/bathbombs/hero-${currentSlide.id}.webp`} alt={currentSlide.imageAlt}
          fetchPriority="high" className="absolute inset-0 -z-20 h-[60%] w-full object-cover object-[72%_center] sm:h-full" />
        <div aria-hidden="true" className={`absolute inset-0 -z-10 bg-linear-to-t from-45% via-transparent via-75% sm:bg-linear-to-r sm:from-5% sm:via-45% to-transparent ${activeSlide === 0 ? 'from-[#201449] sm:via-[#201449]/80' : 'from-[#741638] sm:via-[#741638]/80'}`} />
        <div className="mx-auto flex min-h-[510px] max-w-[1320px] flex-col justify-end px-6 pb-7 pt-52 sm:min-h-[450px] sm:justify-center sm:px-14 sm:py-12 lg:min-h-[510px] lg:px-16">
          <h1 className="m-0 font-hero-serif text-[clamp(3.5rem,7vw,7rem)] font-bold leading-[0.91] tracking-tight">
            {currentSlide.title}<br />
            <em className={activeSlide === 0 ? 'text-[#9affef]' : 'text-[#ffdf79]'}>{currentSlide.accent}</em>
          </h1>
          <p className="my-5 max-w-[32ch] text-base font-medium leading-snug sm:text-lg">{currentSlide.subtitle}</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <button type="button" onClick={handleShopClick} className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 font-bold text-[#36143f] hover:bg-[#fff2d5]">
              Shop bath bombs <ArrowRight size={17} />
            </button>
            <a href="/videos" className="inline-flex items-center gap-2 font-semibold text-white underline decoration-white/60 underline-offset-4"><Play size={15} /> Watch videos</a>
          </div>
          <div className="mt-5 flex w-fit items-center gap-1 rounded-full bg-black/45 px-1 text-white">
            <button type="button" className="grid size-10 place-items-center" aria-label="Previous slide" onClick={() => setActiveSlide((activeSlide + HERO_SLIDES.length - 1) % HERO_SLIDES.length)}><ChevronLeft size={18} /></button>
            <span className="text-xs font-bold tabular-nums">{activeSlide + 1} / {HERO_SLIDES.length}</span>
            <button type="button" className="grid size-10 place-items-center" aria-label="Next slide" onClick={() => setActiveSlide((activeSlide + 1) % HERO_SLIDES.length)}><ChevronRight size={18} /></button>
            <button type="button" className="grid size-10 place-items-center border-l border-white/30" aria-label={paused ? 'Play slideshow' : 'Pause slideshow'} onClick={() => setPaused(!paused)}>{paused ? <Play size={14} /> : <Pause size={14} />}</button>
          </div>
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
