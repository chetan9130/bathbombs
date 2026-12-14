import React from 'react';
import { Gem, Leaf, FlaskConical, Gift } from 'lucide-react';

const REASONS = [
  {
    id: 'quality',
    icon: Gem,
    title: 'Premium Quality',
    subtitle: 'Handcrafted with care',
  },
  {
    id: 'skin-safe',
    icon: Leaf,
    title: 'Skin Safe',
    subtitle: 'Gentle & moisturizing',
  },
  {
    id: 'scents',
    icon: FlaskConical,
    title: 'Unique Scents',
    subtitle: 'Aromatherapy blends',
  },
  {
    id: 'gifting',
    icon: Gift,
    title: 'Perfect for Gifting',
    subtitle: 'Birthdays, holidays & more',
  },
];

export const ValuePropositionSection: React.FC = () => {
  return (
    <section
      id="value-proposition"
      aria-label="Why Choose BathBombs.com?"
      className="max-w-[1320px] mx-auto px-4 sm:px-6 py-6 sm:py-8"
    >
      {/* Centered Italic Serif Heading with Flanking Lines */}
      <div className="flex items-center justify-center gap-4 sm:gap-6 mb-6 sm:mb-8">
        <span className="h-[1px] flex-1 max-w-[240px] bg-gradient-to-r from-transparent to-[#e8c6d8]" />
        <h2 className="font-hero-serif italic font-bold text-[24px] sm:text-[30px] text-[#a80c55] tracking-tight m-0 text-center shrink-0">
          Why Choose BathBombs.com?
        </h2>
        <span className="h-[1px] flex-1 max-w-[240px] bg-gradient-to-l from-transparent to-[#e8c6d8]" />
      </div>

      {/* 4 Horizontal Trust Pillars */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 py-2">
        {REASONS.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.id}
              className="flex items-center justify-center sm:justify-start lg:justify-center gap-3.5 px-2"
            >
              <div className="w-11 h-11 rounded-full bg-[#fdf2f7] text-[#d60c6b] flex items-center justify-center shrink-0">
                <Icon className="w-5 h-5 stroke-[1.7]" />
              </div>
              <div className="min-w-0">
                <div className="text-[14px] sm:text-[15px] font-bold text-[#1e1520] leading-tight">
                  {item.title}
                </div>
                <div className="text-[12px] text-[#6c5d6b] leading-tight mt-0.5">
                  {item.subtitle}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
