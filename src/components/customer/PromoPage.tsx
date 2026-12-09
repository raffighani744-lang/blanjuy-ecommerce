import React from 'react';
import { Copy, Tag, ArrowRight } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatDateWIB, formatIDR } from '../../lib/format';
import { ProductCard } from './ProductCard';

export const PromoPage: React.FC = () => {
  const { vouchers, products, applyVoucher, navigateCustomer, pushToast } = useStore();

  const activeVouchers = vouchers.filter((v) => v.isActive);
  const discountedProducts = products.filter(
    (p) => p.status === 'active' && (p.isFlashSale || (p.discountPrice && p.discountPrice < p.price)),
  );

  const handleUseVoucher = (code: string) => {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(code);
    }
    const res = applyVoucher(code);
    if (res.ok) {
      pushToast({ type: 'success', title: `Kode ${code} Diterapkan`, description: 'Voucher aktif di keranjang belanja Anda.' });
      navigateCustomer('cart');
    } else {
      pushToast({
        type: 'info',
        title: `Kode ${code} Disalin`,
        description: res.message,
      });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12 space-y-12">
      <div className="border-b border-zinc-200 pb-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-blue-600 mb-2">
          Penawaran Spesial BLANJUY
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-zinc-950">
          Promo, Voucher & Produk Hemat
        </h1>
        <p className="text-sm text-zinc-600 mt-2 max-w-2xl">
          Gunakan kode voucher aktif saat checkout atau pilih produk dengan harga spesial langsung.
        </p>
      </div>

      {/* Vouchers Grid */}
      <section>
        <h2 className="font-display text-xl font-bold text-zinc-950 mb-5">
          Voucher Tersedia ({activeVouchers.length})
        </h2>
        {activeVouchers.length === 0 ? (
          <div className="border border-zinc-200 rounded-xl p-8 text-center text-sm text-zinc-500 bg-zinc-50">
            Saat ini belum ada voucher aktif.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {activeVouchers.map((v) => (
              <div
                key={v.id}
                className="border border-zinc-200 rounded-xl p-6 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-xs text-blue-600 font-semibold">
                    <Tag className="w-3.5 h-3.5" />
                    <span className="font-mono tracking-wider">{v.code}</span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-zinc-950">{v.title}</h3>
                  <p className="text-xs text-zinc-600 tabular-nums">
                    {v.discountType === 'percent'
                      ? `Diskon ${v.discountValue}%${v.maxDiscount ? ` (maks. ${formatIDR(v.maxDiscount)})` : ''}`
                      : `Potongan ${formatIDR(v.discountValue)}`}{' '}
                    · Min. belanja {formatIDR(v.minPurchase)}
                  </p>
                  <p className="text-xs text-zinc-400 tabular-nums">
                    Berlaku hingga {formatDateWIB(v.endDate)} · Tersisa {Math.max(0, v.usageLimit - v.usedCount)} kuota
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleUseVoucher(v.code)}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-zinc-950 hover:bg-blue-600 text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Salin & Pakai
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Discounted Products */}
      <section>
        <div className="flex items-center justify-between gap-4 mb-6">
          <h2 className="font-display text-xl font-bold text-zinc-950">
            Produk Harga Spesial ({discountedProducts.length})
          </h2>
          <button
            type="button"
            onClick={() => navigateCustomer('catalog', { categorySlug: 'all' })}
            className="text-sm font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 cursor-pointer"
          >
            Semua Produk
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {discountedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    </div>
  );
};
