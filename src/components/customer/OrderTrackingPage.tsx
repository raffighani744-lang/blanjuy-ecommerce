import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Package,
  QrCode,
  Search,
  Truck,
  XCircle,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import {
  formatDateTimeWIB,
  formatIDR,
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_META,
} from '../../lib/format';
import { ConfirmModal } from '../ConfirmModal';

const TRACKING_STEPS = [
  { key: 'pending_payment', label: 'Menunggu Pembayaran' },
  { key: 'processing', label: 'Diproses' },
  { key: 'packing', label: 'Dikemas' },
  { key: 'shipped', label: 'Dikirim' },
  { key: 'completed', label: 'Selesai' },
] as const;

export const OrderTrackingPage: React.FC = () => {
  const {
    orders,
    payments,
    currentUser,
    selectedOrderId,
    setSelectedOrderId,
    simulateConfirmPayment,
    cancelCustomerOrder,
    navigateCustomer,
  } = useStore();

  const [lookupInput, setLookupInput] = useState('');
  const [cancelOrderId, setCancelOrderId] = useState<string | null>(null);

  const visibleOrders = useMemo(() => {
    const search = lookupInput.trim().toLowerCase();
    const base = currentUser
      ? orders.filter((o) => o.userId === currentUser.uid || currentUser.role === 'admin')
      : orders.filter((o) =>
          search ? o.orderNumber.toLowerCase() === search : false,
        );

    if (!search) return base;
    return base.filter(
      (o) =>
        o.orderNumber.toLowerCase().includes(search) ||
        o.customerName.toLowerCase().includes(search),
    );
  }, [currentUser, lookupInput, orders]);

  const activeOrder = useMemo(() => {
    if (selectedOrderId) {
      const found = orders.find((o) => o.id === selectedOrderId);
      if (found) return found;
    }
    return visibleOrders[0] || null;
  }, [orders, selectedOrderId, visibleOrders]);

  const activePayment = activeOrder
    ? payments.find((p) => p.orderId === activeOrder.id)
    : undefined;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-zinc-200 mb-8">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-zinc-950">
            Lacak Status Pesanan
          </h1>
          <p className="text-sm text-zinc-600 mt-1">
            Pantau status pemrosesan, nomor resi pengiriman, dan simulasi pembayaran Anda.
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={lookupInput}
            onChange={(e) => setLookupInput(e.target.value)}
            placeholder="Cari Order ID (cth: BLJ-261201-4821)"
            className="w-full pl-9 pr-3 py-2 text-sm border border-zinc-200 rounded-lg focus:border-blue-600 outline-none"
          />
        </div>
      </div>

      {!currentUser && !lookupInput.trim() && !activeOrder ? (
        <div className="border border-zinc-200 rounded-2xl p-10 text-center bg-zinc-50 max-w-2xl mx-auto">
          <Package className="w-10 h-10 text-zinc-400 mx-auto mb-3" />
          <h2 className="font-display text-lg font-bold text-zinc-950">
            Masuk untuk Melihat Riwayat Pesanan
          </h2>
          <p className="text-sm text-zinc-600 mt-1 mb-6">
            Atau masukkan nomor pesanan (misal <code className="font-mono text-zinc-900">BLJ-261201-4821</code>) pada kolom pencarian di atas.
          </p>
          <button
            type="button"
            onClick={() => navigateCustomer('auth')}
            className="px-5 py-2.5 bg-zinc-950 hover:bg-blue-600 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
          >
            Masuk ke Akun
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Order List */}
          <div className="lg:col-span-4 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-500">
              Daftar Pesanan ({visibleOrders.length})
            </h2>
            {visibleOrders.length === 0 ? (
              <div className="border border-zinc-200 rounded-xl p-6 text-center text-sm text-zinc-500">
                Belum ada pesanan yang cocok.
              </div>
            ) : (
              visibleOrders.map((ord) => {
                const statusMeta = ORDER_STATUS_META[ord.status];
                const isSelected = activeOrder?.id === ord.id;
                return (
                  <button
                    key={ord.id}
                    type="button"
                    onClick={() => setSelectedOrderId(ord.id)}
                    className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/40'
                        : 'border-zinc-200 bg-white hover:border-zinc-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-zinc-950">
                        {ord.orderNumber}
                      </span>
                      <span className="text-xs font-semibold text-zinc-600">
                        {statusMeta.label}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-zinc-950 mt-1.5 tabular-nums">
                      {formatIDR(ord.totalAmount)}
                    </p>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      {formatDateTimeWIB(ord.createdAt)}
                    </p>
                  </button>
                );
              })
            )}
          </div>

          {/* Active Order Detail */}
          <div className="lg:col-span-8">
            {activeOrder ? (
              <div className="border border-zinc-200 rounded-2xl p-6 sm:p-8 bg-white space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-zinc-200">
                  <div>
                    <p className="text-xs text-zinc-500">Nomor Pesanan</p>
                    <h2 className="font-mono text-xl font-bold text-zinc-950 mt-0.5">
                      {activeOrder.orderNumber}
                    </h2>
                    <p className="text-xs text-zinc-500 mt-1">
                      Dibuat: {formatDateTimeWIB(activeOrder.createdAt)}
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <span
                      className={`inline-block px-3 py-1 text-xs font-semibold rounded-lg border ${
                        ORDER_STATUS_META[activeOrder.status].colorClass
                      }`}
                    >
                      {ORDER_STATUS_META[activeOrder.status].label}
                    </span>
                    <p className="text-xs text-zinc-500 mt-2">
                      Pembayaran:{' '}
                      <strong className={PAYMENT_STATUS_META[activeOrder.paymentStatus].colorClass}>
                        {PAYMENT_STATUS_META[activeOrder.paymentStatus].label}
                      </strong>
                    </p>
                  </div>
                </div>

                {/* Progress Stepper */}
                {activeOrder.status === 'cancelled' ? (
                  <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-3 text-sm text-rose-700">
                    <XCircle className="w-5 h-5 shrink-0" />
                    <span>Pesanan ini telah dibatalkan.</span>
                  </div>
                ) : (
                  <div className="py-2">
                    <div className="grid grid-cols-5 gap-2">
                      {TRACKING_STEPS.map((step, idx) => {
                        const currentIdx = ORDER_STATUS_META[activeOrder.status].stepIndex;
                        const reached = idx <= currentIdx;
                        return (
                          <div key={step.key} className="text-center">
                            <div
                              className={`h-2 rounded-full mb-2 transition-colors ${
                                reached ? 'bg-blue-600' : 'bg-zinc-200'
                              }`}
                            />
                            <p
                              className={`text-[11px] sm:text-xs font-medium leading-tight ${
                                reached ? 'text-zinc-950 font-semibold' : 'text-zinc-400'
                              }`}
                            >
                              {step.label}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Payment Simulation Box */}
                {activeOrder.status === 'pending_payment' && (
                  <div className="p-5 bg-zinc-950 text-white rounded-xl space-y-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-xs text-blue-400 font-semibold uppercase tracking-wider">
                          Simulasi Pembayaran
                        </p>
                        <h3 className="font-display text-lg font-bold mt-0.5">
                          {PAYMENT_METHOD_LABEL[activeOrder.paymentMethod]} ·{' '}
                          {activePayment?.provider || 'Gateway Simulasi'}
                        </h3>
                      </div>
                      {activeOrder.paymentMethod === 'qris' ? (
                        <QrCode className="w-8 h-8 text-blue-400 shrink-0" />
                      ) : (
                        <CreditCard className="w-8 h-8 text-blue-400 shrink-0" />
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-zinc-900 rounded-lg border border-zinc-800">
                      <div>
                        <p className="text-xs text-zinc-400">Nomor Pembayaran / Rekening</p>
                        <p className="font-mono text-sm font-bold mt-1">
                          {activePayment?.accountNumber || activeOrder.orderNumber}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-zinc-400">Total Tagihan</p>
                        <p className="font-display text-lg font-bold text-blue-400 tabular-nums mt-0.5">
                          {formatIDR(activeOrder.totalAmount)}
                        </p>
                      </div>
                    </div>

                    <p className="text-xs text-zinc-400 leading-relaxed">
                      Catatan: Ini adalah simulasi pembayaran untuk pengujian alur e-commerce. Tidak
                      ada penarikan dana sungguhan yang diproses.
                    </p>

                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => void simulateConfirmPayment(activeOrder.id)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Konfirmasi Pembayaran (Simulasi)
                      </button>

                      <button
                        type="button"
                        onClick={() => setCancelOrderId(activeOrder.id)}
                        className="px-4 py-2.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs sm:text-sm font-medium rounded-lg transition-colors cursor-pointer"
                      >
                        Batalkan Pesanan
                      </button>
                    </div>
                  </div>
                )}

                {/* Shipping & Tracking Number */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-zinc-50 border border-zinc-200 rounded-xl text-sm">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1">
                      Alamat Pengiriman
                    </p>
                    <p className="font-semibold text-zinc-950">{activeOrder.customerName}</p>
                    <p className="text-xs text-zinc-600 mt-0.5">{activeOrder.customerPhone}</p>
                    <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
                      {activeOrder.shippingAddressText}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1">
                      Kurir & Nomor Resi
                    </p>
                    <p className="font-semibold text-zinc-950">{activeOrder.shippingMethod}</p>
                    <div className="mt-2 flex items-center gap-2 text-xs">
                      <Truck className="w-4 h-4 text-blue-600" />
                      <span className="font-mono font-semibold text-zinc-900">
                        {activeOrder.trackingNumber || 'Menunggu nomor resi'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Items */}
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500 mb-3">
                    Rincian Produk
                  </h3>
                  <div className="border border-zinc-200 rounded-xl divide-y divide-zinc-200">
                    {(activeOrder.items || []).map((item) => (
                      <div key={item.id} className="p-4 flex items-center justify-between gap-4 text-sm">
                        <div>
                          <p className="font-semibold text-zinc-950">{item.productName}</p>
                          <p className="text-xs text-zinc-500 font-mono">
                            {item.sku} · {item.quantity}x {formatIDR(item.price)}
                          </p>
                        </div>
                        <span className="font-bold text-zinc-950 tabular-nums">
                          {formatIDR(item.subtotal)}
                        </span>
                      </div>
                    ))}
                    <div className="p-4 bg-zinc-50 space-y-1.5 text-xs sm:text-sm">
                      <div className="flex justify-between text-zinc-600">
                        <span>Subtotal</span>
                        <span className="tabular-nums">{formatIDR(activeOrder.subtotal)}</span>
                      </div>
                      <div className="flex justify-between text-zinc-600">
                        <span>Ongkos Kirim</span>
                        <span className="tabular-nums">{formatIDR(activeOrder.shippingCost)}</span>
                      </div>
                      {activeOrder.discountAmount > 0 && (
                        <div className="flex justify-between text-emerald-700">
                          <span>Diskon ({activeOrder.voucherCode || 'Promo'})</span>
                          <span className="tabular-nums">-{formatIDR(activeOrder.discountAmount)}</span>
                        </div>
                      )}
                      <div className="flex justify-between font-bold text-zinc-950 text-base pt-2 border-t border-zinc-200">
                        <span>Total Pembayaran</span>
                        <span className="tabular-nums">{formatIDR(activeOrder.totalAmount)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="border border-zinc-200 rounded-xl p-12 text-center bg-zinc-50 text-sm text-zinc-500">
                Pilih salah satu pesanan di samping untuk melihat detail dan status pengiriman.
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(cancelOrderId)}
        title="Batalkan Pesanan?"
        description="Pesanan yang dibatalkan tidak dapat diaktifkan kembali. Anda yakin ingin membatalkan pesanan ini?"
        confirmLabel="Ya, Batalkan"
        onConfirm={() => {
          if (cancelOrderId) void cancelCustomerOrder(cancelOrderId);
          setCancelOrderId(null);
        }}
        onCancel={() => setCancelOrderId(null)}
      />
    </div>
  );
};
