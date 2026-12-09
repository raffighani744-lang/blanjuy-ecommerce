import React, { useState } from 'react';
import {
  Heart,
  LayoutDashboard,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';

export const Navbar: React.FC = () => {
  const {
    customerPage,
    navigateCustomer,
    setMode,
    isAdmin,
    currentUser,
    cart,
    wishlistIds,
    globalSearch,
    setGlobalSearch,
    settings,
  } = useStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const totalCartQty = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigateCustomer('catalog');
    setMobileMenuOpen(false);
  };

  const navItems: { id: 'home' | 'catalog' | 'promo' | 'tracking'; label: string; categorySlug?: string }[] = [
    { id: 'home', label: 'Beranda' },
    { id: 'catalog', label: 'Produk', categorySlug: 'all' },
    { id: 'promo', label: 'Promo' },
    { id: 'tracking', label: 'Lacak Pesanan' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-zinc-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Brand Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Menu navigasi"
            className="lg:hidden p-2 -ml-2 text-zinc-700 hover:text-zinc-950 rounded-lg cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={() => navigateCustomer('home')}
            className="font-display text-xl font-extrabold tracking-tight text-zinc-950 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {settings.storeName || 'BLANJUY'}
          </button>
        </div>

        {/* Zone 2: Clean Single-Line Nav + Search */}
        <div className="hidden lg:flex items-center gap-6 flex-1 min-w-0">
          <nav className="flex items-center gap-6 text-sm font-medium">
            {navItems.map((item) => {
              const active = customerPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    navigateCustomer(item.id, {
                      categorySlug: item.categorySlug,
                    })
                  }
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 cursor-pointer ${
                    active
                      ? 'text-blue-600 border-blue-600'
                      : 'text-zinc-600 border-transparent hover:text-zinc-950'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-sm ml-auto">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={globalSearch}
              onChange={(e) => {
                setGlobalSearch(e.target.value);
                if (customerPage !== 'catalog' && e.target.value.trim().length > 0) {
                  navigateCustomer('catalog');
                }
              }}
              placeholder="Cari headphone, skincare, kettle..."
              aria-label="Cari produk"
              className="w-full pl-9 pr-3 py-1.5 text-sm bg-zinc-100 border border-transparent focus:bg-white focus:border-blue-600 rounded-lg outline-none transition-colors text-zinc-950 placeholder:text-zinc-500"
            />
          </form>
        </div>

        {/* Zone 3: Actions */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {isAdmin && (
            <button
              type="button"
              onClick={() => setMode('admin')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              Admin
            </button>
          )}

          <button
            type="button"
            onClick={() => navigateCustomer('profile')}
            aria-label="Wishlist"
            className="relative p-2 text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100 rounded-lg transition-colors cursor-pointer"
          >
            <Heart className="w-5 h-5" />
            {wishlistIds.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-zinc-950 text-white text-[10px] font-bold rounded-full flex items-center justify-center tabular-nums">
                {wishlistIds.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => navigateCustomer('cart')}
            aria-label="Keranjang Belanja"
            className="relative p-2 text-zinc-700 hover:text-zinc-950 hover:bg-zinc-100 rounded-lg transition-colors cursor-pointer"
          >
            <ShoppingBag className="w-5 h-5" />
            {totalCartQty > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-blue-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center tabular-nums">
                {totalCartQty}
              </span>
            )}
          </button>

          {currentUser ? (
            <button
              type="button"
              onClick={() => navigateCustomer('profile')}
              className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-zinc-900 bg-zinc-100 hover:bg-zinc-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <User className="w-4 h-4 text-zinc-700" />
              <span className="max-w-[110px] truncate hidden sm:inline">
                {currentUser.name.split(' ')[0]}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigateCustomer('auth')}
              className="px-4 py-2 text-sm font-semibold text-white bg-zinc-950 hover:bg-blue-600 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Masuk
            </button>
          )}
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-zinc-200 bg-white px-4 py-4 space-y-4">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Cari produk BLANJUY..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-zinc-100 rounded-lg outline-none focus:ring-2 focus:ring-blue-600"
            />
          </form>

          <nav className="grid grid-cols-2 gap-2">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  navigateCustomer(item.id, { categorySlug: item.categorySlug });
                  setMobileMenuOpen(false);
                }}
                className={`px-3 py-2.5 text-left text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                  customerPage === item.id
                    ? 'bg-blue-50 text-blue-700'
                    : 'bg-zinc-50 text-zinc-800 hover:bg-zinc-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setMode('admin');
                setMobileMenuOpen(false);
              }}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-blue-700 bg-blue-50 rounded-lg cursor-pointer"
            >
              <LayoutDashboard className="w-4 h-4" />
              Buka Admin Dashboard
            </button>
          )}
        </div>
      )}
    </header>
  );
};
