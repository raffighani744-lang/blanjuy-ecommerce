import React, { useMemo, useState } from 'react';
import { Download, Save } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useStore } from '../../context/StoreContext';
import { exportToCsv, formatDateTimeWIB, formatIDR, ORDER_STATUS_META } from '../../lib/format';
import type { PaymentOptionConfig, ShippingOption } from '../../types/ecommerce';

/* ================= REPORTS & ANALYTICS ================= */
export const AdminReports: React.FC = () => {
  const { orders, products, customers } = useStore();
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const dateStr = o.createdAt.slice(0, 10);
      if (fromDate && dateStr < fromDate) return false;
      if (toDate && dateStr > toDate) return false;
      return true;
    });
  }, [fromDate, orders, toDate]);

  const grossRevenue = filteredOrders
    .filter((o) => o.status !== 'cancelled')
    .reduce((s, o) => s + o.totalAmount, 0);

  const categoryRevenue = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of products) {
      const estRev = (p.discountPrice || p.price) * p.soldCount;
      map.set(p.categoryName, (map.get(p.categoryName) || 0) + estRev);
    }
    return Array.from(map.entries()).map(([name, revenue]) => ({ name, revenue }));
  }, [products]);

  const handleExportTransactions = () => {
    const rows = filteredOrders.map((o) => ({
      OrderNumber: o.orderNumber,
      Tanggal: formatDateTimeWIB(o.createdAt),
      Pelanggan: o.customerName,
      Email: o.customerEmail,
      MetodePembayaran: o.paymentMethod,
      StatusPembayaran: o.paymentStatus,
      StatusPesanan: ORDER_STATUS_META[o.status].label,
      Subtotal: o.subtotal,
      Diskon: o.discountAmount,
      Ongkir: o.shippingCost,
      Total: o.totalAmount,
    }));
    exportToCsv('blanjuy-laporan-transaksi.csv', rows);
  };

  const handleExportProducts = () => {
    const rows = [...products]
      .sort((a, b) => b.soldCount - a.soldCount)
      .map((p) => ({
        SKU: p.sku,
        NamaProduk: p.name,
        Kategori: p.categoryName,
        HargaEfektif: p.discountPrice || p.price,
        StokTersisa: p.stock,
        UnitTerjual: p.soldCount,
        EstimasiOmzet: (p.discountPrice || p.price) * p.soldCount,
      }));
    exportToCsv('blanjuy-laporan-produk-terlaris.csv', rows);
  };

  const handleExportCustomers = () => {
    const rows = customers.map((c) => ({
      UID: c.uid,
      Nama: c.name,
      Email: c.email,
      Telepon: c.phone,
      Status: c.status,
      TotalPesanan: c.totalOrders,
      TotalBelanja: c.totalSpent,
    }));
    exportToCsv('blanjuy-laporan-pelanggan.csv', rows);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-zinc-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-zinc-500 mb-1">Dari Tanggal</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="px-3 py-1.5 text-xs border border-zinc-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-zinc-500 mb-1">Sampai Tanggal</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="px-3 py-1.5 text-xs border border-zinc-200 rounded-lg"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportTransactions}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-zinc-950 hover:bg-blue-600 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export Transaksi CSV
          </button>
          <button
            type="button"
            onClick={handleExportProducts}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-900 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export Produk CSV
          </button>
          <button
            type="button"
            onClick={handleExportCustomers}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-900 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export Pelanggan CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-zinc-200 rounded-xl p-5">
          <p className="text-xs text-zinc-500 font-medium">Pendapatan Periode Terpilih</p>
          <p className="font-display text-2xl font-extrabold text-zinc-950 mt-1.5 tabular-nums">
            {formatIDR(grossRevenue)}
          </p>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-5">
          <p className="text-xs text-zinc-500 font-medium">Jumlah Transaksi</p>
          <p className="font-display text-2xl font-extrabold text-zinc-950 mt-1.5 tabular-nums">
            {filteredOrders.length}
          </p>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-5">
          <p className="text-xs text-zinc-500 font-medium">Rata-rata Nilai Pesanan</p>
          <p className="font-display text-2xl font-extrabold text-zinc-950 mt-1.5 tabular-nums">
            {formatIDR(filteredOrders.length > 0 ? grossRevenue / filteredOrders.length : 0)}
          </p>
        </div>
      </div>

      <div className="bg-white border border-zinc-200 rounded-xl p-5">
        <h3 className="font-display text-base font-bold text-zinc-950 mb-4">
          Performa Pendapatan per Kategori Produk
        </h3>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={categoryRevenue}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#71717A' }} />
              <YAxis
                tick={{ fontSize: 11, fill: '#71717A' }}
                tickFormatter={(v: number) => `${Math.round(v / 1000000)}jt`}
              />
              <Tooltip
                formatter={(v) => [
                  formatIDR(Number(v ?? 0)),
                  'Estimasi Pendapatan',
                ]}
              />
              <Bar dataKey="revenue" fill="#2563EB" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

/* ================= STORE SETTINGS ================= */
export const AdminSettings: React.FC = () => {
  const { settings, saveStoreSettings } = useStore();
  const [storeName, setStoreName] = useState(settings.storeName);
  const [tagline, setTagline] = useState(settings.tagline);
  const [email, setEmail] = useState(settings.email);
  const [phone, setPhone] = useState(settings.phone);
  const [address, setAddress] = useState(settings.address);
  const [logoUrl, setLogoUrl] = useState(settings.logoUrl);
  const [shippingMethods, setShippingMethods] = useState<ShippingOption[]>(
    settings.shippingMethods,
  );
  const [paymentMethods, setPaymentMethods] = useState<PaymentOptionConfig[]>(
    settings.paymentMethods,
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveStoreSettings({
      storeName: storeName.trim(),
      tagline: tagline.trim(),
      email: email.trim(),
      phone: phone.trim(),
      address: address.trim(),
      logoUrl: logoUrl.trim(),
      shippingMethods,
      paymentMethods,
    });
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
      <div className="bg-white border border-zinc-200 rounded-xl p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-zinc-950">
          Identitas & Kontak Toko
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">Nama Toko</label>
            <input
              type="text"
              required
              value={storeName}
              onChange={(e) => setStoreName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">Email Resmi</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-700 mb-1">Tagline</label>
          <input
            type="text"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">Telepon</label>
            <input
              type="text"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-700 mb-1">URL Logo (Opsional)</label>
            <input
              type="text"
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-700 mb-1">Alamat Toko / Gudang</label>
          <textarea
            rows={2}
            required
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
          />
        </div>
      </div>

      {/* Shipping Methods */}
      <div className="bg-white border border-zinc-200 rounded-xl p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-zinc-950">
          Pengaturan Pengiriman
        </h2>
        <div className="space-y-3">
          {shippingMethods.map((ship, idx) => (
            <div
              key={ship.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 border border-zinc-200 rounded-lg"
            >
              <label className="flex items-center gap-2.5 text-sm font-semibold text-zinc-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={ship.isEnabled}
                  onChange={(e) =>
                    setShippingMethods((prev) =>
                      prev.map((s, i) => (i === idx ? { ...s, isEnabled: e.target.checked } : s)),
                    )
                  }
                />
                <span>
                  {ship.name} ({ship.eta})
                </span>
              </label>
              <div className="flex items-center gap-2">
                <span className="text-xs text-zinc-500">Tarif (IDR):</span>
                <input
                  type="number"
                  min={0}
                  value={ship.cost}
                  onChange={(e) =>
                    setShippingMethods((prev) =>
                      prev.map((s, i) =>
                        i === idx ? { ...s, cost: Number(e.target.value || 0) } : s,
                      ),
                    )
                  }
                  className="w-28 px-2.5 py-1.5 text-xs border border-zinc-200 rounded-md tabular-nums"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Payment Methods */}
      <div className="bg-white border border-zinc-200 rounded-xl p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-zinc-950">
          Pengaturan Metode Pembayaran
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {paymentMethods.map((pm, idx) => (
            <label
              key={pm.id}
              className="flex items-start gap-2.5 p-3.5 border border-zinc-200 rounded-lg cursor-pointer"
            >
              <input
                type="checkbox"
                checked={pm.isEnabled}
                onChange={(e) =>
                  setPaymentMethods((prev) =>
                    prev.map((p, i) => (i === idx ? { ...p, isEnabled: e.target.checked } : p)),
                  )
                }
                className="mt-1"
              />
              <div>
                <p className="text-sm font-semibold text-zinc-950">{pm.label}</p>
                <p className="text-xs text-zinc-500">{pm.description}</p>
              </div>
            </label>
          ))}
        </div>
      </div>

      <button
        type="submit"
        className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
      >
        <Save className="w-4 h-4" />
        Simpan Pengaturan Toko
      </button>
    </form>
  );
};
