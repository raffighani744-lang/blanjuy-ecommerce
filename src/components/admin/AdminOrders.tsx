import React, { useMemo, useState } from 'react';
import { CheckCircle2, Eye, Search, Truck, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import {
  formatDateTimeWIB,
  formatIDR,
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_META,
} from '../../lib/format';
import type { Order, OrderStatus } from '../../types/ecommerce';

export const AdminOrders: React.FC = () => {
  const { orders, updateOrderAdmin } = useStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [trackingInput, setTrackingInput] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders
      .filter((o) => {
        if (statusFilter !== 'all' && o.status !== statusFilter) return false;
        if (dateFilter && !o.createdAt.startsWith(dateFilter)) return false;
        if (
          q &&
          !`${o.orderNumber} ${o.customerName} ${o.customerEmail}`.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [dateFilter, orders, search, statusFilter]);

  const openDetail = (ord: Order) => {
    setSelectedOrder(ord);
    setTrackingInput(ord.trackingNumber || '');
  };

  const activeDetail = selectedOrder
    ? orders.find((o) => o.id === selectedOrder.id) || selectedOrder
    : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-sm">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari Order ID atau pelanggan..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg outline-none focus:border-blue-600"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg outline-none"
        >
          <option value="all">Semua Status</option>
          {Object.entries(ORDER_STATUS_META).map(([key, meta]) => (
            <option key={key} value={key}>
              {meta.label}
            </option>
          ))}
        </select>

        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          aria-label="Filter tanggal pesanan"
          className="px-3 py-2 text-sm bg-white border border-zinc-200 rounded-lg outline-none"
        />

        {dateFilter && (
          <button
            type="button"
            onClick={() => setDateFilter('')}
            className="text-xs font-semibold text-blue-600 cursor-pointer"
          >
            Reset Tanggal
          </button>
        )}
      </div>

      <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-50 text-zinc-500 border-b border-zinc-200">
              <tr>
                <th className="py-3 px-4 font-semibold">Order ID</th>
                <th className="py-3 px-4 font-semibold">Pelanggan</th>
                <th className="py-3 px-4 font-semibold">Pembayaran</th>
                <th className="py-3 px-4 font-semibold">Status Pesanan</th>
                <th className="py-3 px-4 font-semibold text-right">Total</th>
                <th className="py-3 px-4 font-semibold text-right">Kelola</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {filtered.map((ord) => (
                <tr key={ord.id} className="hover:bg-zinc-50/70">
                  <td className="py-3 px-4">
                    <p className="font-mono font-bold text-zinc-950">{ord.orderNumber}</p>
                    <p className="text-[11px] text-zinc-400">{formatDateTimeWIB(ord.createdAt)}</p>
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-semibold text-zinc-900">{ord.customerName}</p>
                    <p className="text-[11px] text-zinc-500">{ord.customerEmail}</p>
                  </td>
                  <td className="py-3 px-4">
                    <p className="text-zinc-800">{PAYMENT_METHOD_LABEL[ord.paymentMethod]}</p>
                    <p className={`text-[11px] font-semibold ${PAYMENT_STATUS_META[ord.paymentStatus].colorClass}`}>
                      {PAYMENT_STATUS_META[ord.paymentStatus].label}
                    </p>
                  </td>
                  <td className="py-3 px-4">
                    <select
                      value={ord.status}
                      onChange={(e) =>
                        void updateOrderAdmin(ord.id, {
                          status: e.target.value as OrderStatus,
                        })
                      }
                      className="px-2.5 py-1 text-xs font-semibold border border-zinc-200 rounded-md bg-white cursor-pointer"
                    >
                      {Object.entries(ORDER_STATUS_META).map(([k, meta]) => (
                        <option key={k} value={k}>
                          {meta.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3 px-4 text-right font-bold text-zinc-950 tabular-nums">
                    {formatIDR(ord.totalAmount)}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => openDetail(ord)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 rounded-md font-semibold cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Detail
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Detail Modal */}
      {activeDetail && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white border border-zinc-200 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-200">
              <div>
                <p className="text-xs text-zinc-500">Detail Pesanan</p>
                <h3 className="font-mono text-lg font-bold text-zinc-950">
                  {activeDetail.orderNumber}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="text-zinc-400 hover:text-zinc-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-zinc-50 p-4 rounded-xl border border-zinc-200">
              <div>
                <p className="font-bold text-zinc-500 uppercase mb-1">Pelanggan</p>
                <p className="font-semibold text-zinc-950">{activeDetail.customerName}</p>
                <p className="text-zinc-600">{activeDetail.customerEmail}</p>
                <p className="text-zinc-600">{activeDetail.customerPhone}</p>
              </div>
              <div>
                <p className="font-bold text-zinc-500 uppercase mb-1">Alamat Pengiriman</p>
                <p className="text-zinc-700 leading-relaxed">
                  {activeDetail.shippingAddressText}
                </p>
                <p className="text-zinc-500 mt-1">Kurir: {activeDetail.shippingMethod}</p>
              </div>
            </div>

            {/* Items */}
            <div className="border border-zinc-200 rounded-xl divide-y divide-zinc-200 text-xs">
              {(activeDetail.items || []).map((item) => (
                <div key={item.id} className="p-3 flex justify-between gap-4">
                  <div>
                    <p className="font-semibold text-zinc-950">{item.productName}</p>
                    <p className="text-zinc-500 font-mono">
                      {item.sku} · {item.quantity}x {formatIDR(item.price)}
                    </p>
                  </div>
                  <span className="font-bold tabular-nums">{formatIDR(item.subtotal)}</span>
                </div>
              ))}
              <div className="p-3 bg-zinc-50 flex justify-between font-bold text-sm">
                <span>Total Transaksi</span>
                <span className="tabular-nums">{formatIDR(activeDetail.totalAmount)}</span>
              </div>
            </div>

            {/* Admin Actions: Confirm Payment & Tracking Number */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="border border-zinc-200 rounded-xl p-4 space-y-3">
                <p className="text-xs font-bold text-zinc-950">Konfirmasi Pembayaran</p>
                <p className="text-xs text-zinc-600">
                  Status saat ini:{' '}
                  <strong className={PAYMENT_STATUS_META[activeDetail.paymentStatus].colorClass}>
                    {PAYMENT_STATUS_META[activeDetail.paymentStatus].label}
                  </strong>
                </p>
                {activeDetail.paymentStatus !== 'paid' && (
                  <button
                    type="button"
                    onClick={() =>
                      void updateOrderAdmin(activeDetail.id, {
                        paymentStatus: 'paid',
                        status:
                          activeDetail.status === 'pending_payment'
                            ? 'processing'
                            : activeDetail.status,
                      })
                    }
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Konfirmasi Lunas
                  </button>
                )}
              </div>

              <div className="border border-zinc-200 rounded-xl p-4 space-y-2.5">
                <p className="text-xs font-bold text-zinc-950">Nomor Resi Pengiriman</p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={trackingInput}
                    onChange={(e) => setTrackingInput(e.target.value)}
                    placeholder="JNE-XXXX-XXXX"
                    className="flex-1 px-2.5 py-1.5 text-xs font-mono border border-zinc-200 rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      void updateOrderAdmin(activeDetail.id, {
                        trackingNumber: trackingInput.trim(),
                        status:
                          activeDetail.status === 'packing' || activeDetail.status === 'processing'
                            ? 'shipped'
                            : activeDetail.status,
                      })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-600 text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    <Truck className="w-3.5 h-3.5" />
                    Simpan
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
