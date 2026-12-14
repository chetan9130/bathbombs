import React, { useState, useEffect } from 'react';
import { Star, CheckCircle2, ChevronLeft, ChevronRight } from 'lucide-react';
import { reviewService } from '../../services/reviewService';

interface ReviewsSectionProps {
  isLoading?: boolean;
}

interface DisplayTestimonial {
  id: string;
  author: string;
  comment: string;
  rating: number;
  avatar?: string;
  verified: boolean;
}

const CURATED_TESTIMONIALS: DisplayTestimonial[] = [
  {
    id: 'curated-amanda',
    author: 'Amanda R.',
    comment:
      'The bath bombs are amazing! The scent is long lasting and the surprise inside made it even more fun!',
    rating: 5,
    avatar: '/assets/bathbombs/avatar-amanda.jpg',
    verified: true,
  },
  {
    id: 'curated-jason',
    author: 'Jason M.',
    comment:
      'Beautiful, high quality and perfect for gifting. My kids love the fun colors and bubbly fizz!',
    rating: 5,
    verified: true,
  },
  {
    id: 'curated-emily',
    author: 'Emily S.',
    comment:
      'So relaxing! The lavender scent is perfect after a long day. Highly recommend!',
    rating: 5,
    avatar: '/assets/bathbombs/avatar-emily.jpg',
    verified: true,
  },
];

export const ReviewsSection: React.FC<ReviewsSectionProps> = React.memo(() => {
  const [testimonials, setTestimonials] = useState<DisplayTestimonial[]>(CURATED_TESTIMONIALS);
  const [page, setPage] = useState(0);

  useEffect(() => {
    let mounted = true;
    reviewService
      .getRecentReviews()
      .then((recent) => {
        if (!mounted || !recent || recent.length === 0) return;
        const mapped: DisplayTestimonial[] = recent.slice(0, 6).map((r) => ({
          id: r.id,
          author: r.author,
          comment: r.comment,
          rating: r.rating || 5,
          verified: r.verified !== false,
        }));
        setTestimonials([...CURATED_TESTIMONIALS, ...mapped]);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const pageSize = 3;
  const totalPages = Math.max(1, Math.ceil(testimonials.length / pageSize));
  const visible = testimonials.slice(page * pageSize, page * pageSize + pageSize);

  return (
    <section
      id="reviews"
      aria-label="What Our Customers Say"
      className="max-w-[1320px] mx-auto px-4 sm:px-6 py-6 sm:py-8"
    >
      {/* Centered Italic Serif Heading with Flanking Lines */}
      <div className="flex items-center justify-center gap-4 sm:gap-6 mb-6 sm:mb-8">
        <span className="h-[1px] flex-1 max-w-[240px] bg-gradient-to-r from-transparent to-[#e8c6d8]" />
        <h2 className="font-hero-serif italic font-bold text-[24px] sm:text-[30px] text-[#a80c55] tracking-tight m-0 text-center shrink-0">
          What Our Customers Say
        </h2>
        <span className="h-[1px] flex-1 max-w-[240px] bg-gradient-to-l from-transparent to-[#e8c6d8]" />
      </div>

      {/* 3-Column Testimonial Carousel */}
      <div className="relative px-0 sm:px-10">
        {totalPages > 1 && (
          <button
            type="button"
            onClick={() => setPage((p) => (p - 1 + totalPages) % totalPages)}
            aria-label="Previous testimonials"
            className="hidden sm:flex absolute left-0 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white border border-[#eed7e3] text-[#a80c55] hover:bg-[#fdf2f7] items-center justify-center shadow-2xs cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {visible.map((item) => (
            <div
              key={item.id}
              className="rounded-xl bg-[#fffcfd] border border-[#f2dde8] p-5 sm:p-6 shadow-[0_3px_14px_rgba(157,11,82,0.04)] flex flex-col justify-between text-center"
            >
              <div>
                {/* 5 Gold Stars */}
                <div className="flex items-center justify-center gap-1 mb-3">
                  {Array.from({ length: item.rating }).map((_, idx) => (
                    <Star key={idx} className="w-4 h-4 fill-[#f5b301] text-[#f5b301]" />
                  ))}
                </div>

                {/* Quote Body */}
                <p className="text-[13.5px] text-[#3a2c38] leading-relaxed italic m-0 mb-5 line-clamp-3">
                  &ldquo;{item.comment}&rdquo;
                </p>
              </div>

              {/* Reviewer Footer */}
              <div className="flex items-center justify-center gap-2.5 pt-2">
                {item.avatar ? (
                  <img
                    src={item.avatar}
                    alt={item.author}
                    loading="lazy"
                    className="w-10 h-10 rounded-full object-cover border-2 border-[#f6d6e6] shrink-0"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-[#fdf2f7] border-2 border-[#f6d6e6] text-[#a80c55] font-bold text-sm flex items-center justify-center shrink-0">
                    {item.author.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="text-left">
                  <div className="text-[13px] font-bold text-[#1e1520] leading-tight">
                    {item.author}
                  </div>
                  {item.verified && (
                    <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 mt-0.5">
                      <CheckCircle2 className="w-3 h-3 fill-emerald-600 stroke-white" />
                      <span>Verified Buyer</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>

        {totalPages > 1 && (
          <button
            type="button"
            onClick={() => setPage((p) => (p + 1) % totalPages)}
            aria-label="Next testimonials"
            className="hidden sm:flex absolute right-0 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white border border-[#eed7e3] text-[#a80c55] hover:bg-[#fdf2f7] items-center justify-center shadow-2xs cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Pagination Dots */}
      <div className="flex items-center justify-center gap-2 mt-5">
        {Array.from({ length: Math.max(3, totalPages) }).map((_, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => setPage(idx % totalPages)}
            aria-label={`Testimonials page ${idx + 1}`}
            className={`w-2 h-2 rounded-full border-none cursor-pointer transition-colors ${
              idx === page ? 'bg-[#d60c6b]' : 'bg-[#e9c8da] hover:bg-[#d60c6b]/60'
            }`}
          />
        ))}
      </div>
    </section>
  );
});

ReviewsSection.displayName = 'ReviewsSection';
