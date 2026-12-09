import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Clock,
  ShieldCheck,
  Truck,
  CreditCard,
  RotateCcw,
} from 'lucide-react';
import { HERO_BANNER_IMAGE } from '../../data/seedData';
import { useStore } from '../../context/StoreContext';
import { ProductCard } from './ProductCard';

export const HomePage: React.FC = () => {
  const {
    products,
    categories,
    vouchers,
    navigateCustomer,
    settings,
    pushToast,
  } = useStore();

  const [collectionTab, setCollectionTab] = useState<'bestseller' | 'new' | 'recommended'>('bestseller');
  const [countdownSec, setCountdownSec] = useState(4 * 3600 + 38 * 60 + 22);
  const [newsletterEmail, setNewsletterEmail] = useState('');

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdownSec((prev) => (prev > 0 ? prev - 1 : 6 * 3600));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const hours = String(Math.floor(countdownSec / 3600)).padStart(2, '0');
  const mins = String(Math.floor((countdownSec % 3600) / 60)).padStart(2, '0');
  const secs = String(countdownSec % 60).padStart(2, '0');

  const activeProducts = useMemo(
    () => products.filter((p) => p.status === 'active'),
    [products],
  );

  const flashSaleProducts = useMemo(
    () => activeProducts.filter((p) => p.isFlashSale).slice(0, 4),
    [activeProducts],
  );

  const tabbedProducts = useMemo(() => {
    if (collectionTab === 'bestseller') {
      return [...activeProducts].sort((a, b) => b.soldCount - a.soldCount).slice(0, 8);
    }
    if (collectionTab === 'new') {
      return [...activeProducts]
        .sort((a, b) => (b.isNewArrival ? 1 : 0) - (a.isNewArrival ? 1 : 0) || b.createdAt.localeCompare(a.createdAt))
        .slice(0, 8);
    }
    return [...activeProducts]
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 8);
  }, [activeProducts, collectionTab]);

  const activeCategories = useMemo(
    () => categories.filter((c) => c.isActive),
    [categories],
  );

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newsletterEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      pushToast({
        type: 'error',
        title: 'Email Tidak Valid',
        description: 'Masukkan alamat email yang benar untuk berlangganan buletin.',
      });
      return;
    }
    setNewsletterEmail('');
    pushToast({
      type: 'success',
      title: 'Berlangganan Berhasil',
      description: `Info rilis produk & kode promo akan dikirim ke ${trimmed}.`,
    });
  };

  const featuredVoucher = vouchers.find((v) => v.isActive);

  return (
    <div className="bg-white">
      {/* Slim Promo Strip */}
      {featuredVoucher && (
        <div className="bg-zinc-950 text-white text-xs py-2 px-4">
          <div className="max-w-7xl mx-auto flex items-center justify-center gap-3 text-center">
            <span className="font-medium">
              {featuredVoucher.title} · Gunakan kode{' '}
              <strong className="font-mono text-blue-400">{featuredVoucher.code}</strong> saat checkout
            </span>
            <button
              type="button"
              onClick={() => navigateCustomer('promo')}
              className="underline underline-offset-2 text-zinc-300 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              Lihat Promo
            </button>
          </div>
        </div>
      )}

      {/* Hero Split */}
      <section className="border-b border-zinc-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-center">
              <p className="text-xs font-semibold uppercase tracking-widest text-blue-600 mb-3">
                Kurasi Esensial Modern · 2026
              </p>
              <h1
                className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-zinc-950 leading-[1.1]"
                style={{ textWrap: 'balance' }}
              >
                Perangkat Presisi & Gaya Hidup Minimalis.
              </h1>
              <p className="mt-4 text-base text-zinc-600 leading-relaxed max-w-lg">
                Temukan koleksi elektronik audio, pakaian luar teknikal, perawatan kulit, dan
                perlengkapan rumah pilihan yang dirancang untuk kenyamanan aktivitas harian di Indonesia.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigateCustomer('catalog', { categorySlug: 'all' })}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Jelajahi Produk
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigateCustomer('promo')}
                  className="inline-flex items-center gap-2 px-5 py-3 bg-zinc-100 hover:bg-zinc-200 text-zinc-900 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Promo & Voucher
                </button>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="relative h-full min-h-[280px] sm:min-h-[380px] rounded-2xl overflow-hidden bg-zinc-100 border border-zinc-200">
                <img
                  src={HERO_BANNER_IMAGE}
                  alt="Koleksi Unggulan BLANJUY — Audio, Smartwatch Titanium, dan Diffuser Keramik"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 p-6 bg-gradient-to-t from-black/80 via-black/35 to-transparent text-white flex items-end justify-between gap-4">
                  <div>
                    <p className="text-xs text-zinc-300">Koleksi Unggulan</p>
                    <p className="font-display text-lg font-bold">
                      Svara ANC · Pulse Titan · Scentum Ceramic
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateCustomer('product', { productId: 'prod_el_01' })}
                    className="px-4 py-2 bg-white text-zinc-950 hover:bg-blue-600 hover:text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Lihat Produk
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 4-column Value Strip below Hero */}
          <div className="mt-10 pt-8 border-t border-zinc-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="flex items-start gap-3">
              <Truck className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-zinc-950">Pengiriman Same-Day</p>
                <p className="text-xs text-zinc-500 mt-0.5">Tersedia untuk area Jabodetabek</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-zinc-950">Garansi Resmi 100%</p>
                <p className="text-xs text-zinc-500 mt-0.5">Produk terkurasi dan terverifikasi</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <CreditCard className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-zinc-950">Pembayaran Lengkap</p>
                <p className="text-xs text-zinc-500 mt-0.5">VA, QRIS, E-Wallet, Transfer, COD</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <RotateCcw className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-zinc-950">Retur Mudah 14 Hari</p>
                <p className="text-xs text-zinc-500 mt-0.5">Jaminan pengembalian tanpa ribet</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Categories */}
      <section className="py-14 border-b border-zinc-200 bg-zinc-50/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950">
                Kategori Pilihan
              </h2>
              <p className="text-sm text-zinc-600 mt-1">
                Telusuri 6 kategori utama sesuai kebutuhan Anda.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigateCustomer('catalog', { categorySlug: 'all' })}
              className="text-sm font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Semua Kategori
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {activeCategories.map((cat) => {
              const count = activeProducts.filter((p) => p.categoryId === cat.id).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => navigateCustomer('catalog', { categorySlug: cat.slug })}
                  className="group bg-white border border-zinc-200 rounded-xl overflow-hidden text-left hover:border-blue-600 transition-colors cursor-pointer"
                >
                  <div className="aspect-[4/3] bg-zinc-100 overflow-hidden">
                    <img
                      src={cat.imageUrl}
                      alt={cat.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-3.5">
                    <p className="font-display text-sm font-bold text-zinc-950 group-hover:text-blue-600 transition-colors truncate">
                      {cat.name}
                    </p>
                    <p className="text-xs text-zinc-500 mt-0.5 tabular-nums">
                      {count} Produk
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Flash Sale Section */}
      {flashSaleProducts.length > 0 && (
        <section className="py-14 border-b border-zinc-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
              <div className="flex flex-wrap items-center gap-4">
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950">
                  Flash Sale Hari Ini
                </h2>
                <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-zinc-950 text-white rounded-lg text-xs font-mono tabular-nums">
                  <Clock className="w-3.5 h-3.5 text-blue-400" />
                  <span>Berakhir dalam {hours}:{mins}:{secs}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigateCustomer('promo')}
                className="text-sm font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Lihat Semua Promo
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {flashSaleProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Best Selling / New Arrivals / Recommended Segmented Collection */}
      <section className="py-14 border-b border-zinc-200 bg-zinc-50/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950">
                Koleksi Terpilih
              </h2>
              <p className="text-sm text-zinc-600 mt-1">
                Produk paling diminati, rilis terbaru, dan rekomendasi kurator kami.
              </p>
            </div>

            <div className="inline-flex items-center p-1 bg-zinc-100 rounded-lg self-start">
              {(
                [
                  { id: 'bestseller', label: 'Terlaris' },
                  { id: 'new', label: 'Terbaru' },
                  { id: 'recommended', label: 'Rekomendasi' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCollectionTab(tab.id)}
                  className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    collectionTab === tab.id
                      ? 'bg-white text-zinc-950 shadow-sm'
                      : 'text-zinc-600 hover:text-zinc-950'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {tabbedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          <div className="mt-10 text-center">
            <button
              type="button"
              onClick={() => navigateCustomer('catalog', { categorySlug: 'all' })}
              className="inline-flex items-center gap-2 px-6 py-3 bg-zinc-950 hover:bg-blue-600 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
            >
              Lihat Seluruh {activeProducts.length} Produk
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Customer Testimonials */}
      <section className="py-14 border-b border-zinc-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-zinc-950">
              Dipercaya Pelanggan di Seluruh Indonesia
            </h2>
            <p className="text-sm text-zinc-600 mt-1">
              Ulasan nyata dari pembeli terverifikasi di platform BLANJUY.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                quote:
                  'Pengiriman same-day Jakarta benar-benar tiba di sore hari. Headphone Svara ANC terasa kokoh dan kedap suara saat dipakai rapat jarak jauh.',
                author: 'Nadia Kusuma',
                role: 'Product Designer · Jakarta Selatan',
              },
              {
                quote:
                  'Ketel Kala membuat ritual seduh V60 pagi jauh lebih konsisten. Kemasan pengiriman aman dengan pelindung ganda dan faktur lengkap.',
                author: 'Raka Wijaya',
                role: 'Arsitek · Surabaya',
              },
              {
                quote:
                  'Proses checkout dengan Virtual Account dan pelacakan resi real-time sangat praktis. Barang sesuai deskripsi dan bergaransi resmi.',
                author: 'Bima Pratama',
                role: 'Konsultan Teknologi · Bandung',
              },
            ].map((t) => (
              <blockquote
                key={t.author}
                className="bg-zinc-50 border border-zinc-200 rounded-xl p-6 flex flex-col justify-between"
              >
                <p className="text-sm text-zinc-700 leading-relaxed">“{t.quote}”</p>
                <footer className="mt-5 pt-4 border-t border-zinc-200">
                  <p className="text-sm font-bold text-zinc-950">{t.author}</p>
                  <p className="text-xs text-zinc-500 mt-0.5">{t.role}</p>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* Newsletter */}
      <section className="py-14 bg-zinc-950 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold">
              Dapatkan Akses Awal Rilis & Voucher Eksklusif
            </h2>
            <p className="text-sm text-zinc-400 mt-2 leading-relaxed">
              Berlangganan buletin mingguan BLANJUY untuk mengetahui produk terbaru dan promo
              khusus anggota.
            </p>
          </div>

          <form onSubmit={handleNewsletter} className="w-full lg:w-auto flex flex-col sm:flex-row gap-3">
            <input
              type="email"
              value={newsletterEmail}
              onChange={(e) => setNewsletterEmail(e.target.value)}
              placeholder="nama@emailanda.id"
              aria-label="Alamat email buletin"
              className="px-4 py-3 bg-zinc-900 border border-zinc-800 rounded-lg text-sm text-white placeholder:text-zinc-500 focus:border-blue-500 outline-none min-w-[260px]"
            />
            <button
              type="submit"
              className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Langganan
            </button>
          </form>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-zinc-200 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <p className="font-display text-lg font-extrabold text-zinc-950">
              {settings.storeName || 'BLANJUY'}
            </p>
            <p className="text-xs text-zinc-600 mt-2 leading-relaxed">
              {settings.tagline}
            </p>
            <p className="text-xs text-zinc-500 mt-3">{settings.address}</p>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-zinc-950 mb-3">
              Belanja
            </p>
            <ul className="space-y-2 text-sm text-zinc-600">
              <li>
                <button
                  type="button"
                  onClick={() => navigateCustomer('catalog', { categorySlug: 'all' })}
                  className="hover:text-blue-600 cursor-pointer"
                >
                  Semua Produk
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateCustomer('promo')}
                  className="hover:text-blue-600 cursor-pointer"
                >
                  Flash Sale & Voucher
                </button>
              </li>
              {activeCategories.slice(0, 3).map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => navigateCustomer('catalog', { categorySlug: c.slug })}
                    className="hover:text-blue-600 cursor-pointer"
                  >
                    {c.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-zinc-950 mb-3">
              Layanan Pelanggan
            </p>
            <ul className="space-y-2 text-sm text-zinc-600">
              <li>
                <button
                  type="button"
                  onClick={() => navigateCustomer('tracking')}
                  className="hover:text-blue-600 cursor-pointer"
                >
                  Lacak Pesanan
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateCustomer('cart')}
                  className="hover:text-blue-600 cursor-pointer"
                >
                  Keranjang Belanja
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateCustomer('profile')}
                  className="hover:text-blue-600 cursor-pointer"
                >
                  Akun & Wishlist
                </button>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-zinc-950 mb-3">
              Hubungi Kami
            </p>
            <p className="text-sm text-zinc-600">{settings.email}</p>
            <p className="text-sm text-zinc-600 mt-1 tabular-nums">{settings.phone}</p>
            <p className="text-xs text-zinc-500 mt-3">
              Jam Operasional: Senin - Minggu, 09.00 - 21.00 WIB
            </p>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 pt-6 border-t border-zinc-100 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <p>© 2026 {settings.storeName || 'BLANJUY'}. Seluruh hak cipta dilindungi.</p>
          <p>Mata Uang: IDR · Zona Waktu: Asia/Jakarta (WIB)</p>
        </div>
      </footer>
    </div>
  );
};
