import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Clock,
  DollarSign,
  Package,
  ShoppingCart,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useStore } from '../../context/StoreContext';
import { formatDateTimeWIB, formatIDR, ORDER_STATUS_META } from '../../lib/format';

export const AdminOverview: React.FC = () => {
  const { products, orders, customers, setAdminTab } = useStore();

  const totalRevenue = useMemo(
    () =>
      orders
        .filter((o) => o.status !== 'cancelled')
        .reduce((sum, o) => sum + o.totalAmount, 0),
    [orders],
  );

  const pendingOrdersCount = useMemo(
    () =>
      orders.filter((o) => o.status === 'pending_payment' || o.status === 'processing').length,
    [orders],
  );

  const lowStockProducts = useMemo(
    () => products.filter((p) => p.stock <= 5),
    [products],
  );

  const topSellingProducts = useMemo(
    () => [...products].sort((a, b) => b.soldCount - a.soldCount).slice(0, 5),
    [products],
  );

  const recentOrders = useMemo(
    () =>
      [...orders]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 6),
    [orders],
  );

  // Build daily revenue & order count chart series from database orders
  const chartData = useMemo(() => {
    const map = new Map<string, { label: string; revenue: number; orders: number }>();
    const sorted = [...orders]
      .filter((o) => o.status !== 'cancelled')
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

    for (const o of sorted) {
      const dateKey = o.createdAt.slice(0, 10);
      const label = new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
      }).format(new Date(o.createdAt));
      const existing = map.get(dateKey) || { label, revenue: 0, orders: 0 };
      existing.revenue += o.totalAmount;
      existing.orders += 1;
      map.set(dateKey, existing);
    }

    return Array.from(map.values());
  }, [orders]);

  const kpis = [
    {
      label: 'Total Pendapatan',
      value: formatIDR(totalRevenue),
      sub: 'Dari pesanan aktif & selesai',
      icon: DollarSign,
      tab: 'reports' as const,
    },
    {
      label: 'Total Pesanan',
      value: String(orders.length),
      sub: `${pendingOrdersCount} perlu diproses`,
      icon: ShoppingCart,
      tab: 'orders' as const,
    },
    {
      label: 'Total Produk',
      value: String(products.length),
      sub: `${lowStockProducts.length} stok menipis (<=5)`,
      icon: Package,
      tab: 'products' as const,
    },
    {
      label: 'Total Pelanggan',
      value: String(customers.length),
      sub: 'Akun terdaftar aktif',
      icon: Users,
      tab: 'customers' as const,
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={() => setAdminTab(kpi.tab)}
              className="text-left bg-white border border-zinc-200 rounded-xl p-5 hover:border-blue-600 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-zinc-500">{kpi.label}</span>
                <Icon className="w-4 h-4 text-blue-600" />
              </div>
              <p className="font-display text-2xl font-extrabold text-zinc-950 mt-2 tabular-nums">
                {kpi.value}
              </p>
              <p className="text-xs text-zinc-500 mt-1">{kpi.sub}</p>
            </button>
          );
        })}
      </div>

      {/* Alert Strips */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-zinc-200 rounded-xl p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-bold text-zinc-950 tabular-nums">
                {pendingOrdersCount} Pesanan Menunggu Tindakan
              </p>
              <p className="text-xs text-zinc-500">
                Periksa pembayaran atau ubah status pengemasan.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAdminTab('orders')}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Kelola
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="bg-white border border-zinc-200 rounded-xl p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-bold text-zinc-950 tabular-nums">
                {lowStockProducts.length} Produk Stok Rendah
              </p>
              <p className="text-xs text-zinc-500">
                Segera lakukan restok agar produk tetap tersedia.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAdminTab('inventory')}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Inventori
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-xl p-5">
          <div className="mb-4">
            <h2 className="font-display text-base font-bold text-zinc-950">
              Grafik Pendapatan (IDR)
            </h2>
            <p className="text-xs text-zinc-500">
              Akumulasi pendapatan harian dari transaksi yang tercatat
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#71717A' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#71717A' }}
                  tickFormatter={(v: number) => `${Math.round(v / 1000000)}jt`}
                />
                <Tooltip
                  formatter={(value) => [
                    formatIDR(Number(value ?? 0)),
                    'Pendapatan',
                  ]}
                  contentStyle={{
                    borderRadius: 8,
                    borderColor: '#E4E4E7',
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#2563EB"
                  strokeWidth={2.5}
                  fill="url(#revGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-xl p-5">
          <div className="mb-4">
            <h2 className="font-display text-base font-bold text-zinc-950">
              Volume Penjualan Harian
            </h2>
            <p className="text-xs text-zinc-500">Jumlah pesanan masuk per tanggal</p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#71717A' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#71717A' }} />
                <Tooltip
                  formatter={(value) => [
                    `${Number(value ?? 0)} pesanan`,
                    'Penjualan',
                  ]}
                  contentStyle={{
                    borderRadius: 8,
                    borderColor: '#E4E4E7',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="orders" fill="#18181B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Transactions & Top Selling Products */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-zinc-200 flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-zinc-950">
              Transaksi Terbaru
            </h2>
            <button
              type="button"
              onClick={() => setAdminTab('orders')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
            >
              Semua Pesanan
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50 text-zinc-500 border-b border-zinc-200">
                <tr>
                  <th className="py-3 px-4 font-semibold">Order ID</th>
                  <th className="py-3 px-4 font-semibold">Pelanggan</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {recentOrders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-zinc-50/60">
                    <td className="py-3 px-4 font-mono font-semibold text-zinc-950">
                      {ord.orderNumber}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-zinc-900">{ord.customerName}</p>
                      <p className="text-[11px] text-zinc-400">{formatDateTimeWIB(ord.createdAt)}</p>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2 py-0.5 rounded border text-[11px] font-semibold ${
                          ORDER_STATUS_META[ord.status].colorClass
                        }`}
                      >
                        {ORDER_STATUS_META[ord.status].label}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-zinc-950 tabular-nums">
                      {formatIDR(ord.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-zinc-950">
              Produk Terlaris & Aktivitas
            </h2>
            <button
              type="button"
              onClick={() => setAdminTab('products')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
            >
              Produk
            </button>
          </div>
          <div className="divide-y divide-zinc-100">
            {topSellingProducts.map((p, idx) => (
              <div key={p.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <p className="font-semibold text-zinc-950 truncate">
                    {idx + 1}. {p.name}
                  </p>
                  <p className="text-zinc-500 mt-0.5 tabular-nums">
                    {p.categoryName} · Terjual {p.soldCount} unit
                  </p>
                </div>
                <span className="font-bold text-zinc-950 tabular-nums shrink-0">
                  {formatIDR(p.discountPrice || p.price)}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-zinc-200">
            <p className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">
              Aktivitas Pelanggan Terkini
            </p>
            <div className="space-y-2 text-xs text-zinc-600">
              {recentOrders.slice(0, 3).map((o) => (
                <p key={o.id} className="truncate">
                  <strong className="text-zinc-900">{o.customerName}</strong> memesan{' '}
                  <span className="font-mono">{o.orderNumber}</span> ({formatIDR(o.totalAmount)})
                </p>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
