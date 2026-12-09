import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Star,
  Truck,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import {
  formatDateWIB,
  formatIDR,
  getDiscountPercent,
  getEffectivePrice,
} from '../../lib/format';
import { ProductMedia } from '../ProductMedia';
import { ProductCard } from './ProductCard';

export const ProductDetailPage: React.FC = () => {
  const {
    products,
    selectedProductId,
    reviews,
    navigateCustomer,
    addToCart,
    toggleWishlist,
    wishlistIds,
    submitReview,
  } = useStore();

  const product = useMemo(
    () => products.find((p) => p.id === selectedProductId) || products[0],
    [products, selectedProductId],
  );

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [submittingRev, setSubmittingRev] = useState(false);

  if (!product) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <p className="text-zinc-600">Produk tidak ditemukan.</p>
      </div>
    );
  }

  const effPrice = getEffectivePrice(product.price, product.discountPrice);
  const discountPct = getDiscountPercent(product.price, product.discountPrice);
  const isWishlisted = wishlistIds.includes(product.id);

  const productReviews = reviews.filter((r) => r.productId === product.id && r.isPublished);
  const relatedProducts = products
    .filter((p) => p.categoryId === product.categoryId && p.id !== product.id && p.status === 'active')
    .slice(0, 4);

  const gallerySlots = product.images.length > 0 ? product.images : [''];

  const handleBuyNow = () => {
    addToCart(product, qty);
    navigateCustomer('checkout');
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (revComment.trim().length < 3) return;
    setSubmittingRev(true);
    const ok = await submitReview({
      productId: product.id,
      rating: revRating,
      comment: revComment,
    });
    setSubmittingRev(false);
    if (ok) {
      setRevComment('');
      setRevRating(5);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
      <button
        type="button"
        onClick={() => navigateCustomer('catalog')}
        className="inline-flex items-center gap-2 text-sm font-medium text-zinc-600 hover:text-zinc-950 mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Kembali ke Katalog
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Sticky Image Gallery */}
        <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-4">
          <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-zinc-200 bg-zinc-100">
            <ProductMedia
              imageUrl={gallerySlots[activeImageIdx] || product.images[0]}
              visualKey={activeImageIdx === 0 ? product.visualKey : undefined}
              name={product.name}
            />
          </div>

          {gallerySlots.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              {gallerySlots.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`w-20 h-16 rounded-lg overflow-hidden border-2 transition-colors shrink-0 cursor-pointer ${
                    activeImageIdx === idx ? 'border-blue-600' : 'border-zinc-200 opacity-75 hover:opacity-100'
                  }`}
                >
                  <ProductMedia imageUrl={img} name={`${product.name} ${idx + 1}`} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500">
              <span className="font-semibold uppercase tracking-wider text-blue-600">
                {product.categoryName}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">SKU: {product.sku}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-zinc-800 font-medium tabular-nums">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                {product.rating.toFixed(1)} ({product.reviewCount + productReviews.length} ulasan)
              </span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-zinc-950 mt-2 leading-tight">
              {product.name}
            </h1>
          </div>

          <div className="p-5 bg-zinc-50 border border-zinc-200 rounded-xl">
            <div className="flex items-baseline gap-3">
              <span className="font-display text-3xl font-extrabold text-zinc-950 tabular-nums">
                {formatIDR(effPrice)}
              </span>
              {discountPct > 0 && (
                <>
                  <span className="text-base text-zinc-400 line-through tabular-nums">
                    {formatIDR(product.price)}
                  </span>
                  <span className="text-xs font-bold text-blue-600">
                    Hemat {discountPct}%
                  </span>
                </>
              )}
            </div>
            <p className="text-xs text-zinc-600 mt-2 tabular-nums">
              Status Stok:{' '}
              <strong className={product.stock > 0 ? 'text-emerald-700' : 'text-rose-600'}>
                {product.stock > 0 ? `Tersedia (${product.stock} unit siap kirim)` : 'Stok Habis'}
              </strong>
            </p>
          </div>

          {/* Quantity & CTAs */}
          <div className="space-y-3">
            <div className="flex items-center gap-4">
              <span className="text-sm font-medium text-zinc-700">Jumlah:</span>
              <div className="inline-flex items-center border border-zinc-200 rounded-lg bg-white">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="p-2.5 text-zinc-600 hover:text-zinc-950 cursor-pointer"
                  aria-label="Kurangi jumlah"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-4 text-sm font-bold text-zinc-950 tabular-nums">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.min(Math.max(1, product.stock), q + 1))}
                  className="p-2.5 text-zinc-600 hover:text-zinc-950 cursor-pointer"
                  aria-label="Tambah jumlah"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                disabled={product.stock === 0}
                onClick={() => addToCart(product, qty)}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-zinc-950 hover:bg-zinc-800 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-40"
              >
                <ShoppingBag className="w-4 h-4" />
                Tambah ke Keranjang
              </button>

              <button
                type="button"
                disabled={product.stock === 0}
                onClick={handleBuyNow}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-40"
              >
                Beli Sekarang
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label="Simpan ke wishlist"
                className={`px-4 py-3.5 rounded-lg border transition-colors inline-flex items-center justify-center cursor-pointer ${
                  isWishlisted
                    ? 'bg-zinc-950 text-white border-zinc-950'
                    : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
                }`}
              >
                <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
              </button>
            </div>
          </div>

          {/* Description & Specs */}
          <div className="pt-6 border-t border-zinc-200 space-y-5">
            <div>
              <h2 className="font-display text-base font-bold text-zinc-950 mb-2">
                Deskripsi Produk
              </h2>
              <p className="text-sm text-zinc-600 leading-relaxed">{product.description}</p>
            </div>

            {product.specs.length > 0 && (
              <div>
                <h2 className="font-display text-base font-bold text-zinc-950 mb-2">
                  Spesifikasi Utama
                </h2>
                <ul className="space-y-2">
                  {product.specs.map((spec) => (
                    <li key={spec} className="flex items-start gap-2 text-sm text-zinc-700">
                      <Check className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                      <span>{spec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="p-3.5 border border-zinc-200 rounded-lg flex items-center gap-3">
                <Truck className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="text-xs text-zinc-600">
                  Dikirim aman dari gudang Jakarta Selatan
                </span>
              </div>
              <div className="p-3.5 border border-zinc-200 rounded-lg flex items-center gap-3">
                <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="text-xs text-zinc-600">
                  Garansi produk asli & retur 14 hari
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <section className="mt-16 pt-12 border-t border-zinc-200 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5">
          <h2 className="font-display text-xl font-bold text-zinc-950 mb-2">
            Tulis Ulasan Produk
          </h2>
          <p className="text-sm text-zinc-600 mb-5">
            Bagikan pengalaman Anda menggunakan {product.name}.
          </p>

          <form onSubmit={handleReviewSubmit} className="border border-zinc-200 rounded-xl p-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-2">
                Rating Anda
              </label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRevRating(star)}
                    className="p-1 cursor-pointer"
                    aria-label={`Beri ${star} bintang`}
                  >
                    <Star
                      className={`w-5 h-5 ${
                        star <= revRating
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-zinc-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                Ulasan
              </label>
              <textarea
                rows={3}
                required
                minLength={3}
                value={revComment}
                onChange={(e) => setRevComment(e.target.value)}
                placeholder="Ceritakan kualitas, kemasan, dan pengalaman penggunaan..."
                className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg focus:border-blue-600 outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submittingRev}
              className="px-5 py-2.5 bg-zinc-950 hover:bg-blue-600 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-50"
            >
              {submittingRev ? 'Mengirim...' : 'Kirim Ulasan'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-xl font-bold text-zinc-950">
            Ulasan Pembeli ({productReviews.length})
          </h2>

          {productReviews.length === 0 ? (
            <div className="border border-zinc-200 rounded-xl p-8 text-center bg-zinc-50">
              <p className="text-sm text-zinc-600">
                Belum ada ulasan tertulis untuk produk ini. Jadilah yang pertama mengulas!
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {productReviews.map((rev) => (
                <div key={rev.id} className="border border-zinc-200 rounded-xl p-5 bg-white">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-sm font-bold text-zinc-950">{rev.userName}</span>
                    <span className="text-xs text-zinc-500">{formatDateWIB(rev.createdAt)}</span>
                  </div>
                  <div className="flex items-center gap-0.5 mb-2">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star
                        key={idx}
                        className={`w-3.5 h-3.5 ${
                          idx < rev.rating ? 'fill-amber-400 text-amber-400' : 'text-zinc-200'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-sm text-zinc-700 leading-relaxed">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-16 pt-12 border-t border-zinc-200">
          <h2 className="font-display text-2xl font-bold text-zinc-950 mb-6">
            Produk Terkait Lainnya
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
