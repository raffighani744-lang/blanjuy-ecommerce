import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { getEffectivePrice } from '../../lib/format';
import { ProductCard } from './ProductCard';

type SortOption = 'newest' | 'bestseller' | 'price_asc' | 'price_desc';

export const CatalogPage: React.FC = () => {
  const {
    products,
    categories,
    selectedCategorySlug,
    setSelectedCategorySlug,
    globalSearch,
    setGlobalSearch,
    isLoadingData,
  } = useStore();

  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('bestseller');
  const [page, setPage] = useState(1);

  const PAGE_SIZE = 9;

  useEffect(() => {
    setPage(1);
  }, [selectedCategorySlug, globalSearch, minPrice, maxPrice, onlyInStock, sortBy]);

  const activeCategories = useMemo(
    () => categories.filter((c) => c.isActive),
    [categories],
  );

  const filteredProducts = useMemo(() => {
    const searchLower = globalSearch.trim().toLowerCase();
    const minVal = minPrice ? Number(minPrice) : 0;
    const maxVal = maxPrice ? Number(maxPrice) : Infinity;

    const list = products.filter((p) => {
      if (p.status !== 'active') return false;
      if (selectedCategorySlug !== 'all') {
        const cat = activeCategories.find((c) => c.slug === selectedCategorySlug);
        if (cat && p.categoryId !== cat.id) return false;
      }
      if (onlyInStock && p.stock <= 0) return false;

      const effPrice = getEffectivePrice(p.price, p.discountPrice);
      if (effPrice < minVal || effPrice > maxVal) return false;

      if (searchLower) {
        const haystack = `${p.name} ${p.description} ${p.categoryName} ${p.sku}`.toLowerCase();
        if (!haystack.includes(searchLower)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'price_asc') {
        return getEffectivePrice(a.price, a.discountPrice) - getEffectivePrice(b.price, b.discountPrice);
      }
      if (sortBy === 'price_desc') {
        return getEffectivePrice(b.price, b.discountPrice) - getEffectivePrice(a.price, a.discountPrice);
      }
      if (sortBy === 'newest') {
        return b.createdAt.localeCompare(a.createdAt);
      }
      return b.soldCount - a.soldCount;
    });

    return list;
  }, [
    activeCategories,
    globalSearch,
    maxPrice,
    minPrice,
    onlyInStock,
    products,
    selectedCategorySlug,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const paginatedProducts = filteredProducts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const resetFilters = () => {
    setSelectedCategorySlug('all');
    setGlobalSearch('');
    setMinPrice('');
    setMaxPrice('');
    setOnlyInStock(false);
    setSortBy('bestseller');
    setPage(1);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-zinc-200">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-zinc-950">
            Katalog Produk BLANJUY
          </h1>
          <p className="text-sm text-zinc-600 mt-1 tabular-nums">
            Menampilkan {filteredProducts.length} produk terkurasi
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:flex-initial">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Cari nama atau SKU..."
              className="w-full sm:w-64 pl-9 pr-3 py-2 text-sm bg-zinc-50 border border-zinc-200 rounded-lg focus:bg-white focus:border-blue-600 outline-none"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Urutkan produk"
            className="px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg focus:border-blue-600 outline-none font-medium text-zinc-800 cursor-pointer"
          >
            <option value="bestseller">Urutkan: Terlaris</option>
            <option value="newest">Urutkan: Terbaru</option>
            <option value="price_asc">Harga: Termurah</option>
            <option value="price_desc">Harga: Termahal</option>
          </select>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Sidebar Filters */}
        <aside className="lg:col-span-3 space-y-6">
          <div className="border border-zinc-200 rounded-xl p-5 bg-white space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-zinc-950">
                <SlidersHorizontal className="w-4 h-4 text-blue-600" />
                Filter Produk
              </div>
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-medium text-zinc-500 hover:text-blue-600 inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            </div>

            {/* Categories */}
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-zinc-500 mb-3">
                Kategori
              </p>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategorySlug('all')}
                  className={`w-full text-left px-3 py-2 text-sm rounded-lg transition-colors cursor-pointer ${
                    selectedCategorySlug === 'all'
                      ? 'bg-blue-50 text-blue-700 font-semibold'
                      : 'text-zinc-700 hover:bg-zinc-50'
                  }`}
                >
                  Semua Kategori
                </button>
                {activeCategories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategorySlug(cat.slug)}
                    className={`w-full text-left px-3 py-2 text-sm rounded-lg transition-colors cursor-pointer ${
                      selectedCategorySlug === cat.slug
                        ? 'bg-blue-50 text-blue-700 font-semibold'
                        : 'text-zinc-700 hover:bg-zinc-50'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Price Range */}
            <div className="pt-5 border-t border-zinc-200">
              <p className="text-xs font-bold uppercase tracking-wider text-zinc-500 mb-3">
                Rentang Harga (IDR)
              </p>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  placeholder="Min"
                  aria-label="Harga minimum"
                  className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg focus:border-blue-600 outline-none tabular-nums"
                />
                <input
                  type="number"
                  min={0}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  placeholder="Maks"
                  aria-label="Harga maksimum"
                  className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg focus:border-blue-600 outline-none tabular-nums"
                />
              </div>
            </div>

            {/* Availability */}
            <div className="pt-5 border-t border-zinc-200">
              <label className="flex items-center gap-2.5 text-sm text-zinc-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyInStock}
                  onChange={(e) => setOnlyInStock(e.target.checked)}
                  className="w-4 h-4 rounded border-zinc-300 text-blue-600 focus:ring-blue-600"
                />
                Hanya tampilkan stok tersedia
              </label>
            </div>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          {isLoadingData ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="border border-zinc-200 rounded-xl overflow-hidden bg-white animate-pulse"
                >
                  <div className="aspect-[4/3] bg-zinc-200" />
                  <div className="p-4 space-y-3">
                    <div className="h-3 w-1/3 bg-zinc-200 rounded" />
                    <div className="h-4 w-3/4 bg-zinc-200 rounded" />
                    <div className="h-5 w-1/2 bg-zinc-200 rounded mt-4" />
                  </div>
                </div>
              ))}
            </div>
          ) : paginatedProducts.length === 0 ? (
            <div className="border border-zinc-200 rounded-xl p-12 text-center bg-zinc-50">
              <p className="font-display text-lg font-bold text-zinc-950">
                Produk Tidak Ditemukan
              </p>
              <p className="text-sm text-zinc-600 mt-1 mb-6">
                Coba ubah kata kunci pencarian atau reset filter kategori dan harga.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="px-5 py-2.5 bg-zinc-950 text-white text-sm font-semibold rounded-lg hover:bg-blue-600 transition-colors cursor-pointer"
              >
                Tampilkan Semua Produk
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {paginatedProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="mt-10 pt-6 border-t border-zinc-200 flex items-center justify-between gap-4">
                  <p className="text-xs text-zinc-500 tabular-nums">
                    Halaman {page} dari {totalPages}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={page === 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="p-2 border border-zinc-200 rounded-lg text-zinc-700 hover:bg-zinc-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                      aria-label="Halaman sebelumnya"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    {Array.from({ length: totalPages }).map((_, idx) => {
                      const pNum = idx + 1;
                      return (
                        <button
                          key={pNum}
                          type="button"
                          onClick={() => setPage(pNum)}
                          className={`w-9 h-9 text-sm font-semibold rounded-lg tabular-nums transition-colors cursor-pointer ${
                            page === pNum
                              ? 'bg-zinc-950 text-white'
                              : 'border border-zinc-200 text-zinc-700 hover:bg-zinc-50'
                          }`}
                        >
                          {pNum}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      disabled={page === totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="p-2 border border-zinc-200 rounded-lg text-zinc-700 hover:bg-zinc-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                      aria-label="Halaman berikutnya"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
