import React, { useState } from 'react';
import { Mail, Phone, Clock, Lock, CheckCheck } from 'lucide-react';
import { BathBombsLogo } from './Header';

interface FooterProps {
  onNavigate?: (
    route:
      | 'home'
      | 'shop'
      | 'categories'
      | 'affiliate'
      | 'about'
      | 'contact'
      | 'rewards'
      | 'videos'
      | 'admin'
      | 'appraisal'
      | 'refund-policy'
      | 'terms'
      | 'official-rules'
      | 'shipping-policy'
      | 'privacy'
      | 'faqs'
  ) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      setSubscribed(true);
      setTimeout(() => {
        setEmail('');
        setSubscribed(false);
      }, 3500);
    }
  };

  const navigateCollection = (handle: string) => {
    window.history.pushState({ view: 'collection', collectionHandle: handle }, '', `/collections/${handle}`);
    window.dispatchEvent(new CustomEvent('ils_route_change', { detail: { route: 'collection', handle } }));
    window.dispatchEvent(new PopStateEvent('popstate', { state: { view: 'collection', collectionHandle: handle } }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-white text-[#2d1f2b] border-t border-[#f1dce6] overflow-x-hidden">
      {/* 1. Newsletter Strip */}
      <div className="bg-[#fdf6f9] border-b border-[#f1dce6] py-5 px-4 sm:px-6">
        <div className="max-w-[1320px] mx-auto flex flex-col lg:flex-row items-center justify-center gap-4 lg:gap-8">
          <div className="flex items-center gap-2.5 text-center sm:text-left">
            <Mail className="w-5 h-5 text-[#d60c6b] shrink-0 stroke-[1.8]" />
            <span className="font-hero-serif italic font-bold text-[16px] sm:text-[18px] text-[#9d0b52]">
              Get Exclusive Offers, New Arrivals &amp; Bath Bomb Deals!
            </span>
          </div>

          <form
            onSubmit={handleSubscribe}
            className="flex w-full max-w-[440px] items-center rounded-md overflow-hidden border border-[#e6ceda] bg-white shadow-2xs"
          >
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email address"
              aria-label="Email address for newsletter"
              className="flex-1 h-[40px] px-3.5 text-[13px] text-[#1e1520] placeholder-[#948390] bg-white border-none outline-none"
            />
            <button
              type="submit"
              disabled={subscribed}
              className="h-[40px] px-5 bg-[#d60c6b] hover:bg-[#b5095a] text-white text-[13px] font-bold transition-colors cursor-pointer shrink-0 flex items-center gap-1.5"
            >
              {subscribed ? (
                <>
                  <CheckCheck className="w-4 h-4" />
                  <span>Subscribed</span>
                </>
              ) : (
                <span>Subscribe</span>
              )}
            </button>
          </form>
        </div>
      </div>

      {/* 2. Main 5-Column Footer Links */}
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-9 sm:py-11">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 items-start">
          {/* Brand Column */}
          <div className="lg:col-span-3 space-y-3">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate?.('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-block"
            >
              <BathBombsLogo compact />
            </a>
            <p className="text-[12.5px] text-[#5c4e5a] leading-relaxed max-w-[230px] m-0">
              Luxury bath bombs, unique scents and a surprise inside every time!
            </p>

            {/* Social Icons */}
            <div className="flex items-center gap-3 pt-1 text-[#9d0b52]">
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
                className="w-7 h-7 rounded-full bg-[#fdf2f7] hover:bg-[#d60c6b] hover:text-white flex items-center justify-center transition-colors"
              >
                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                </svg>
              </a>
              <a
                href="https://instagram.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
                className="w-7 h-7 rounded-full bg-[#fdf2f7] hover:bg-[#d60c6b] hover:text-white flex items-center justify-center transition-colors"
              >
                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                </svg>
              </a>
              <a
                href="https://youtube.com"
                target="_blank"
                rel="noreferrer"
                aria-label="YouTube"
                className="w-7 h-7 rounded-full bg-[#fdf2f7] hover:bg-[#d60c6b] hover:text-white flex items-center justify-center transition-colors"
              >
                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                </svg>
              </a>
              <a
                href="https://pinterest.com"
                target="_blank"
                rel="noreferrer"
                aria-label="Pinterest"
                className="w-7 h-7 rounded-full bg-[#fdf2f7] hover:bg-[#d60c6b] hover:text-white flex items-center justify-center transition-colors"
              >
                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                  <path d="M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.162-.105-.949-.199-2.403.041-3.439.219-.937 1.406-5.957 1.406-5.957s-.359-.72-.359-1.781c0-1.663.967-2.911 2.168-2.911 1.024 0 1.518.769 1.518 1.688 0 1.029-.653 2.567-.992 3.992-.285 1.193.6 2.165 1.775 2.165 2.128 0 3.768-2.245 3.768-5.487 0-2.861-2.063-4.869-5.008-4.869-3.41 0-5.409 2.562-5.409 5.199 0 1.033.394 2.143.889 2.741.099.12.112.225.085.345-.09.375-.293 1.199-.334 1.363-.053.225-.172.271-.401.165-1.495-.69-2.433-2.878-2.433-4.646 0-3.776 2.748-7.252 7.92-7.252 4.158 0 7.392 2.967 7.392 6.923 0 4.135-2.607 7.462-6.233 7.462-1.214 0-2.354-.629-2.758-1.379l-.749 2.848c-.269 1.045-1.004 2.352-1.498 3.146 1.123.345 2.306.535 3.55.535 6.607 0 11.985-5.365 11.985-11.987C23.97 5.39 18.592.026 11.985.026L12.017 0z" />
                </svg>
              </a>
              <a
                href="https://tiktok.com"
                target="_blank"
                rel="noreferrer"
                aria-label="TikTok"
                className="w-7 h-7 rounded-full bg-[#fdf2f7] hover:bg-[#d60c6b] hover:text-white flex items-center justify-center transition-colors"
              >
                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                  <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.29 0 .58.04.86.12V9.32a6.34 6.34 0 0 0-.86-.06 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V9.05a8.27 8.27 0 0 0 4.77 1.48V7.08a4.85 4.85 0 0 1-1-.39z" />
                </svg>
              </a>
            </div>
          </div>

          {/* Shop Column */}
          <div className="lg:col-span-2">
            <h4 className="text-[13px] font-bold text-[#9d0b52] mb-3 m-0">Shop</h4>
            <ul className="list-none p-0 m-0 space-y-1.5 text-[12.5px] text-[#4a3e48]">
              <li>
                <button type="button" onClick={() => navigateCollection('cash-bath-bombs')} className="hover:text-[#d60c6b] cursor-pointer bg-transparent border-none p-0">
                  Bath Bombs
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigateCollection('cash-bath-bombs-bundles')} className="hover:text-[#d60c6b] cursor-pointer bg-transparent border-none p-0">
                  Gift Sets
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate?.('categories')} className="hover:text-[#d60c6b] cursor-pointer bg-transparent border-none p-0">
                  Collections
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigateCollection('cash-bath-bombs')} className="hover:text-[#d60c6b] cursor-pointer bg-transparent border-none p-0">
                  Best Sellers
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigateCollection('astrology-cash-bath-bombs')} className="hover:text-[#d60c6b] cursor-pointer bg-transparent border-none p-0">
                  New Arrivals
                </button>
              </li>
              <li>
                <button type="button" onClick={() => navigateCollection('rose-cash-surprise-bear-jumbo-cash-bath-bomb-collection')} className="hover:text-[#d60c6b] cursor-pointer bg-transparent border-none p-0">
                  Deals
                </button>
              </li>
            </ul>
          </div>

          {/* Help Column */}
          <div className="lg:col-span-2">
            <h4 className="text-[13px] font-bold text-[#9d0b52] mb-3 m-0">Help</h4>
            <ul className="list-none p-0 m-0 space-y-1.5 text-[12.5px] text-[#4a3e48]">
              <li>
                <button type="button" onClick={() => onNavigate?.('faqs')} className="hover:text-[#d60c6b] cursor-pointer bg-transparent border-none p-0">
                  FAQ
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate?.('shipping-policy')} className="hover:text-[#d60c6b] cursor-pointer bg-transparent border-none p-0">
                  Shipping &amp; Delivery
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate?.('refund-policy')} className="hover:text-[#d60c6b] cursor-pointer bg-transparent border-none p-0">
                  Returns &amp; Refunds
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate?.('contact')} className="hover:text-[#d60c6b] cursor-pointer bg-transparent border-none p-0">
                  Track Your Order
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate?.('contact')} className="hover:text-[#d60c6b] cursor-pointer bg-transparent border-none p-0">
                  Contact Us
                </button>
              </li>
            </ul>
          </div>

          {/* About Column */}
          <div className="lg:col-span-2">
            <h4 className="text-[13px] font-bold text-[#9d0b52] mb-3 m-0">About</h4>
            <ul className="list-none p-0 m-0 space-y-1.5 text-[12.5px] text-[#4a3e48]">
              <li>
                <button type="button" onClick={() => onNavigate?.('about')} className="hover:text-[#d60c6b] cursor-pointer bg-transparent border-none p-0">
                  Our Story
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate?.('about')} className="hover:text-[#d60c6b] cursor-pointer bg-transparent border-none p-0">
                  Ingredients
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate?.('rewards')} className="hover:text-[#d60c6b] cursor-pointer bg-transparent border-none p-0">
                  Rewards Program
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate?.('affiliate')} className="hover:text-[#d60c6b] cursor-pointer bg-transparent border-none p-0">
                  Affiliate Program
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate?.('videos')} className="hover:text-[#d60c6b] cursor-pointer bg-transparent border-none p-0">
                  Blog &amp; Videos
                </button>
              </li>
            </ul>
          </div>

          {/* Customer Care + Secure Shopping Column */}
          <div className="lg:col-span-3 space-y-4">
            <div>
              <h4 className="text-[13px] font-bold text-[#9d0b52] mb-3 m-0">Customer Care</h4>
              <ul className="list-none p-0 m-0 space-y-2 text-[12.5px] text-[#4a3e48]">
                <li className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-[#d60c6b] shrink-0" />
                  <a href="tel:+18001234567" className="hover:text-[#d60c6b]">+1 (800) 123-4567</a>
                </li>
                <li className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-[#d60c6b] shrink-0" />
                  <a href="mailto:support@bathbombs.com" className="hover:text-[#d60c6b]">support@bathbombs.com</a>
                </li>
                <li className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-[#d60c6b] shrink-0" />
                  <span>Mon – Fri, 9AM – 6PM (EST)</span>
                </li>
              </ul>
            </div>

            <div>
              <div className="flex items-center gap-1.5 text-[12px] font-bold text-[#9d0b52] mb-2">
                <Lock className="w-3.5 h-3.5 text-[#d60c6b]" />
                <span>Secure Shopping</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="px-2 py-0.5 rounded bg-[#f5f3f7] border border-[#e6dae2] text-[10px] font-extrabold text-[#1a1f71]">VISA</span>
                <span className="px-2 py-0.5 rounded bg-[#f5f3f7] border border-[#e6dae2] text-[10px] font-extrabold text-[#eb001b]">Mastercard</span>
                <span className="px-2 py-0.5 rounded bg-[#f5f3f7] border border-[#e6dae2] text-[10px] font-extrabold text-[#006fcf]">AMEX</span>
                <span className="px-2 py-0.5 rounded bg-[#f5f3f7] border border-[#e6dae2] text-[10px] font-extrabold text-[#003087]">PayPal</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Bottom Copyright Bar */}
      <div className="border-t border-[#f3e3ec] bg-[#fdfafc]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11.5px] text-[#7a6877]">
          <p className="m-0">© 2026 BathBombs.com. All Rights Reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button type="button" onClick={() => onNavigate?.('privacy')} className="hover:text-[#d60c6b] cursor-pointer bg-transparent border-none p-0">
              Privacy Policy
            </button>
            <span className="text-[#dec7d4]">|</span>
            <button type="button" onClick={() => onNavigate?.('terms')} className="hover:text-[#d60c6b] cursor-pointer bg-transparent border-none p-0">
              Terms of Service
            </button>
            <span className="text-[#dec7d4]">|</span>
            <button type="button" onClick={() => onNavigate?.('official-rules')} className="hover:text-[#d60c6b] cursor-pointer bg-transparent border-none p-0">
              Cookie Policy
            </button>
            <span className="text-[#dec7d4]">|</span>
            <button type="button" onClick={() => onNavigate?.('admin')} className="hover:text-[#d60c6b] cursor-pointer bg-transparent border-none p-0">
              Accessibility
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
