import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Info, Lock, MapPin, ShieldCheck } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatIDR } from '../../lib/format';
import type { PaymentMethod } from '../../types/ecommerce';

export const CheckoutPage: React.FC = () => {
  const {
    cart,
    currentUser,
    addresses,
    settings,
    vouchers,
    appliedVoucherCode,
    applyVoucher,
    placeOrder,
    navigateCustomer,
    pushToast,
  } = useStore();

  const userAddresses = currentUser
    ? addresses.filter((a) => a.userId === currentUser.uid)
    : [];
  const defaultAddr = userAddresses.find((a) => a.isDefault) || userAddresses[0];

  const [recipientName, setRecipientName] = useState(
    defaultAddr?.recipientName || currentUser?.name || '',
  );
  const [phone, setPhone] = useState(defaultAddr?.phone || currentUser?.phone || '');
  const [street, setStreet] = useState(defaultAddr?.street || '');
  const [city, setCity] = useState(defaultAddr?.city || '');
  const [province, setProvince] = useState(defaultAddr?.province || '');
  const [postalCode, setPostalCode] = useState(defaultAddr?.postalCode || '');
  const [notes, setNotes] = useState('');

  const enabledShipping = settings.shippingMethods.filter((s) => s.isEnabled);
  const [shippingMethodId, setShippingMethodId] = useState(enabledShipping[0]?.id || 'ship_regular');

  const enabledPayments = settings.paymentMethods.filter((p) => p.isEnabled);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    enabledPayments[0]?.id || 'virtual_account',
  );
  const activePaymentConfig = enabledPayments.find((p) => p.id === paymentMethod) || enabledPayments[0];
  const [paymentProvider, setPaymentProvider] = useState(
    activePaymentConfig?.providers[0] || 'BCA Virtual Account',
  );

  const [voucherCodeInput, setVoucherCodeInput] = useState(appliedVoucherCode);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (activePaymentConfig && !activePaymentConfig.providers.includes(paymentProvider)) {
      setPaymentProvider(activePaymentConfig.providers[0] || activePaymentConfig.label);
    }
  }, [activePaymentConfig, paymentProvider]);

  if (cart.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-zinc-950">
          Tidak Ada Produk untuk Checkout
        </h1>
        <p className="text-sm text-zinc-600 mt-2 mb-6">
          Tambahkan produk ke keranjang terlebih dahulu sebelum melakukan checkout.
        </p>
        <button
          type="button"
          onClick={() => navigateCustomer('catalog')}
          className="px-5 py-2.5 bg-zinc-950 text-white text-sm font-semibold rounded-lg cursor-pointer"
        >
          Ke Katalog Produk
        </button>
      </div>
    );
  }

  const subtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  const selectedShip = enabledShipping.find((s) => s.id === shippingMethodId) || enabledShipping[0];
  const shippingCost = selectedShip ? selectedShip.cost : 18000;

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

  const totalAmount = Math.max(0, subtotal - discountAmount + shippingCost);

  const handleUseSavedAddress = (addrId: string) => {
    const found = userAddresses.find((a) => a.id === addrId);
    if (!found) return;
    setRecipientName(found.recipientName);
    setPhone(found.phone);
    setStreet(found.street);
    setCity(found.city);
    setProvince(found.province);
    setPostalCode(found.postalCode);
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      navigateCustomer('auth');
      return;
    }
    if (
      recipientName.trim().length < 2 ||
      phone.trim().length < 6 ||
      street.trim().length < 5 ||
      city.trim().length < 2 ||
      province.trim().length < 2 ||
      postalCode.trim().length < 4
    ) {
      pushToast({
        type: 'error',
        title: 'Data Pengiriman Belum Lengkap',
        description: 'Mohon lengkapi nama penerima, telepon, alamat lengkap, kota, provinsi, dan kode pos.',
      });
      return;
    }

    setSubmitting(true);
    const res = await placeOrder({
      recipientName: recipientName.trim(),
      phone: phone.trim(),
      street: street.trim(),
      city: city.trim(),
      province: province.trim(),
      postalCode: postalCode.trim(),
      shippingMethodId,
      paymentMethod,
      paymentProvider,
      notes: notes.trim(),
    });
    setSubmitting(false);

    if (!res.ok) {
      pushToast({
        type: 'error',
        title: 'Checkout Gagal',
        description: res.message || 'Terjadi kendala saat membuat pesanan.',
      });
      return;
    }

    navigateCustomer('tracking', { orderId: res.order?.id });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
      <button
        type="button"
        onClick={() => navigateCustomer('cart')}
        className="inline-flex items-center gap-2 text-sm font-medium text-zinc-600 hover:text-zinc-950 mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Kembali ke Keranjang
      </button>

      <div className="pb-6 border-b border-zinc-200 mb-8">
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-zinc-950">
          Checkout & Pembayaran
        </h1>
        <p className="text-sm text-zinc-600 mt-1">
          Lengkapi alamat pengiriman dan pilih metode pembayaran yang tersedia.
        </p>
      </div>

      <form onSubmit={handleSubmitOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Form */}
        <div className="lg:col-span-7 space-y-6">
          {/* Address Section */}
          <section className="border border-zinc-200 rounded-2xl p-6 bg-white space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-blue-600" />
                <h2 className="font-display text-lg font-bold text-zinc-950">
                  Alamat Pengiriman
                </h2>
              </div>
              {userAddresses.length > 0 && (
                <select
                  onChange={(e) => handleUseSavedAddress(e.target.value)}
                  defaultValue=""
                  className="text-xs border border-zinc-200 rounded-lg px-2.5 py-1.5 bg-zinc-50 cursor-pointer"
                >
                  <option value="" disabled>
                    Pilih Alamat Tersimpan
                  </option>
                  {userAddresses.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.label} — {a.city}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Nama Penerima
                </label>
                <input
                  type="text"
                  required
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="Nama lengkap penerima"
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg focus:border-blue-600 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Nomor Telepon / WhatsApp
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0812-xxxx-xxxx"
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg focus:border-blue-600 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                Alamat Lengkap (Jalan, Nomor Rumah, RT/RW, Kecamatan)
              </label>
              <textarea
                rows={2}
                required
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                placeholder="Jl. Kemang Raya No. 12, Mampang Prapatan"
                className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg focus:border-blue-600 outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Kota / Kabupaten</label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Jakarta Selatan"
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg focus:border-blue-600 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Provinsi</label>
                <input
                  type="text"
                  required
                  value={province}
                  onChange={(e) => setProvince(e.target.value)}
                  placeholder="DKI Jakarta"
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg focus:border-blue-600 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Kode Pos</label>
                <input
                  type="text"
                  required
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="12730"
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg focus:border-blue-600 outline-none tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 mb-1">
                Catatan untuk Kurir (Opsional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Titip ke pos satpam jika tidak ada orang"
                className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg focus:border-blue-600 outline-none"
              />
            </div>
          </section>

          {/* Shipping Method */}
          <section className="border border-zinc-200 rounded-2xl p-6 bg-white space-y-4">
            <h2 className="font-display text-lg font-bold text-zinc-950">
              Metode Pengiriman
            </h2>
            <div className="space-y-2.5">
              {enabledShipping.map((opt) => (
                <label
                  key={opt.id}
                  className={`flex items-center justify-between gap-4 p-4 border rounded-xl cursor-pointer transition-colors ${
                    shippingMethodId === opt.id
                      ? 'border-blue-600 bg-blue-50/40'
                      : 'border-zinc-200 hover:border-zinc-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="shippingMethod"
                      checked={shippingMethodId === opt.id}
                      onChange={() => setShippingMethodId(opt.id)}
                      className="text-blue-600 focus:ring-blue-600"
                    />
                    <div>
                      <p className="text-sm font-bold text-zinc-950">{opt.name}</p>
                      <p className="text-xs text-zinc-500">Estimasi tiba: {opt.eta}</p>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-zinc-950 tabular-nums">
                    {formatIDR(opt.cost)}
                  </span>
                </label>
              ))}
            </div>
          </section>

          {/* Payment Method */}
          <section className="border border-zinc-200 rounded-2xl p-6 bg-white space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-zinc-950">
                Metode Pembayaran
              </h2>
              <span className="text-xs text-zinc-500">Mode Simulasi Gateway</span>
            </div>

            <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-xl flex items-start gap-2.5 text-xs text-blue-800 leading-relaxed">
              <Info className="w-4 h-4 shrink-0 mt-0.5 text-blue-600" />
              <span>
                Payment gateway produksi belum terhubung. Pesanan akan menghasilkan instruksi
                pembayaran simulasi (Virtual Account / QRIS / Transfer / E-Wallet / COD) tanpa
                memproses dana sungguhan.
              </span>
            </div>

            <div className="space-y-2.5">
              {enabledPayments.map((pm) => (
                <div
                  key={pm.id}
                  className={`border rounded-xl p-4 transition-colors ${
                    paymentMethod === pm.id
                      ? 'border-blue-600 bg-blue-50/30'
                      : 'border-zinc-200'
                  }`}
                >
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === pm.id}
                      onChange={() => setPaymentMethod(pm.id)}
                      className="mt-1 text-blue-600 focus:ring-blue-600"
                    />
                    <div className="flex-1">
                      <p className="text-sm font-bold text-zinc-950">{pm.label}</p>
                      <p className="text-xs text-zinc-500 mt-0.5">{pm.description}</p>
                    </div>
                  </label>

                  {paymentMethod === pm.id && pm.providers.length > 0 && (
                    <div className="mt-3 pl-7 flex flex-wrap gap-2">
                      {pm.providers.map((prov) => (
                        <button
                          key={prov}
                          type="button"
                          onClick={() => setPaymentProvider(prov)}
                          className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                            paymentProvider === prov
                              ? 'bg-zinc-950 text-white border-zinc-950'
                              : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
                          }`}
                        >
                          {prov}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right Summary */}
        <aside className="lg:col-span-5 border border-zinc-200 rounded-2xl p-6 bg-zinc-50 space-y-5 lg:sticky lg:top-24">
          <h2 className="font-display text-lg font-bold text-zinc-950">
            Ringkasan Pesanan ({cart.length} item)
          </h2>

          <div className="divide-y divide-zinc-200 max-h-64 overflow-y-auto pr-1">
            {cart.map((item) => (
              <div key={item.productId} className="py-3 flex items-center justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium text-zinc-950 truncate">{item.name}</p>
                  <p className="text-xs text-zinc-500 tabular-nums">
                    {item.quantity}x · {formatIDR(item.price)}
                  </p>
                </div>
                <span className="font-semibold text-zinc-950 tabular-nums shrink-0">
                  {formatIDR(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-zinc-200 flex gap-2">
            <input
              type="text"
              value={voucherCodeInput}
              onChange={(e) => setVoucherCodeInput(e.target.value.toUpperCase())}
              placeholder="Kode Voucher (cth: BLANJUY20)"
              className="flex-1 px-3 py-2 text-xs font-mono bg-white border border-zinc-200 rounded-lg outline-none uppercase"
            />
            <button
              type="button"
              onClick={() => {
                const res = applyVoucher(voucherCodeInput);
                pushToast({
                  type: res.ok ? 'success' : 'error',
                  title: res.ok ? 'Voucher Diterapkan' : 'Voucher Gagal',
                  description: res.message,
                });
              }}
              className="px-3.5 py-2 bg-zinc-950 text-white text-xs font-semibold rounded-lg cursor-pointer"
            >
              Terapkan
            </button>
          </div>

          <div className="space-y-2.5 pt-4 border-t border-zinc-200 text-sm">
            <div className="flex justify-between text-zinc-600">
              <span>Subtotal Produk</span>
              <span className="font-semibold text-zinc-950 tabular-nums">{formatIDR(subtotal)}</span>
            </div>
            <div className="flex justify-between text-zinc-600">
              <span>Ongkos Kirim</span>
              <span className="font-semibold text-zinc-950 tabular-nums">{formatIDR(shippingCost)}</span>
            </div>
            <div className="flex justify-between text-zinc-600">
              <span>Diskon Voucher {appliedVoucherCode ? `(${appliedVoucherCode})` : ''}</span>
              <span className="font-semibold text-emerald-700 tabular-nums">
                -{formatIDR(discountAmount)}
              </span>
            </div>
            <div className="flex justify-between text-zinc-950 font-bold text-base pt-3 border-t border-zinc-200">
              <span>Total Tagihan</span>
              <span className="font-display text-xl tabular-nums">{formatIDR(totalAmount)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Lock className="w-4 h-4" />
            {submitting ? 'Membuat Pesanan...' : 'Buat Pesanan Sekarang'}
          </button>

          <div className="flex items-center justify-center gap-2 text-xs text-zinc-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Stok divalidasi otomatis sebelum pesanan dikonfirmasi</span>
          </div>
          {currentUser && (
            <div className="flex items-center justify-center gap-1.5 text-xs text-zinc-400">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Memesan sebagai {currentUser.email}</span>
            </div>
          )}
        </aside>
      </form>
    </div>
  );
};
