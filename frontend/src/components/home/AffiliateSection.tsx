import React from 'react';
import { Award, Share2, PackageCheck, ArrowRight } from 'lucide-react';

interface AffiliateSectionProps {
  isLoading?: boolean;
}

export const AffiliateSection: React.FC<AffiliateSectionProps> = () => {
  return (
    <section
      id="affiliate"
      aria-label="Join Our Rewards and Affiliate Program"
      className="w-full bg-gradient-to-r from-[#fdf2f7] via-[#fff6fa] to-[#fcebf3] border-y border-[#f1dce6] mt-4"
    >
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-7 sm:py-9">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Left Gift Box & Bath Bombs Image */}
          <div className="lg:col-span-2 flex justify-center">
            <img
              src="/assets/bathbombs/col-gift-sets.jpg"
              alt="BathBombs.com luxury gift box and bath bombs"
              loading="lazy"
              className="w-32 h-24 sm:w-40 sm:h-28 rounded-xl object-cover shadow-[0_6px_20px_rgba(157,11,82,0.12)] border border-white"
            />
          </div>

          {/* Center-Left Copy */}
          <div className="lg:col-span-4 text-center lg:text-left">
            <h2 className="font-hero-serif italic font-bold text-[22px] sm:text-[26px] text-[#a80c55] leading-tight m-0 mb-2">
              Join Our Rewards &amp; Affiliate Program
            </h2>
            <p className="text-[12.5px] sm:text-[13.5px] text-[#4a3a47] leading-relaxed m-0">
              Earn points, get exclusive offers, and share the love of BathBombs with others. Start your own business today!
            </p>
          </div>

          {/* Center-Right 3 Highlights */}
          <div className="lg:col-span-4 grid grid-cols-3 gap-3 text-center">
            <div className="flex flex-col items-center">
              <div className="w-10 h-10 rounded-full bg-white text-[#d60c6b] border border-[#f2d6e4] flex items-center justify-center mb-1.5 shadow-2xs">
                <Award className="w-5 h-5 stroke-[1.7]" />
              </div>
              <span className="text-[11.5px] font-bold text-[#1e1520] leading-tight">
                Earn Points
                <span className="block font-medium text-[#6c5d6b] text-[10.5px]">on Every Purchase</span>
              </span>
            </div>

            <div className="flex flex-col items-center">
              <div className="w-10 h-10 rounded-full bg-white text-[#d60c6b] border border-[#f2d6e4] flex items-center justify-center mb-1.5 shadow-2xs">
                <Share2 className="w-5 h-5 stroke-[1.7]" />
              </div>
              <span className="text-[11.5px] font-bold text-[#1e1520] leading-tight">
                Share &amp; Earn
                <span className="block font-medium text-[#6c5d6b] text-[10.5px]">Commissions</span>
              </span>
            </div>

            <div className="flex flex-col items-center">
              <div className="w-10 h-10 rounded-full bg-white text-[#d60c6b] border border-[#f2d6e4] flex items-center justify-center mb-1.5 shadow-2xs">
                <PackageCheck className="w-5 h-5 stroke-[1.7]" />
              </div>
              <span className="text-[11.5px] font-bold text-[#1e1520] leading-tight">
                No Inventory
                <span className="block font-medium text-[#6c5d6b] text-[10.5px]">Required</span>
              </span>
            </div>
          </div>

          {/* Right CTA Button */}
          <div className="lg:col-span-2 flex justify-center lg:justify-end">
            <a
              href="/affiliate"
              className="inline-flex items-center justify-center gap-2 h-[42px] px-5 rounded-full bg-[#d60c6b] hover:bg-[#b5095a] text-white text-[13px] font-bold shadow-[0_6px_18px_rgba(214,12,107,0.28)] hover:-translate-y-0.5 transition-all whitespace-nowrap"
            >
              <span>Become an Affiliate</span>
              <ArrowRight className="w-3.5 h-3.5 stroke-[2.4]" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
};
