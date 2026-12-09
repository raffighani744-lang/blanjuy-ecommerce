import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Edit3,
  Eye,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatDateTimeWIB, formatDateWIB, formatIDR, generateId } from '../../lib/format';
import type { InventoryChangeType, UserProfile, Voucher } from '../../types/ecommerce';
import { ConfirmModal } from '../ConfirmModal';

/* ================= CUSTOMER MANAGEMENT ================= */
export const AdminCustomers: React.FC = () => {
  const { customers, orders, toggleCustomerStatus } = useStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended'>('all');
  const [detailUser, setDetailUser] = useState<UserProfile | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (q && !`${c.name} ${c.email} ${c.phone}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [customers, search, statusFilter]);

  const customerOrders = detailUser
    ? orders.filter((o) => o.userId === detailUser.uid)
    : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, email, atau telepon..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg outline-none focus:border-blue-600"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'suspended')}
          className="px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg"
        >
          <option value="all">Semua Status</option>
          <option value="active">Aktif</option>
          <option value="suspended">Dinonaktifkan</option>
        </select>
      </div>

      <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 text-zinc-500 border-b border-zinc-200">
              <tr>
                <th className="py-3 px-4 font-semibold">Pelanggan</th>
                <th className="py-3 px-4 font-semibold">Telepon</th>
                <th className="py-3 px-4 font-semibold text-right">Pesanan</th>
                <th className="py-3 px-4 font-semibold text-right">Total Transaksi</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filtered.map((c) => (
                <tr key={c.uid} className="hover:bg-zinc-50/70">
                  <td className="py-3 px-4">
                    <p className="font-semibold text-zinc-950">{c.name}</p>
                    <p className="text-[11px] text-zinc-500">{c.email}</p>
                  </td>
                  <td className="py-3 px-4 text-zinc-600 tabular-nums">{c.phone || '-'}</td>
                  <td className="py-3 px-4 text-right font-semibold tabular-nums">{c.totalOrders}</td>
                  <td className="py-3 px-4 text-right font-bold text-zinc-950 tabular-nums">
                    {formatIDR(c.totalSpent)}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold ${
                        c.status === 'active'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {c.status === 'active' ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setDetailUser(c)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-zinc-100 hover:bg-zinc-200 rounded font-semibold cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Detail
                      </button>
                      <button
                        type="button"
                        onClick={() => void toggleCustomerStatus(c.uid)}
                        className="px-2.5 py-1 border border-zinc-200 hover:border-zinc-400 rounded font-semibold cursor-pointer"
                      >
                        {c.status === 'active' ? 'Nonaktifkan' : 'Aktifkan'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {detailUser && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white border border-zinc-200 rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200">
              <h3 className="font-display text-lg font-bold text-zinc-950">{detailUser.name}</h3>
              <button
                type="button"
                onClick={() => setDetailUser(null)}
                className="text-zinc-400 hover:text-zinc-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="text-xs space-y-1 text-zinc-600">
              <p>Email: <strong className="text-zinc-900">{detailUser.email}</strong></p>
              <p>Telepon: <strong className="text-zinc-900">{detailUser.phone || '-'}</strong></p>
              <p>Terdaftar: <strong className="text-zinc-900">{formatDateWIB(detailUser.createdAt)}</strong></p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase text-zinc-500 mb-2">
                Riwayat Pesanan ({customerOrders.length})
              </p>
              {customerOrders.length === 0 ? (
                <p className="text-xs text-zinc-500">Belum ada pesanan tercatat.</p>
              ) : (
                <div className="border border-zinc-200 rounded-xl divide-y divide-zinc-200 max-h-56 overflow-y-auto text-xs">
                  {customerOrders.map((o) => (
                    <div key={o.id} className="p-3 flex justify-between">
                      <div>
                        <p className="font-mono font-bold">{o.orderNumber}</p>
                        <p className="text-zinc-500">{formatDateTimeWIB(o.createdAt)}</p>
                      </div>
                      <span className="font-bold tabular-nums">{formatIDR(o.totalAmount)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ================= INVENTORY MANAGEMENT ================= */
export const AdminInventory: React.FC = () => {
  const { products, inventoryLogs, adjustInventory } = useStore();
  const [selectedProdId, setSelectedProdId] = useState(products[0]?.id || '');
  const [changeType, setChangeType] = useState<InventoryChangeType>('restock');
  const [delta, setDelta] = useState('10');
  const [note, setNote] = useState('');

  const lowStock = products.filter((p) => p.stock <= 5);

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(delta);
    if (!selectedProdId || Number.isNaN(num) || num === 0) return;
    await adjustInventory({
      productId: selectedProdId,
      changeType,
      quantityDelta: changeType === 'adjustment' ? num : Math.abs(num),
      note,
    });
    setNote('');
  };

  return (
    <div className="space-y-6">
      {lowStock.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-2">
          <div className="flex items-center gap-2 text-amber-800 font-bold text-sm">
            <AlertTriangle className="w-4 h-4" />
            Peringatan Stok Menipis ({lowStock.length} Produk)
          </div>
          <div className="flex flex-wrap gap-2">
            {lowStock.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedProdId(p.id)}
                className="px-3 py-1.5 bg-white border border-amber-300 rounded-lg text-xs font-medium text-zinc-900 hover:border-blue-600 cursor-pointer tabular-nums"
              >
                {p.name} (<strong className="text-rose-600">{p.stock}</strong> unit)
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Stock Adjustment Form */}
      <form
        onSubmit={handleAdjust}
        className="bg-white border border-zinc-200 rounded-xl p-5 grid grid-cols-1 md:grid-cols-5 gap-4 items-end"
      >
        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-zinc-700 mb-1">Pilih Produk</label>
          <select
            value={selectedProdId}
            onChange={(e) => setSelectedProdId(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-white"
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.sku} — {p.name} (Stok: {p.stock})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-700 mb-1">Tipe</label>
          <select
            value={changeType}
            onChange={(e) => setChangeType(e.target.value as InventoryChangeType)}
            className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-white"
          >
            <option value="restock">Restok (+)</option>
            <option value="return">Retur Masuk (+)</option>
            <option value="adjustment">Penyesuaian (+/-)</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-700 mb-1">Jumlah</label>
          <input
            type="number"
            required
            value={delta}
            onChange={(e) => setDelta(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg tabular-nums"
          />
        </div>

        <button
          type="submit"
          className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
        >
          Perbarui Stok
        </button>

        <div className="md:col-span-5">
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Catatan perubahan stok (misal: Restok gudang supplier Bandung)..."
            className="w-full px-3 py-2 text-xs border border-zinc-200 rounded-lg"
          />
        </div>
      </form>

      {/* Inventory History Table */}
      <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-zinc-200">
          <h3 className="font-display text-base font-bold text-zinc-950">
            Riwayat Pergerakan Stok ({inventoryLogs.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 text-zinc-500 border-b border-zinc-200">
              <tr>
                <th className="py-3 px-4 font-semibold">Waktu</th>
                <th className="py-3 px-4 font-semibold">Produk</th>
                <th className="py-3 px-4 font-semibold">Jenis</th>
                <th className="py-3 px-4 font-semibold text-right">Perubahan</th>
                <th className="py-3 px-4 font-semibold text-right">Stok Akhir</th>
                <th className="py-3 px-4 font-semibold">Catatan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {inventoryLogs.map((log) => (
                <tr key={log.id} className="hover:bg-zinc-50/70">
                  <td className="py-3 px-4 text-zinc-500 whitespace-nowrap">
                    {formatDateTimeWIB(log.createdAt)}
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-semibold text-zinc-950">{log.productName}</p>
                    <p className="font-mono text-[11px] text-zinc-400">{log.sku}</p>
                  </td>
                  <td className="py-3 px-4 capitalize text-zinc-700">
                    {log.changeType.replace('_', ' ')}
                  </td>
                  <td
                    className={`py-3 px-4 text-right font-bold tabular-nums ${
                      log.quantityDelta >= 0 ? 'text-emerald-700' : 'text-rose-600'
                    }`}
                  >
                    {log.quantityDelta >= 0 ? `+${log.quantityDelta}` : log.quantityDelta}
                  </td>
                  <td className="py-3 px-4 text-right font-bold text-zinc-950 tabular-nums">
                    {log.newStock}
                  </td>
                  <td className="py-3 px-4 text-zinc-600">{log.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* ================= PROMOTION MANAGEMENT ================= */
export const AdminPromotions: React.FC = () => {
  const { vouchers, upsertVoucher, deleteVoucher } = useStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [discountType, setDiscountType] = useState<'percent' | 'fixed'>('percent');
  const [discountValue, setDiscountValue] = useState('15');
  const [minPurchase, setMinPurchase] = useState('200000');
  const [maxDiscount, setMaxDiscount] = useState('150000');
  const [usageLimit, setUsageLimit] = useState('200');
  const [startDate, setStartDate] = useState('2026-12-01');
  const [endDate, setEndDate] = useState('2026-12-31');
  const [isActive, setIsActive] = useState(true);

  const openCreate = () => {
    setEditingId(null);
    setCode('');
    setTitle('');
    setDiscountType('percent');
    setDiscountValue('15');
    setMinPurchase('200000');
    setMaxDiscount('150000');
    setUsageLimit('200');
    setStartDate('2026-12-01');
    setEndDate('2026-12-31');
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (v: Voucher) => {
    setEditingId(v.id);
    setCode(v.code);
    setTitle(v.title);
    setDiscountType(v.discountType);
    setDiscountValue(String(v.discountValue));
    setMinPurchase(String(v.minPurchase));
    setMaxDiscount(v.maxDiscount ? String(v.maxDiscount) : '');
    setUsageLimit(String(v.usageLimit));
    setStartDate(v.startDate);
    setEndDate(v.endDate);
    setIsActive(v.isActive);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const existing = editingId ? vouchers.find((v) => v.id === editingId) : undefined;
    await upsertVoucher({
      id: editingId || generateId('vch'),
      code: code.trim().toUpperCase(),
      title: title.trim(),
      discountType,
      discountValue: Number(discountValue),
      minPurchase: Number(minPurchase || 0),
      maxDiscount: maxDiscount ? Number(maxDiscount) : undefined,
      usageLimit: Math.max(1, Number(usageLimit || 100)),
      usedCount: existing?.usedCount || 0,
      startDate,
      endDate,
      isActive,
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-lg font-bold text-zinc-950">
            Voucher & Promo Toko ({vouchers.length})
          </h2>
          <p className="text-xs text-zinc-500">
            Atur kode diskon persentase maupun nominal untuk mendorong konversi.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold rounded-lg cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Buat Voucher
        </button>
      </div>

      <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 text-zinc-500 border-b border-zinc-200">
              <tr>
                <th className="py-3 px-4 font-semibold">Kode Promo</th>
                <th className="py-3 px-4 font-semibold">Nama Promo</th>
                <th className="py-3 px-4 font-semibold">Nilai Diskon</th>
                <th className="py-3 px-4 font-semibold text-right">Min. Belanja</th>
                <th className="py-3 px-4 font-semibold text-right">Penggunaan</th>
                <th className="py-3 px-4 font-semibold">Periode</th>
                <th className="py-3 px-4 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {vouchers.map((v) => (
                <tr key={v.id} className="hover:bg-zinc-50/70">
                  <td className="py-3 px-4 font-mono font-bold text-blue-600">{v.code}</td>
                  <td className="py-3 px-4">
                    <p className="font-semibold text-zinc-950">{v.title}</p>
                    <p className="text-[11px] text-zinc-400">
                      {v.isActive ? 'Aktif' : 'Nonaktif'}
                    </p>
                  </td>
                  <td className="py-3 px-4 tabular-nums font-semibold">
                    {v.discountType === 'percent'
                      ? `${v.discountValue}%`
                      : formatIDR(v.discountValue)}
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums">
                    {formatIDR(v.minPurchase)}
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums">
                    {v.usedCount} / {v.usageLimit}
                  </td>
                  <td className="py-3 px-4 text-zinc-600 tabular-nums">
                    {v.startDate} s/d {v.endDate}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(v)}
                        className="p-1.5 text-zinc-500 hover:text-blue-600 cursor-pointer"
                        aria-label={`Edit ${v.code}`}
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteId(v.id)}
                        className="p-1.5 text-zinc-500 hover:text-rose-600 cursor-pointer"
                        aria-label={`Hapus ${v.code}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white border border-zinc-200 rounded-2xl max-w-lg w-full p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200 mb-4">
              <h3 className="font-display text-lg font-bold text-zinc-950">
                {editingId ? 'Edit Voucher' : 'Buat Voucher Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-zinc-400 hover:text-zinc-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Kode Promo
                  </label>
                  <input
                    type="text"
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder="BLANJUY25"
                    className="w-full px-3 py-2 text-sm font-mono border border-zinc-200 rounded-lg uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Tipe Diskon
                  </label>
                  <select
                    value={discountType}
                    onChange={(e) => setDiscountType(e.target.value as 'percent' | 'fixed')}
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-white"
                  >
                    <option value="percent">Persentase (%)</option>
                    <option value="fixed">Nominal Tetap (IDR)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Judul Promo
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Nilai Diskon
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Min. Belanja
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={minPurchase}
                    onChange={(e) => setMinPurchase(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Batas Kuota
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={usageLimit}
                    onChange={(e) => setUsageLimit(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg tabular-nums"
                  />
                </div>
              </div>

              {discountType === 'percent' && (
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Maksimal Potongan (IDR, Opsional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={maxDiscount}
                    onChange={(e) => setMaxDiscount(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg tabular-nums"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Tanggal Mulai
                  </label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Tanggal Berakhir
                  </label>
                  <input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-zinc-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                Voucher Aktif
              </label>

              <div className="pt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 bg-zinc-100 text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-lg cursor-pointer"
                >
                  Simpan Voucher
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteId)}
        title="Hapus Voucher?"
        description="Kode promo ini tidak akan bisa digunakan lagi oleh pelanggan."
        confirmLabel="Hapus"
        onConfirm={() => {
          if (deleteId) void deleteVoucher(deleteId);
          setDeleteId(null);
        }}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
};
