import React, { useState } from 'react';
import {
  BarChart3,
  Boxes,
  CloudUpload,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShoppingCart,
  Store,
  Tag,
  Users,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import type { AdminTab } from '../../types/ecommerce';
import { AdminOverview } from './AdminOverview';
import { AdminProducts } from './AdminProducts';
import { AdminCategories } from './AdminCategories';
import { AdminOrders } from './AdminOrders';
import {
  AdminCustomers,
  AdminInventory,
  AdminPromotions,
} from './AdminCustomersInventoryPromos';
import { AdminReports, AdminSettings } from './AdminReportsSettings';

const NAV_ITEMS: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Ringkasan', icon: LayoutDashboard },
  { id: 'products', label: 'Produk', icon: Package },
  { id: 'categories', label: 'Kategori', icon: FolderTree },
  { id: 'orders', label: 'Pesanan', icon: ShoppingCart },
  { id: 'customers', label: 'Pelanggan', icon: Users },
  { id: 'inventory', label: 'Inventori', icon: Boxes },
  { id: 'promotions', label: 'Promosi', icon: Tag },
  { id: 'reports', label: 'Laporan', icon: BarChart3 },
  { id: 'settings', label: 'Pengaturan', icon: Settings },
];

export const AdminDashboard: React.FC = () => {
  const {
    adminTab,
    setAdminTab,
    setMode,
    isAdmin,
    currentUser,
    firebaseUser,
    seedFirestoreFromDemo,
    logout,
    settings,
  } = useStore();

  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-zinc-200 rounded-2xl p-8 text-center">
          <h1 className="font-display text-xl font-bold text-zinc-950">Akses Terbatas</h1>
          <p className="text-sm text-zinc-600 mt-2 mb-6">
            Halaman Admin Dashboard hanya dapat diakses oleh akun Administrator yang berwenang.
          </p>
          <button
            type="button"
            onClick={() => setMode('customer')}
            className="px-5 py-2.5 bg-zinc-950 text-white text-sm font-semibold rounded-lg cursor-pointer"
          >
            Kembali ke Toko
          </button>
        </div>
      </div>
    );
  }

  const activeNav = NAV_ITEMS.find((i) => i.id === adminTab) || NAV_ITEMS[0];

  const renderContent = () => {
    switch (adminTab) {
      case 'overview':
        return <AdminOverview />;
      case 'products':
        return <AdminProducts />;
      case 'categories':
        return <AdminCategories />;
      case 'orders':
        return <AdminOrders />;
      case 'customers':
        return <AdminCustomers />;
      case 'inventory':
        return <AdminInventory />;
      case 'promotions':
        return <AdminPromotions />;
      case 'reports':
        return <AdminReports />;
      case 'settings':
        return <AdminSettings />;
      default:
        return <AdminOverview />;
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 bg-zinc-950 text-white shrink-0 sticky top-0 h-screen">
        <div className="h-16 px-6 flex items-center justify-between border-b border-zinc-800">
          <span className="font-display text-lg font-extrabold tracking-tight">
            {settings.storeName || 'BLANJUY'}
          </span>
          <span className="text-[11px] font-mono text-blue-400">ADMIN</span>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = adminTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setAdminTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-zinc-800 space-y-2">
          <button
            type="button"
            onClick={() => setMode('customer')}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
          >
            <Store className="w-3.5 h-3.5" />
            Lihat Toko Pelanggan
          </button>
          <button
            type="button"
            onClick={() => void logout()}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-zinc-400 hover:text-rose-400 text-xs font-medium rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-64 bg-zinc-950 text-white flex flex-col h-full z-10">
            <div className="h-16 px-5 flex items-center justify-between border-b border-zinc-800">
              <span className="font-display text-lg font-extrabold">BLANJUY</span>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setAdminTab(item.id);
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg cursor-pointer ${
                      adminTab === item.id
                        ? 'bg-blue-600 text-white'
                        : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-zinc-800">
              <button
                type="button"
                onClick={() => {
                  setMode('customer');
                  setSidebarOpen(false);
                }}
                className="w-full py-2 bg-zinc-900 text-xs font-semibold rounded-lg cursor-pointer"
              >
                Lihat Toko Pelanggan
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-zinc-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Menu Admin"
              className="lg:hidden p-2 -ml-2 text-zinc-700 hover:text-zinc-950 rounded-lg cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="truncate">
              <p className="text-xs text-zinc-400">Admin Dashboard / {activeNav.label}</p>
              <h1 className="font-display text-base sm:text-lg font-bold text-zinc-950 truncate">
                {activeNav.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {firebaseUser && (
              <button
                type="button"
                onClick={() => void seedFirestoreFromDemo()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <CloudUpload className="w-3.5 h-3.5 text-blue-600" />
                <span className="hidden sm:inline">Sinkronkan Katalog ke Firestore</span>
                <span className="sm:hidden">Sync Cloud</span>
              </button>
            )}
            <div className="text-right hidden sm:block">
              <p className="text-xs font-bold text-zinc-950">{currentUser?.name}</p>
              <p className="text-[11px] text-zinc-500">{currentUser?.email}</p>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {renderContent()}
        </main>
      </div>
    </div>
  );
};
