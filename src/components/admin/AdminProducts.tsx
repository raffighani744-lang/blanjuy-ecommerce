import React, { useMemo, useState } from 'react';
import { Edit3, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { formatIDR, generateId, slugify } from '../../lib/format';
import type { Product, ProductStatus } from '../../types/ecommerce';
import { ProductMedia } from '../ProductMedia';
import { ConfirmModal } from '../ConfirmModal';

async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 720;
        const scale = Math.min(1, maxW / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas context error'));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = () => reject(new Error('Invalid image'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Read error'));
    reader.readAsDataURL(file);
  });
}

export const AdminProducts: React.FC = () => {
  const { products, categories, upsertProduct, deleteProduct, pushToast } = useStore();

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  // Form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id || 'cat_elektronik');
  const [price, setPrice] = useState('');
  const [discountPrice, setDiscountPrice] = useState('');
  const [stock, setStock] = useState('');
  const [status, setStatus] = useState<ProductStatus>('active');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isFlashSale, setIsFlashSale] = useState(false);
  const [isNewArrival, setIsNewArrival] = useState(true);
  const [description, setDescription] = useState('');
  const [specsText, setSpecsText] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [visualKey, setVisualKey] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (catFilter !== 'all' && p.categoryId !== catFilter) return false;
      if (q && !`${p.name} ${p.sku} ${p.categoryName}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [catFilter, products, search]);

  const openCreate = () => {
    setEditingId(null);
    setName('');
    setSku(`BLJ-NEW-${Math.floor(100 + Math.random() * 900)}`);
    setCategoryId(categories[0]?.id || 'cat_elektronik');
    setPrice('');
    setDiscountPrice('');
    setStock('15');
    setStatus('active');
    setIsFeatured(false);
    setIsFlashSale(false);
    setIsNewArrival(true);
    setDescription('');
    setSpecsText('');
    setImageUrl('');
    setVisualKey('');
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditingId(p.id);
    setName(p.name);
    setSku(p.sku);
    setCategoryId(p.categoryId);
    setPrice(String(p.price));
    setDiscountPrice(p.discountPrice ? String(p.discountPrice) : '');
    setStock(String(p.stock));
    setStatus(p.status);
    setIsFeatured(p.isFeatured);
    setIsFlashSale(p.isFlashSale);
    setIsNewArrival(p.isNewArrival);
    setDescription(p.description);
    setSpecsText(p.specs.join('\n'));
    setImageUrl(p.images[0] || '');
    setVisualKey(p.visualKey || '');
    setModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageToDataUrl(file);
      setImageUrl(dataUrl);
      setVisualKey('');
      pushToast({ type: 'success', title: 'Gambar Produk Siap' });
    } catch {
      pushToast({ type: 'error', title: 'Gagal Memproses Gambar' });
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const numPrice = Number(price);
    const numDiscount = discountPrice ? Number(discountPrice) : undefined;
    const numStock = Math.max(0, Number(stock || 0));
    if (!name.trim() || !sku.trim() || Number.isNaN(numPrice) || numPrice <= 0) {
      pushToast({ type: 'error', title: 'Lengkapi nama, SKU, dan harga yang valid.' });
      return;
    }

    const cat = categories.find((c) => c.id === categoryId) || categories[0];
    const existing = editingId ? products.find((p) => p.id === editingId) : undefined;

    await upsertProduct({
      id: editingId || generateId('prod'),
      name: name.trim(),
      slug: slugify(name),
      description: description.trim() || name.trim(),
      price: numPrice,
      discountPrice: numDiscount && numDiscount < numPrice ? numDiscount : undefined,
      categoryId: cat?.id || categoryId,
      categoryName: cat?.name || 'Elektronik',
      sku: sku.trim().toUpperCase(),
      stock: numStock,
      status,
      isFeatured,
      isFlashSale,
      isNewArrival,
      rating: existing?.rating || 4.8,
      reviewCount: existing?.reviewCount || 0,
      soldCount: existing?.soldCount || 0,
      images: imageUrl.trim() ? [imageUrl.trim()] : [],
      specs: specsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 15),
      visualKey: imageUrl.trim() ? visualKey || 'photo:custom' : visualKey,
    });

    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari produk atau SKU..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg outline-none focus:border-blue-600"
            />
          </div>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg outline-none"
          >
            <option value="all">Semua Kategori</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Tambah Produk
        </button>
      </div>

      <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 text-zinc-500 border-b border-zinc-200">
              <tr>
                <th className="py-3 px-4 font-semibold">Produk</th>
                <th className="py-3 px-4 font-semibold">SKU</th>
                <th className="py-3 px-4 font-semibold">Kategori</th>
                <th className="py-3 px-4 font-semibold text-right">Harga</th>
                <th className="py-3 px-4 font-semibold text-right">Stok</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-zinc-50/70">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-10 rounded-lg overflow-hidden border border-zinc-200 shrink-0">
                        <ProductMedia
                          imageUrl={p.images[0]}
                          visualKey={p.visualKey}
                          name={p.name}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-zinc-950 truncate max-w-[240px]">
                          {p.name}
                        </p>
                        <p className="text-[11px] text-zinc-400">
                          {p.isFeatured ? 'Unggulan · ' : ''}Terjual {p.soldCount}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono text-zinc-600">{p.sku}</td>
                  <td className="py-3 px-4 text-zinc-700">{p.categoryName}</td>
                  <td className="py-3 px-4 text-right tabular-nums">
                    <p className="font-bold text-zinc-950">
                      {formatIDR(p.discountPrice || p.price)}
                    </p>
                    {p.discountPrice && (
                      <p className="text-[11px] text-zinc-400 line-through">
                        {formatIDR(p.price)}
                      </p>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right tabular-nums">
                    <span
                      className={`font-bold ${
                        p.stock <= 5 ? 'text-rose-600' : 'text-zinc-950'
                      }`}
                    >
                      {p.stock}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold ${
                        p.status === 'active'
                          ? 'bg-emerald-50 text-emerald-700'
                          : p.status === 'draft'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-zinc-100 text-zinc-600'
                      }`}
                    >
                      {p.status === 'active' ? 'Aktif' : p.status === 'draft' ? 'Draf' : 'Arsip'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        aria-label={`Edit ${p.name}`}
                        className="p-1.5 text-zinc-500 hover:text-blue-600 rounded-md cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteId(p.id)}
                        aria-label={`Hapus ${p.name}`}
                        className="p-1.5 text-zinc-500 hover:text-rose-600 rounded-md cursor-pointer"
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

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white border border-zinc-200 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-zinc-200 mb-5">
              <h3 className="font-display text-lg font-bold text-zinc-950">
                {editingId ? 'Edit Produk' : 'Tambah Produk Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-zinc-400 hover:text-zinc-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Nama Produk
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">SKU</label>
                  <input
                    type="text"
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-zinc-200 rounded-lg uppercase"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Kategori
                  </label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Harga Normal (IDR)
                  </label>
                  <input
                    type="number"
                    required
                    min={100}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Harga Diskon (Opsional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={discountPrice}
                    onChange={(e) => setDiscountPrice(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Stok</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">
                    Status Produk
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as ProductStatus)}
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-white"
                  >
                    <option value="active">Aktif (Tampil di Toko)</option>
                    <option value="draft">Draf</option>
                    <option value="archived">Arsip</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Gambar Produk (Upload atau URL)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="text"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="URL gambar atau unggah file..."
                    className="flex-1 px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-zinc-100 hover:bg-zinc-200 text-xs font-semibold rounded-lg cursor-pointer shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => void handleImageUpload(e)}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Deskripsi Produk
                </label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">
                  Spesifikasi (1 baris per poin)
                </label>
                <textarea
                  rows={2}
                  value={specsText}
                  onChange={(e) => setSpecsText(e.target.value)}
                  placeholder="Garansi Resmi 1 Tahun&#10;Material Aluminium CNC"
                  className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
                />
              </div>

              <div className="flex flex-wrap gap-5 pt-1 text-xs font-medium text-zinc-700">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFeatured}
                    onChange={(e) => setIsFeatured(e.target.checked)}
                  />
                  Produk Unggulan
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isFlashSale}
                    onChange={(e) => setIsFlashSale(e.target.checked)}
                  />
                  Tampilkan di Flash Sale
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isNewArrival}
                    onChange={(e) => setIsNewArrival(e.target.checked)}
                  />
                  New Arrival
                </label>
              </div>

              <div className="pt-4 border-t border-zinc-200 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium bg-zinc-100 rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg cursor-pointer"
                >
                  Simpan Produk
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteId)}
        title="Hapus Produk?"
        description="Produk akan dihapus permanen dari katalog toko."
        confirmLabel="Hapus Produk"
        onConfirm={() => {
          if (deleteId) void deleteProduct(deleteId);
          setDeleteId(null);
        }}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
};
