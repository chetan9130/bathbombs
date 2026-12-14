import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  ShoppingCart,
  User,
  ChevronDown,
  X,
  Heart,
  Menu,
  Truck,
  Gift,
  Crown,
  LogOut,
  PackageCheck,
  Store,
  Home as HomeIcon,
  Users,
  Megaphone,
  Gem,
  Video,
  ArrowRight,
} from 'lucide-react';
import type { UserProfile, Product } from '../../types';
import { isRepresentativeUser } from '../../types';
import { productService, resolveProductImage } from '../../services/productService';
import {
  NAVIGATION_CATEGORIES,
  type NavigationCategory,
} from '../../data/navigationCategories';

export interface HeaderProps {
  cartCount?: number;
  cartSubtotal?: number;
  user?: UserProfile | null;
  activeView?:
    | 'home'
    | 'shop'
    | 'collection'
    | 'categories'
    | 'product-details'
    | 'checkout'
    | 'order-confirmation'
    | 'account'
    | 'affiliate'
    | 'about'
    | 'contact'
    | 'rewards'
    | 'videos'
    | 'video-details'
    | 'admin'
    | 'admin-login'
    | 'appraisal'
    | 'refund-policy'
    | 'terms'
    | 'official-rules'
    | 'shipping-policy'
    | 'privacy'
    | 'faqs'
    | 'not-found';
  activeCollectionHandle?: string;
  onOpenCart?: () => void;
  wishlistCount?: number;
  onOpenAuth?: (mode?: 'login' | 'signup' | 'forgot') => void;
  onLogout?: () => void;
  searchQuery?: string;
  onSearch?: (query: string) => void;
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
  onNavigateToAccount?: (tab?: 'profile' | 'orders' | 'addresses' | 'wishlist' | 'settings' | 'affiliate') => void;
  onNavigateToAffiliate?: () => void;
  onOpenSubscription?: () => void;
  onNavigateToAdmin?: () => void;
  onSelectProduct?: (product: Product) => void;
  onSelectCategory?: (category: string) => void;
  onSelectCollection?: (handle: string) => void;
}

const DESKTOP_CATEGORY_IDS = [
  'candles',
  'wax-melts',
  'bath-bombs',
  'soaps',
  'jewelry',
  'candy',
  'chocolates',
  'slimes',
  'cards',
];

const DESKTOP_CATEGORIES: NavigationCategory[] = DESKTOP_CATEGORY_IDS.map((id) =>
  NAVIGATION_CATEGORIES.find((cat) => cat.id === id)
).filter((cat): cat is NavigationCategory => Boolean(cat));

