import React, { useState } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatIDR } from '../../lib/format';
import { ProductMedia } from '../ProductMedia';

export const CartPage: React.FC = () => {
  const {
    cart,
    products,
    vouchers,
    appliedVoucherCode,
    updateCartQty,
    removeFromCart,
    applyVoucher,
    removeVoucher,
    navigateCustomer,
    currentUser,
    pushToast,
  } = useStore();

  const [voucherInput, setVoucherInput] = useState(appliedVoucherCode);

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const activeVoucher = appliedVoucherCode
    ? vouchers.find((v) => v.code.toUpperCase() === appliedVoucherCode.toUpperCase() && v.isActive)
    : undefined;

  let discountAmount = 0;
  if (activeVoucher && subtotal >= activeVoucher.minPurchase) {
    if (activeVoucher.discountType === 'percent') {
      discountAmount = Math.round((subtotal * activeVoucher.discountValue) / 100);
      if (activeVoucher.maxDiscount) {
        discountAmount = Math.min(discountAmount, activeVoucher.maxDiscount);
      }
    } else {
      discountAmount = Math.min(subtotal, activeVoucher.discountValue);
    }
  }

  const total = Math.max(0, subtotal - discountAmount);

  const handleApplyVoucher = (e: React.FormEvent) => {
    e.preventDefault();
    const res = applyVoucher(voucherInput);
    pushToast({
      type: res.ok ? 'success' : 'error',
      title: res.ok ? 'Voucher Diterapkan' : 'Voucher Gagal',
      description: res.message,
    });
  };

  const handleProceedCheckout = () => {
    if (!currentUser) {
      pushToast({
        type: 'info',
        title: 'Silakan Masuk Terlebih Dahulu',
        description: 'Masuk atau gunakan akun demo pelanggan untuk melanjutkan checkout.',
      });
      navigateCustomer('auth');
      return;
    }
    navigateCustomer('checkout');
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <div className="w-16 h-16 rounded-2xl bg-zinc-100 text-zinc-400 flex items-center justify-center mx-auto mb-5">
          <ShoppingBag className="w-8 h-8" />
        </div>
        <h1 className="font-display text-2xl font-extrabold text-zinc-950">
          Keranjang Belanja Anda Masih Kosong
        </h1>
        <p className="text-sm text-zinc-600 mt-2 mb-8">
          Temukan perangkat elektronik, fashion, kecantikan, dan peralatan rumah pilihan di katalog BLANJUY.
        </p>
        <button
          type="button"
          onClick={() => navigateCustomer('catalog', { categorySlug: 'all' })}
          className="inline-flex items-center gap-2 px-6 py-3 bg-zinc-950 hover:bg-blue-600 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
        >
          Mulai Belanja
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
      <div className="pb-6 border-b border-zinc-200 flex items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-zinc-950">
            Keranjang Belanja
          </h1>
          <p className="text-sm text-zinc-600 mt-1 tabular-nums">
            {cart.reduce((s, i) => s + i.quantity, 0)} barang siap diproses
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigateCustomer('catalog')}
          className="text-sm font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
        >
          Tambah Produk Lain
        </button>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Cart Items */}
        <div className="lg:col-span-8 space-y-4">
          {cart.map((item) => {
            const liveProd = products.find((p) => p.id === item.productId);
            const maxStock = liveProd ? liveProd.stock : 99;
            return (
              <div
                key={item.productId}
                className="border border-zinc-200 rounded-xl p-4 sm:p-5 bg-white flex flex-col sm:flex-row gap-4 sm:items-center justify-between"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <button
                    type="button"
                    onClick={() => navigateCustomer('product', { productId: item.productId })}
                    className="w-24 h-20 rounded-lg overflow-hidden bg-zinc-100 border border-zinc-200 shrink-0 cursor-pointer"
                  >
                    <ProductMedia
                      imageUrl={item.imageUrl}
                      visualKey={item.visualKey}
                      name={item.name}
                    />
                  </button>

                  <div className="min-w-0">
                    <p className="text-xs text-zinc-500">
                      {item.categoryName} · <span className="font-mono">{item.sku}</span>
                    </p>
                    <button
                      type="button"
                      onClick={() => navigateCustomer('product', { productId: item.productId })}
                      className="text-left cursor-pointer"
                    >
                      <h3 className="font-display text-sm sm:text-base font-bold text-zinc-950 hover:text-blue-600 transition-colors line-clamp-2">
                        {item.name}
                      </h3>
                    </button>
                    <p className="text-sm font-semibold text-zinc-900 mt-1 tabular-nums">
                      {formatIDR(item.price)}
                      {item.originalPrice > item.price && (
                        <span className="ml-2 text-xs text-zinc-400 line-through">
                          {formatIDR(item.originalPrice)}
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-5 pt-3 sm:pt-0 border-t sm:border-t-0 border-zinc-100">
                  <div className="inline-flex items-center border border-zinc-200 rounded-lg">
                    <button
                      type="button"
                      onClick={() => updateCartQty(item.productId, item.quantity - 1)}
                      className="p-2 text-zinc-600 hover:text-zinc-950 cursor-pointer"
                      aria-label="Kurangi kuantitas"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="px-3 text-sm font-bold text-zinc-950 tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      disabled={item.quantity >= maxStock}
                      onClick={() => updateCartQty(item.productId, item.quantity + 1)}
                      className="p-2 text-zinc-600 hover:text-zinc-950 disabled:opacity-40 cursor-pointer"
                      aria-label="Tambah kuantitas"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="text-right min-w-[110px]">
                    <p className="font-display text-sm sm:text-base font-bold text-zinc-950 tabular-nums">
                      {formatIDR(item.price * item.quantity)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeFromCart(item.productId)}
                    aria-label="Hapus produk"
                    className="p-2 text-zinc-400 hover:text-rose-600 rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Summary */}
        <aside className="lg:col-span-4 border border-zinc-200 rounded-2xl p-6 bg-zinc-50 space-y-5 lg:sticky lg:top-24">
          <h2 className="font-display text-lg font-bold text-zinc-950">
            Ringkasan Belanja
          </h2>

          <form onSubmit={handleApplyVoucher} className="space-y-2">
            <label className="block text-xs font-semibold text-zinc-700">
              Kode Promo / Voucher
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={voucherInput}
                  onChange={(e) => setVoucherInput(e.target.value.toUpperCase())}
                  placeholder="BLANJUY20"
                  className="w-full pl-8 pr-3 py-2 text-xs font-mono bg-white border border-zinc-200 rounded-lg focus:border-blue-600 outline-none uppercase"
                />
              </div>
              <button
                type="submit"
                className="px-3.5 py-2 bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
              >
                Pakai
              </button>
            </div>
            {appliedVoucherCode && (
              <div className="flex items-center justify-between text-xs text-blue-700 bg-blue-50 px-3 py-1.5 rounded-lg">
                <span>Voucher aktif: <strong className="font-mono">{appliedVoucherCode}</strong></span>
                <button
                  type="button"
                  onClick={() => {
                    removeVoucher();
                    setVoucherInput('');
                  }}
                  aria-label="Hapus voucher"
                  className="text-blue-700 hover:text-blue-950 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </form>

          <div className="space-y-2.5 pt-4 border-t border-zinc-200 text-sm">
            <div className="flex items-center justify-between text-zinc-600">
              <span>Subtotal Produk</span>
              <span className="font-semibold text-zinc-950 tabular-nums">{formatIDR(subtotal)}</span>
            </div>
            <div className="flex items-center justify-between text-zinc-600">
              <span>Diskon Voucher</span>
              <span className="font-semibold text-emerald-700 tabular-nums">
                -{formatIDR(discountAmount)}
              </span>
            </div>
            <div className="flex items-center justify-between text-zinc-950 font-bold text-base pt-3 border-t border-zinc-200">
              <span>Estimasi Total</span>
              <span className="font-display text-xl tabular-nums">{formatIDR(total)}</span>
            </div>
            <p className="text-xs text-zinc-500">
              Ongkos kirim dihitung pada langkah checkout.
            </p>
          </div>

          <button
            type="button"
            onClick={handleProceedCheckout}
            className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            Lanjut ke Checkout
            <ArrowRight className="w-4 h-4" />
          </button>
        </aside>
      </div>
    </div>
  );
};
