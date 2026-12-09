import React, { useState } from 'react';
import {
  Heart,
  KeyRound,
  LogOut,
  MapPin,
  Package,
  Plus,
  Trash2,
  User,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatDateTimeWIB, formatIDR, ORDER_STATUS_META } from '../../lib/format';
import { ProductCard } from './ProductCard';

export const ProfilePage: React.FC = () => {
  const {
    currentUser,
    orders,
    addresses,
    products,
    wishlistIds,
    navigateCustomer,
    updateUserProfile,
    changeUserPassword,
    saveAddress,
    deleteAddress,
    logout,
    pushToast,
  } = useStore();

  const [tab, setTab] = useState<'info' | 'addresses' | 'orders' | 'wishlist' | 'security'>('info');
  const [name, setName] = useState(currentUser?.name || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Address form
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrLabel, setAddrLabel] = useState('Rumah');
  const [addrRecipient, setAddrRecipient] = useState(currentUser?.name || '');
  const [addrPhone, setAddrPhone] = useState(currentUser?.phone || '');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrProvince, setAddrProvince] = useState('');
  const [addrPostal, setAddrPostal] = useState('');
  const [addrDefault, setAddrDefault] = useState(true);

  if (!currentUser) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-extrabold text-zinc-950">
          Profil & Akun Saya
        </h1>
        <p className="text-sm text-zinc-600 mt-2 mb-6">
          Masuk untuk mengakses profil, alamat pengiriman, riwayat transaksi, dan wishlist Anda.
        </p>
        <button
          type="button"
          onClick={() => navigateCustomer('auth')}
          className="px-6 py-3 bg-zinc-950 hover:bg-blue-600 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
        >
          Masuk / Daftar
        </button>
      </div>
    );
  }

  const userOrders = orders.filter((o) => o.userId === currentUser.uid);
  const userAddresses = addresses.filter((a) => a.userId === currentUser.uid);
  const wishlistProducts = products.filter((p) => wishlistIds.includes(p.id));

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) return;
    await updateUserProfile({ name, phone });
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveAddress({
      label: addrLabel,
      recipientName: addrRecipient,
      phone: addrPhone,
      street: addrStreet,
      city: addrCity,
      province: addrProvince,
      postalCode: addrPostal,
      isDefault: addrDefault,
    });
    setShowAddrForm(false);
    setAddrStreet('');
    setAddrCity('');
    setAddrProvince('');
    setAddrPostal('');
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      pushToast({
        type: 'error',
        title: 'Kata Sandi Terlalu Pendek',
        description: 'Minimal 6 karakter.',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      pushToast({
        type: 'error',
        title: 'Konfirmasi Tidak Cocok',
        description: 'Pastikan kata sandi baru dan konfirmasinya sama.',
      });
      return;
    }
    const res = await changeUserPassword(newPassword);
    if (!res.ok) {
      pushToast({ type: 'error', title: 'Gagal Mengubah Sandi', description: res.message });
    } else {
      setNewPassword('');
      setConfirmPassword('');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-200 mb-8">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-zinc-950">
            Halo, {currentUser.name}
          </h1>
          <p className="text-sm text-zinc-600 mt-0.5">
            {currentUser.email} · Peran: {currentUser.role === 'admin' ? 'Administrator' : 'Pelanggan'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void logout()}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors self-start sm:self-auto cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Keluar
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar Tabs */}
        <aside className="lg:col-span-3 border border-zinc-200 rounded-xl p-2 bg-white space-y-1">
          {(
            [
              { id: 'info', label: 'Informasi Akun', icon: User },
              { id: 'addresses', label: `Alamat (${userAddresses.length})`, icon: MapPin },
              { id: 'orders', label: `Riwayat Pesanan (${userOrders.length})`, icon: Package },
              { id: 'wishlist', label: `Wishlist (${wishlistProducts.length})`, icon: Heart },
              { id: 'security', label: 'Ubah Kata Sandi', icon: KeyRound },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                  tab === item.id
                    ? 'bg-zinc-950 text-white'
                    : 'text-zinc-700 hover:bg-zinc-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Tab Content */}
        <div className="lg:col-span-9">
          {tab === 'info' && (
            <form
              onSubmit={handleSaveProfile}
              className="border border-zinc-200 rounded-2xl p-6 sm:p-8 bg-white space-y-5 max-w-2xl"
            >
              <h2 className="font-display text-lg font-bold text-zinc-950">
                Edit Profil Pelanggan
              </h2>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg focus:border-blue-600 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Email (Terdaftar)
                </label>
                <input
                  type="email"
                  disabled
                  value={currentUser.email}
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg bg-zinc-50 text-zinc-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Nomor Telepon
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0812-xxxx-xxxx"
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg focus:border-blue-600 outline-none"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
              >
                Simpan Perubahan
              </button>
            </form>
          )}

          {tab === 'addresses' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-zinc-950">
                  Buku Alamat Pengiriman
                </h2>
                <button
                  type="button"
                  onClick={() => setShowAddrForm((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-zinc-950 hover:bg-blue-600 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Tambah Alamat
                </button>
              </div>

              {showAddrForm && (
                <form
                  onSubmit={handleSaveAddress}
                  className="border border-zinc-200 rounded-2xl p-6 bg-zinc-50 space-y-4"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <input
                      type="text"
                      required
                      value={addrLabel}
                      onChange={(e) => setAddrLabel(e.target.value)}
                      placeholder="Label (Rumah / Kantor)"
                      className="px-3.5 py-2 text-sm bg-white border border-zinc-200 rounded-lg"
                    />
                    <input
                      type="text"
                      required
                      value={addrRecipient}
                      onChange={(e) => setAddrRecipient(e.target.value)}
                      placeholder="Nama Penerima"
                      className="px-3.5 py-2 text-sm bg-white border border-zinc-200 rounded-lg"
                    />
                    <input
                      type="tel"
                      required
                      value={addrPhone}
                      onChange={(e) => setAddrPhone(e.target.value)}
                      placeholder="No. Telepon"
                      className="px-3.5 py-2 text-sm bg-white border border-zinc-200 rounded-lg"
                    />
                  </div>
                  <textarea
                    rows={2}
                    required
                    value={addrStreet}
                    onChange={(e) => setAddrStreet(e.target.value)}
                    placeholder="Alamat jalan lengkap..."
                    className="w-full px-3.5 py-2 text-sm bg-white border border-zinc-200 rounded-lg"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <input
                      type="text"
                      required
                      value={addrCity}
                      onChange={(e) => setAddrCity(e.target.value)}
                      placeholder="Kota"
                      className="px-3.5 py-2 text-sm bg-white border border-zinc-200 rounded-lg"
                    />
                    <input
                      type="text"
                      required
                      value={addrProvince}
                      onChange={(e) => setAddrProvince(e.target.value)}
                      placeholder="Provinsi"
                      className="px-3.5 py-2 text-sm bg-white border border-zinc-200 rounded-lg"
                    />
                    <input
                      type="text"
                      required
                      value={addrPostal}
                      onChange={(e) => setAddrPostal(e.target.value)}
                      placeholder="Kode Pos"
                      className="px-3.5 py-2 text-sm bg-white border border-zinc-200 rounded-lg"
                    />
                  </div>
                  <label className="flex items-center gap-2 text-xs text-zinc-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={addrDefault}
                      onChange={(e) => setAddrDefault(e.target.checked)}
                    />
                    Jadikan alamat utama
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      Simpan Alamat
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAddrForm(false)}
                      className="px-4 py-2 bg-zinc-200 text-zinc-800 text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                </form>
              )}

              {userAddresses.length === 0 ? (
                <div className="border border-zinc-200 rounded-xl p-8 text-center text-sm text-zinc-500 bg-zinc-50">
                  Belum ada alamat tersimpan.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {userAddresses.map((addr) => (
                    <div
                      key={addr.id}
                      className="border border-zinc-200 rounded-xl p-5 bg-white flex items-start justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-zinc-950">{addr.label}</span>
                          {addr.isDefault && (
                            <span className="text-xs font-semibold text-blue-600">· Utama</span>
                          )}
                        </div>
                        <p className="text-sm font-medium text-zinc-800 mt-1">{addr.recipientName}</p>
                        <p className="text-xs text-zinc-500">{addr.phone}</p>
                        <p className="text-xs text-zinc-600 mt-1.5 leading-relaxed">
                          {addr.street}, {addr.city}, {addr.province} {addr.postalCode}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void deleteAddress(addr.id)}
                        aria-label="Hapus alamat"
                        className="p-2 text-zinc-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'orders' && (
            <div className="space-y-4">
              <h2 className="font-display text-lg font-bold text-zinc-950">
                Riwayat Transaksi Anda
              </h2>
              {userOrders.length === 0 ? (
                <div className="border border-zinc-200 rounded-xl p-8 text-center text-sm text-zinc-500 bg-zinc-50">
                  Anda belum memiliki transaksi.
                </div>
              ) : (
                userOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="border border-zinc-200 rounded-xl p-5 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-zinc-950">
                          {ord.orderNumber}
                        </span>
                        <span className="text-xs text-zinc-500">
                          · {formatDateTimeWIB(ord.createdAt)}
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-zinc-950 mt-1 tabular-nums">
                        {formatIDR(ord.totalAmount)} · {ord.items?.length || 1} jenis produk
                      </p>
                      <p className="text-xs font-medium text-blue-600 mt-1">
                        Status: {ORDER_STATUS_META[ord.status].label}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigateCustomer('tracking', { orderId: ord.id })}
                      className="px-4 py-2 bg-zinc-950 hover:bg-blue-600 text-white text-xs font-semibold rounded-lg transition-colors self-start sm:self-auto cursor-pointer"
                    >
                      Detail & Lacak
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'wishlist' && (
            <div className="space-y-5">
              <h2 className="font-display text-lg font-bold text-zinc-950">
                Produk Tersimpan ({wishlistProducts.length})
              </h2>
              {wishlistProducts.length === 0 ? (
                <div className="border border-zinc-200 rounded-xl p-8 text-center text-sm text-zinc-500 bg-zinc-50">
                  Wishlist Anda masih kosong.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {wishlistProducts.map((p) => (
                    <ProductCard key={p.id} product={p} />
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'security' && (
            <form
              onSubmit={handleChangePassword}
              className="border border-zinc-200 rounded-2xl p-6 sm:p-8 bg-white space-y-5 max-w-xl"
            >
              <h2 className="font-display text-lg font-bold text-zinc-950">
                Ubah Kata Sandi
              </h2>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Kata Sandi Baru
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg focus:border-blue-600 outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">
                  Konfirmasi Kata Sandi Baru
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi kata sandi baru"
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg focus:border-blue-600 outline-none"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 bg-zinc-950 hover:bg-blue-600 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
              >
                Perbarui Kata Sandi
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