export const BathBombsLogo: React.FC<{ className?: string; compact?: boolean }> = ({
  className = '',
  compact = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (!imgFailed) {
    return (
      <img
        src="/assets/bathbombs/logo-cropped.png"
        alt="BathBombs.com"
        onError={() => setImgFailed(true)}
        className={`${compact ? 'h-14 sm:h-16' : 'h-16 sm:h-[76px] lg:h-[84px]'} w-auto object-contain select-none mix-blend-multiply ${className}`}
      />
    );
  }

  return (
    <span className={`inline-flex items-baseline font-black tracking-tight select-none ${className}`}>
      <span className="text-[22px] sm:text-[26px] text-[#1e1520] leading-none">BATH</span>
      <span className="relative text-[22px] sm:text-[26px] text-[#d60c6b] leading-none">
        BOMBS
        <span
          aria-hidden="true"
          className="absolute -top-2 left-3 w-2.5 h-2.5 rounded-full bg-[#f472b6]/80"
        />
        <span
          aria-hidden="true"
          className="absolute -top-3.5 left-6 w-1.5 h-1.5 rounded-full bg-[#d60c6b]/70"
        />
      </span>
      <span className="text-[11px] sm:text-[13px] font-extrabold text-[#1e1520] ml-0.5">.COM™</span>
    </span>
  );
};

export const Header: React.FC<HeaderProps> = ({
  cartCount = 0,
  wishlistCount = 0,
  user = null,
  activeView = 'home',
  activeCollectionHandle = '',
  onOpenCart,
  onOpenAuth,
  onLogout,
  searchQuery: externalSearchQuery,
  onSearch,
  onNavigate,
  onNavigateToAccount,
  onNavigateToAffiliate,
  onOpenSubscription,
  onSelectProduct,
  onSelectCollection,
}) => {
  const [searchQuery, setSearchQuery] = useState(externalSearchQuery || '');
  const [matchingProducts, setMatchingProducts] = useState<Product[]>([]);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [expandedMobileCat, setExpandedMobileCat] = useState<string | null>('bath-bombs');
  const [isScrolled, setIsScrolled] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const dropdownTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (externalSearchQuery !== undefined) {
      setSearchQuery(externalSearchQuery);
    }
  }, [externalSearchQuery]);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setIsSearchOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setMatchingProducts([]);
      setIsSearching(false);
      return;
    }
    let active = true;
    setIsSearching(true);
    const timer = setTimeout(() => {
      productService
        .searchProducts(q, 6)
        .then((res) => {
          if (active) {
            setMatchingProducts(res || []);
            setIsSearching(false);
          }
        })
        .catch(() => {
          if (active) {
            setMatchingProducts([]);
            setIsSearching(false);
          }
        });
    }, 180);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setIsSearchOpen(false);
    onSearch?.(q);
  };

  const handleCollectionNav = (handle: string) => {
    setOpenDropdownId(null);
    setIsMobileMenuOpen(false);
    if (onSelectCollection) {
      onSelectCollection(handle);
    } else {
      window.history.pushState({ view: 'collection', collectionHandle: handle }, '', `/collections/${handle}`);
      window.dispatchEvent(new CustomEvent('ils_route_change', { detail: { route: 'collection', handle } }));
    }
  };

  const openMenu = (id: string) => {
    if (dropdownTimerRef.current) clearTimeout(dropdownTimerRef.current);
    setOpenDropdownId(id);
  };

  const closeMenuDelayed = () => {
    if (dropdownTimerRef.current) clearTimeout(dropdownTimerRef.current);
    dropdownTimerRef.current = setTimeout(() => setOpenDropdownId(null), 160);
  };

  const handleBecomeRepClick = () => {
    setIsMobileMenuOpen(false);
    if (isRepresentativeUser(user)) {
      onNavigateToAffiliate?.();
    } else if (onOpenSubscription) {
      onOpenSubscription();
    } else {
      onNavigate?.('affiliate');
    }
  };

  const isRep = isRepresentativeUser(user);
  const activeDropdownCategory = DESKTOP_CATEGORIES.find((c) => c.id === openDropdownId) || null;

  return (
    <header
      className={`sticky top-0 z-40 w-full bg-white transition-shadow duration-200 ${
        isScrolled ? 'shadow-[0_6px_24px_rgba(157,11,82,0.08)]' : ''
      }`}
    >
      {/* 1. Top Magenta Announcement Bar */}
      <div className="bg-[#d60c6b] text-white text-[11px] sm:text-[12.5px] font-semibold">
        <div className="max-w-[1380px] mx-auto px-3 sm:px-6 h-9 flex items-center justify-center gap-4 sm:gap-8 overflow-x-auto no-scrollbar whitespace-nowrap">
          <div className="inline-flex items-center gap-1.5 shrink-0">
            <Truck className="w-3.5 h-3.5 text-pink-100 stroke-[2]" />
            <span>Free Shipping on Orders $50+</span>
          </div>

          <span className="hidden sm:inline text-white/40">|</span>

          <button
            type="button"
            onClick={() => handleCollectionNav('cash-bath-bombs')}
            className="hidden sm:inline-flex items-center gap-1.5 text-white hover:text-pink-100 transition-colors cursor-pointer bg-transparent border-none p-0 shrink-0"
          >
            <Gift className="w-3.5 h-3.5 text-pink-100 stroke-[2]" />
            <span>Surprise Inside Every Bath Bomb!</span>
          </button>

          <span className="hidden md:inline text-white/40">|</span>

          <button
            type="button"
            onClick={() => onNavigate?.('rewards')}
            className="hidden md:inline-flex items-center gap-1.5 text-white hover:text-pink-100 transition-colors cursor-pointer bg-transparent border-none p-0 shrink-0"
          >
            <Crown className="w-3.5 h-3.5 text-pink-100 stroke-[2]" />
            <span>Join Our Rewards &amp; Earn Points</span>
          </button>
        </div>
      </div>

      {/* 2. Main Header Row: Logo | Search | Login, Become a Rep, Wishlist, Cart */}
      <div className="border-b border-[#f3e3ec] bg-white">
        <div className="max-w-[1380px] mx-auto px-3 sm:px-6 h-[80px] sm:h-[96px] flex items-center justify-between gap-3 sm:gap-4">
          {/* Mobile Menu Toggle + Logo */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Open menu"
              className="xl:hidden p-2 -ml-1 rounded-full text-[#1e1520] hover:bg-[#fdf2f7] hover:text-[#d60c6b] transition-colors cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate?.('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="flex items-center focus:outline-none"
              aria-label="BathBombs.com Home"
            >
              <BathBombsLogo />
            </a>
          </div>

          {/* Center Pill Search Bar */}
          <div ref={searchRef} className="hidden md:block relative flex-1 max-w-[480px]">
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center w-full h-[42px] rounded-full bg-[#fdf9fb] border border-[#e9d5e0] focus-within:border-[#d60c6b] focus-within:bg-white focus-within:shadow-[0_0_0_3px_rgba(214,12,107,0.1)] transition-all pl-4 pr-1"
            >
              <Search className="w-4 h-4 text-[#9a8696] shrink-0 mr-2" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setIsSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setIsSearchOpen(true);
                }}
                placeholder="Search for bath bombs, gift sets, candles..."
                className="w-full bg-transparent text-[13.5px] text-[#1e1520] placeholder-[#8b7a87] outline-none border-none pr-2"
                aria-label="Search bath bombs, gift sets, collections"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setMatchingProducts([]);
                  }}
                  aria-label="Clear search"
                  className="p-1 text-[#8b7a87] hover:text-[#1e1520] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="submit"
                aria-label="Search"
                className="w-[34px] h-[34px] rounded-full bg-[#d60c6b] hover:bg-[#b5095a] text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              >
                <Search className="w-4 h-4 stroke-[2.2]" />
              </button>
            </form>

            {/* Instant Search Results Dropdown */}
            {isSearchOpen && searchQuery.trim().length >= 2 && (
              <div className="absolute left-0 right-0 top-[48px] bg-white rounded-2xl border border-[#f1dce6] shadow-[0_16px_40px_rgba(157,11,82,0.12)] overflow-hidden z-50">
                {isSearching ? (
                  <div className="p-4 text-center text-xs text-[#6c5d6b]">Searching catalog...</div>
                ) : matchingProducts.length > 0 ? (
                  <div className="divide-y divide-[#f8ebf1]">
                    {matchingProducts.map((product) => (
                      <button
                        key={product.id}
                        type="button"
                        onClick={() => {
                          setIsSearchOpen(false);
                          onSelectProduct?.(product);
                        }}
                        className="w-full flex items-center gap-3 p-2.5 hover:bg-[#fdf2f7] text-left transition-colors cursor-pointer"
                      >
                        <img
                          src={resolveProductImage(product.image, product.name, product.category, product.slug || product.id)}
                          alt={product.name}
                          className="w-11 h-11 rounded-xl object-contain bg-white border border-[#f3e3ec] p-0.5 shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-[#1e1520] truncate">{product.name}</div>
                          <div className="text-[11px] font-extrabold text-[#d60c6b]">${product.price.toFixed(2)}</div>
                        </div>
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        setIsSearchOpen(false);
                        onSearch?.(searchQuery.trim());
                      }}
                      className="w-full py-2.5 text-center text-xs font-bold text-[#d60c6b] hover:bg-[#fdf2f7] transition-colors cursor-pointer"
                    >
                      View all results for &ldquo;{searchQuery.trim()}&rdquo; →
                    </button>
                  </div>
                ) : (
                  <div className="p-4 text-center text-xs text-[#6c5d6b]">
                    No products matched &ldquo;{searchQuery.trim()}&rdquo;.
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Actions: Login | Become a Representative | Wishlist | Cart */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Login / Account */}
            <div ref={userMenuRef} className="relative">
              {user ? (
                <>
                  <button
                    type="button"
                    onClick={() => setIsUserMenuOpen((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#1e1520] hover:text-[#d60c6b] transition-colors cursor-pointer py-1.5 px-1.5"
                  >
                    <User className="w-[18px] h-[18px] text-[#d60c6b] stroke-[1.9]" />
                    <span className="hidden sm:inline max-w-[90px] truncate">{user.name?.split(' ')[0] || 'Account'}</span>
                  </button>

                  {isUserMenuOpen && (
                    <div className="absolute right-0 top-11 w-52 bg-white rounded-2xl border border-[#f1dce6] shadow-[0_14px_36px_rgba(157,11,82,0.12)] py-2 z-50">
                      <div className="px-4 py-2 border-b border-[#f5e6ee]">
                        <div className="text-xs font-bold text-[#1e1520] truncate">{user.name}</div>
                        <div className="text-[11px] text-[#6c5d6b] truncate">{user.email}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          onNavigateToAccount?.('profile');
                        }}
                        className="w-full px-4 py-2 text-left text-xs font-semibold text-[#1e1520] hover:bg-[#fdf2f7] hover:text-[#d60c6b] flex items-center gap-2 cursor-pointer"
                      >
                        <User className="w-3.5 h-3.5" /> My Profile
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsUserMenuOpen(false);
                          onNavigateToAccount?.('orders');
                        }}
                        className="w-full px-4 py-2 text-left text-xs font-semibold text-[#1e1520] hover:bg-[#fdf2f7] hover:text-[#d60c6b] flex items-center gap-2 cursor-pointer"
                      >
                        <PackageCheck className="w-3.5 h-3.5" /> Orders
                      </button>
                      {isRep && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsUserMenuOpen(false);
                            onNavigateToAffiliate?.();
                          }}
                          className="w-full px-4 py-2 text-left text-xs font-semibold text-[#d60c6b] hover:bg-[#fdf2f7] flex items-center gap-2 cursor-pointer"
                        >
                          <Store className="w-3.5 h-3.5" /> Rep Dashboard
                        </button>
                      )}
                      <div className="border-t border-[#f5e6ee] mt-1 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setIsUserMenuOpen(false);
                            onLogout?.();
                          }}
                          className="w-full px-4 py-2 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer"
                        >
                          <LogOut className="w-3.5 h-3.5" /> Sign Out
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenAuth?.('login')}
                  className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#1e1520] hover:text-[#d60c6b] transition-colors cursor-pointer py-1.5 px-1.5"
                >
                  <User className="w-[18px] h-[18px] text-[#2d1f2b] stroke-[1.8]" />
                  <span className="hidden sm:inline">Login</span>
                </button>
              )}
            </div>

            {/* Become a Representative Pill CTA */}
            <button
              type="button"
              onClick={handleBecomeRepClick}
              className="hidden lg:inline-flex items-center gap-2 h-[38px] px-4 rounded-full bg-[#d60c6b] hover:bg-[#b5095a] text-white text-[12.5px] font-bold shadow-[0_4px_14px_rgba(214,12,107,0.26)] transition-all cursor-pointer whitespace-nowrap"
            >
              <Users className="w-4 h-4 stroke-[2]" />
              <span>{isRep ? 'Rep Dashboard' : 'Become a Representative ($19.99/mo)'}</span>
            </button>

            {/* Wishlist */}
            <button
              type="button"
              onClick={() => {
                if (user) {
                  onNavigateToAccount?.('wishlist');
                } else {
                  onOpenAuth?.('login');
                }
              }}
              aria-label="Wishlist"
              className="relative inline-flex items-center justify-center w-9 h-9 rounded-full hover:bg-[#fdf2f7] text-[#1e1520] hover:text-[#d60c6b] transition-colors cursor-pointer"
            >
              <Heart className="w-[18px] h-[18px] text-[#d60c6b] stroke-[1.9]" />
              {wishlistCount > 0 && (
                <span className="absolute top-0.5 right-0.5 min-w-[15px] h-[15px] px-1 rounded-full bg-[#d60c6b] text-white text-[9.5px] font-bold flex items-center justify-center leading-none">
                  {wishlistCount}
                </span>
              )}
            </button>

            {/* Cart Pill */}
            <button
              type="button"
              onClick={() => onOpenCart?.()}
              aria-label={`Shopping cart with ${cartCount} items`}
              className="inline-flex items-center gap-1.5 h-[38px] px-3.5 rounded-full bg-[#fdf2f7] hover:bg-[#fae4ef] border border-[#f2d6e4] text-[#1e1520] transition-colors cursor-pointer"
            >
              <ShoppingCart className="w-[17px] h-[17px] text-[#d60c6b] stroke-[2]" />
              <span className="text-[13px] font-bold">Cart</span>
              <span className="text-[13px] font-extrabold text-[#6c5d6b]">{cartCount}</span>
            </button>
          </div>
        </div>

        {/* Mobile Search Bar */}
        <div className="md:hidden px-3 pb-3">
          <form
            onSubmit={handleSearchSubmit}
            className="flex items-center w-full h-[38px] rounded-full bg-[#fdf9fb] border border-[#e9d5e0] focus-within:border-[#d60c6b] pl-3.5 pr-1"
          >
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search bath bombs, candles, gifts..."
              className="w-full bg-transparent text-xs text-[#1e1520] placeholder-[#8b7a87] outline-none border-none"
            />
            <button
              type="submit"
              aria-label="Search"
              className="w-[30px] h-[30px] rounded-full bg-[#d60c6b] text-white flex items-center justify-center shrink-0"
            >
              <Search className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>

      {/* 3. Desktop Single-Line Full Navigation Bar */}
      <nav
        aria-label="Primary navigation"
        className="hidden xl:block relative bg-white border-b border-[#f3e3ec]"
        onMouseLeave={closeMenuDelayed}
      >
        <div className="max-w-[1380px] mx-auto px-4 h-[48px] flex items-center justify-between gap-2 text-[13px] font-semibold text-[#1e1520]">
          {/* Left & Center Category Links */}
          <div className="flex items-center gap-1">
            {/* Home Pill */}
            <button
              type="button"
              onClick={() => {
                onNavigate?.('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-colors cursor-pointer border-none whitespace-nowrap ${
                activeView === 'home'
                  ? 'bg-[#fdf2f7] text-[#d60c6b] font-bold'
                  : 'bg-transparent text-[#1e1520] hover:bg-[#fdf2f7] hover:text-[#d60c6b]'
              }`}
            >
              <HomeIcon className="w-3.5 h-3.5 stroke-[2.2]" />
              <span>Home</span>
            </button>

            {/* All Catalog Categories: Candles, Wax Melts, Bath + Bombs, Soaps, Jewelry, Candy, Chocolates, Slimes, Cards */}
            {DESKTOP_CATEGORIES.map((cat) => {
              const hasDropdown = Boolean(cat.columns && cat.columns.length > 0 && cat.id !== 'jewelry');
              const isActive =
                activeCollectionHandle === cat.slug ||
                openDropdownId === cat.id;

              return (
                <button
                  key={cat.id}
                  type="button"
                  onMouseEnter={() => (cat.columns && cat.columns.length > 0 ? openMenu(cat.id) : setOpenDropdownId(null))}
                  onClick={() => handleCollectionNav(cat.slug)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full transition-colors cursor-pointer border-none whitespace-nowrap ${
                    isActive
                      ? 'text-[#d60c6b] bg-[#fdf2f7] font-bold'
                      : 'bg-transparent text-[#1e1520] hover:text-[#d60c6b] hover:bg-[#fdf2f7]/70'
                  }`}
                >
                  <span>{cat.name}</span>
                  {hasDropdown && (
                    <ChevronDown
                      className={`w-3.5 h-3.5 opacity-60 transition-transform ${
                        openDropdownId === cat.id ? 'rotate-180 text-[#d60c6b]' : ''
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Right Divider + Utility Links (Become a Rep, Appraise, Videos) */}
          <div className="flex items-center gap-1 pl-3 border-l border-[#eedce6] shrink-0">
            <button
              type="button"
              onClick={() => onNavigate?.('affiliate')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full transition-colors cursor-pointer border-none whitespace-nowrap ${
                activeView === 'affiliate'
                  ? 'bg-[#fdf2f7] text-[#d60c6b] font-bold'
                  : 'bg-transparent text-[#1e1520] hover:text-[#d60c6b] hover:bg-[#fdf2f7]/70'
              }`}
            >
              <Megaphone className="w-3.5 h-3.5 text-[#d60c6b] stroke-[2]" />
              <span>Become a Rep</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate?.('appraisal')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full transition-colors cursor-pointer border-none whitespace-nowrap ${
                activeView === 'appraisal'
                  ? 'bg-[#fdf2f7] text-[#d60c6b] font-bold'
                  : 'bg-transparent text-[#1e1520] hover:text-[#d60c6b] hover:bg-[#fdf2f7]/70'
              }`}
            >
              <Gem className="w-3.5 h-3.5 text-[#d60c6b] stroke-[2]" />
              <span>Appraise</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate?.('videos')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full transition-colors cursor-pointer border-none whitespace-nowrap ${
                activeView === 'videos'
                  ? 'bg-[#fdf2f7] text-[#d60c6b] font-bold'
                  : 'bg-transparent text-[#1e1520] hover:text-[#d60c6b] hover:bg-[#fdf2f7]/70'
              }`}
            >
              <Video className="w-3.5 h-3.5 text-[#d60c6b] stroke-[2]" />
              <span>Videos</span>
            </button>
          </div>
        </div>

        {/* Mega-Menu Dropdown Panel */}
        {activeDropdownCategory && activeDropdownCategory.columns && (
          <div
            onMouseEnter={() => openMenu(activeDropdownCategory.id)}
            onMouseLeave={closeMenuDelayed}
            className="absolute left-0 right-0 top-full bg-white border-b border-[#f1dce6] shadow-[0_20px_48px_rgba(157,11,82,0.12)] z-50"
          >
            <div className="max-w-[1380px] mx-auto px-6 py-6 grid grid-cols-12 gap-6 items-start">
              <div
                className={`col-span-12 ${
                  activeDropdownCategory.spotlight ? 'lg:col-span-9' : ''
                } grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6`}
              >
                {activeDropdownCategory.columns.map((col) => (
                  <div key={col.heading}>
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#a80c55] mb-2.5 pb-1.5 border-b border-[#f5e4ee]">
                      {col.heading}
                    </div>
                    <ul className="list-none p-0 m-0 space-y-1">
                      {col.items.map((item) => (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => handleCollectionNav(item.slug)}
                            className="w-full text-left py-1.5 px-2 -mx-2 rounded-lg text-[13px] font-medium text-[#2d1f2b] hover:bg-[#fdf2f7] hover:text-[#d60c6b] transition-colors cursor-pointer flex items-center justify-between"
                          >
                            <span>{item.name}</span>
                            {item.isPopular && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[#fdf2f7] text-[#d60c6b]">
                                Popular
                              </span>
                            )}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              {activeDropdownCategory.spotlight && (
                <div className="hidden lg:block lg:col-span-3 rounded-2xl bg-[#fdf5f9] border border-[#f1dce6] p-4">
                  <div className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#d60c6b] mb-1">
                    {activeDropdownCategory.spotlight.badge}
                  </div>
                  <div className="text-[15px] font-bold text-[#1e1520] mb-1">
                    {activeDropdownCategory.spotlight.title}
                  </div>
                  <p className="text-[12px] text-[#6c5d6b] leading-snug m-0 mb-3">
                    {activeDropdownCategory.spotlight.subtitle}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleCollectionNav(activeDropdownCategory.slug)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#d60c6b] hover:bg-[#b5095a] text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    <span>{activeDropdownCategory.viewAllLabel || `Shop ${activeDropdownCategory.name}`}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </nav>

      {/* Mobile / Tablet Slide-Out Drawer */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 xl:hidden flex">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
            onClick={() => setIsMobileMenuOpen(false)}
          />
          <div className="relative w-[320px] max-w-[88vw] bg-white h-full shadow-2xl flex flex-col z-10 overflow-y-auto">
            <div className="flex items-center justify-between px-4 py-4 border-b border-[#f3e3ec]">
              <BathBombsLogo compact />
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(false)}
                aria-label="Close menu"
                className="p-1.5 rounded-full hover:bg-[#fdf2f7] text-[#1e1520]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 space-y-1 flex-1">
              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  onNavigate?.('home');
                }}
                className="w-full text-left px-3 py-2.5 rounded-xl font-bold text-sm text-[#d60c6b] bg-[#fdf2f7] flex items-center gap-2"
              >
                <HomeIcon className="w-4 h-4" /> Home
              </button>

              {DESKTOP_CATEGORIES.map((cat) => {
                const isExpanded = expandedMobileCat === cat.id;
                const allItems = (cat.columns || []).flatMap((c) => c.items);
                return (
                  <div key={cat.id} className="border-b border-[#f7eaf0] last:border-b-0">
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => handleCollectionNav(cat.slug)}
                        className="flex-1 text-left px-3 py-2.5 text-sm font-semibold text-[#1e1520] hover:text-[#d60c6b]"
                      >
                        {cat.name}
                      </button>
                      {allItems.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setExpandedMobileCat(isExpanded ? null : cat.id)}
                          aria-label={`Toggle ${cat.name} submenu`}
                          className="p-2 text-[#6c5d6b]"
                        >
                          <ChevronDown className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180 text-[#d60c6b]' : ''}`} />
                        </button>
                      )}
                    </div>
                    {isExpanded && allItems.length > 0 && (
                      <div className="pl-5 pr-2 pb-2 space-y-1">
                        {allItems.map((sub) => (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => handleCollectionNav(sub.slug)}
                            className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#554653] hover:bg-[#fdf2f7] hover:text-[#d60c6b]"
                          >
                            {sub.name}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              <div className="pt-3 space-y-1.5">
                <button
                  type="button"
                  onClick={handleBecomeRepClick}
                  className="w-full px-4 py-2.5 rounded-full bg-[#d60c6b] text-white text-xs font-bold flex items-center justify-center gap-2"
                >
                  <Users className="w-4 h-4" />
                  <span>{isRep ? 'Rep Dashboard' : 'Become a Representative ($19.99/mo)'}</span>
                </button>

                <div className="grid grid-cols-3 gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      onNavigate?.('affiliate');
                    }}
                    className="px-2 py-2 rounded-xl bg-[#fdf2f7] text-[#a80c55] text-[11px] font-bold flex flex-col items-center gap-1"
                  >
                    <Megaphone className="w-3.5 h-3.5" />
                    <span>Become a Rep</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      onNavigate?.('appraisal');
                    }}
                    className="px-2 py-2 rounded-xl bg-[#fdf2f7] text-[#a80c55] text-[11px] font-bold flex flex-col items-center gap-1"
                  >
                    <Gem className="w-3.5 h-3.5" />
                    <span>Appraise</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileMenuOpen(false);
                      onNavigate?.('videos');
                    }}
                    className="px-2 py-2 rounded-xl bg-[#fdf2f7] text-[#a80c55] text-[11px] font-bold flex flex-col items-center gap-1"
                  >
                    <Video className="w-3.5 h-3.5" />
                    <span>Videos</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
