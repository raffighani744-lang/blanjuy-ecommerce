import React from 'react';
import { Heart, ShoppingBag, Star } from 'lucide-react';
import type { Product } from '../../types/ecommerce';
import { formatIDR, getDiscountPercent, getEffectivePrice } from '../../lib/format';
import { ProductMedia } from '../ProductMedia';
import { useStore } from '../../context/StoreContext';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { navigateCustomer, addToCart, toggleWishlist, wishlistIds } = useStore();
  const isWishlisted = wishlistIds.includes(product.id);
  const effPrice = getEffectivePrice(product.price, product.discountPrice);
  const discountPct = getDiscountPercent(product.price, product.discountPrice);

  return (
    <article className="group bg-white border border-zinc-200 rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative aspect-[4/3] bg-zinc-100 overflow-hidden">
        <button
          type="button"
          onClick={() => navigateCustomer('product', { productId: product.id })}
          className="w-full h-full block text-left cursor-pointer"
          aria-label={`Lihat detail ${product.name}`}
        >
          <ProductMedia
            imageUrl={product.images[0]}
            visualKey={product.visualKey}
            name={product.name}
            className="transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </button>

        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={isWishlisted ? 'Hapus dari wishlist' : 'Simpan ke wishlist'}
          className={`absolute top-3 right-3 w-9 h-9 rounded-lg flex items-center justify-center transition-colors shadow-sm cursor-pointer ${
            isWishlisted
              ? 'bg-zinc-950 text-white'
              : 'bg-white/90 text-zinc-700 hover:text-zinc-950 hover:bg-white'
          }`}
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>
      </div>

      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 text-xs text-zinc-500 mb-1.5">
          <span className="truncate font-medium uppercase tracking-wide">
            {product.categoryName}
          </span>
          {discountPct > 0 && (
            <span className="text-blue-600 font-semibold tabular-nums shrink-0">
              Hemat {discountPct}%
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => navigateCustomer('product', { productId: product.id })}
          className="text-left cursor-pointer"
        >
          <h3 className="font-display text-sm sm:text-base font-semibold text-zinc-950 line-clamp-2 leading-snug group-hover:text-blue-600 transition-colors">
            {product.name}
          </h3>
        </button>

        <div className="mt-2 flex items-center gap-2 text-xs text-zinc-500 tabular-nums">
          <span className="inline-flex items-center gap-1 text-zinc-800 font-medium">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
            {product.rating.toFixed(1)}
          </span>
          <span aria-hidden="true">·</span>
          <span>Terjual {product.soldCount}</span>
          <span aria-hidden="true">·</span>
          <span className={product.stock <= 5 ? 'text-amber-700 font-medium' : ''}>
            {product.stock === 0 ? 'Habis' : product.stock <= 5 ? `Sisa ${product.stock}` : `Stok ${product.stock}`}
          </span>
        </div>

        <div className="mt-auto pt-4 flex items-end justify-between gap-3 border-t border-zinc-100">
          <div className="min-w-0">
            <div className="font-display text-base sm:text-lg font-bold text-zinc-950 tabular-nums">
              {formatIDR(effPrice)}
            </div>
            {discountPct > 0 && (
              <div className="text-xs text-zinc-400 line-through tabular-nums">
                {formatIDR(product.price)}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={product.stock === 0}
            onClick={() => addToCart(product, 1)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed bg-zinc-950 text-white hover:bg-blue-600"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            Tambah
          </button>
        </div>
      </div>
    </article>
  );
};
