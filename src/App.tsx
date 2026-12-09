import React from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastContainer } from './components/ToastContainer';
import { Navbar } from './components/customer/Navbar';
import { HomePage } from './components/customer/HomePage';
import { CatalogPage } from './components/customer/CatalogPage';
import { ProductDetailPage } from './components/customer/ProductDetailPage';
import { PromoPage } from './components/customer/PromoPage';
import { AuthPage } from './components/customer/AuthPage';
import { CartPage } from './components/customer/CartPage';
import { CheckoutPage } from './components/customer/CheckoutPage';
import { OrderTrackingPage } from './components/customer/OrderTrackingPage';
import { ProfilePage } from './components/customer/ProfilePage';
import { AdminDashboard } from './components/admin/AdminDashboard';

const BlanjuyRouter: React.FC = () => {
  const { mode, customerPage, toasts, dismissToast } = useStore();

  const renderCustomerPage = () => {
    switch (customerPage) {
      case 'home':
        return <HomePage />;
      case 'catalog':
        return <CatalogPage />;
      case 'product':
        return <ProductDetailPage />;
      case 'promo':
        return <PromoPage />;
      case 'auth':
        return <AuthPage />;
      case 'cart':
        return <CartPage />;
      case 'checkout':
        return <CheckoutPage />;
      case 'tracking':
        return <OrderTrackingPage />;
      case 'profile':
        return <ProfilePage />;
      default:
        return <HomePage />;
    }
  };

  return (
    <>
      {mode === 'admin' ? (
        <AdminDashboard />
      ) : (
        <div className="min-h-screen flex flex-col bg-white text-zinc-950">
          <Navbar />
          <main className="flex-1">{renderCustomerPage()}</main>
        </div>
      )}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
};

export function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <BlanjuyRouter />
      </StoreProvider>
    </ErrorBoundary>
  );
}

export default App;
