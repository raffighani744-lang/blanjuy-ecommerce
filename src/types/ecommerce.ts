export type UserRole = 'customer' | 'admin';
export type AccountStatus = 'active' | 'suspended';

export type OrderStatus =
  | 'pending_payment'
  | 'processing'
  | 'packing'
  | 'shipped'
  | 'completed'
  | 'cancelled';

export type PaymentMethod =
  | 'bank_transfer'
  | 'virtual_account'
  | 'ewallet'
  | 'qris'
  | 'cod';

export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export type ProductStatus = 'active' | 'draft' | 'archived';

export type InventoryChangeType = 'restock' | 'order_deduction' | 'adjustment' | 'return';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  status: AccountStatus;
  avatarUrl?: string;
  totalOrders: number;
  totalSpent: number;
  createdAt: string;
  updatedAt: string;
  authSource?: 'firebase' | 'local';
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  discountPrice?: number;
  categoryId: string;
  categoryName: string;
  sku: string;
  stock: number;
  status: ProductStatus;
  isFeatured: boolean;
  isFlashSale: boolean;
  isNewArrival: boolean;
  rating: number;
  reviewCount: number;
  soldCount: number;
  images: string[];
  specs: string[];
  visualKey: string;
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  productId: string;
  name: string;
  sku: string;
  price: number;
  originalPrice: number;
  quantity: number;
  imageUrl: string;
  visualKey: string;
  categoryName: string;
}

export interface Address {
  id: string;
  userId: string;
  label: string;
  recipientName: string;
  phone: string;
  street: string;
  city: string;
  province: string;
  postalCode: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OrderItem {
  id: string;
  orderId: string;
  userId: string;
  productId: string;
  productName: string;
  sku: string;
  price: number;
  quantity: number;
  subtotal: number;
  imageUrl: string;
  visualKey?: string;
  createdAt: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddressText: string;
  shippingMethod: string;
  shippingCost: number;
  subtotal: number;
  discountAmount: number;
  voucherCode?: string;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  trackingNumber?: string;
  notes?: string;
  items?: OrderItem[];
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  id: string;
  orderId: string;
  userId: string;
  method: PaymentMethod;
  provider: string;
  accountNumber: string;
  amount: number;
  status: PaymentStatus;
  isSimulated: boolean;
  paidAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  isPublished: boolean;
  createdAt: string;
}

export interface Voucher {
  id: string;
  code: string;
  title: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  minPurchase: number;
  maxDiscount?: number;
  usageLimit: number;
  usedCount: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryLog {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  changeType: InventoryChangeType;
  quantityDelta: number;
  previousStock: number;
  newStock: number;
  note: string;
  actorId: string;
  createdAt: string;
}

export interface ShippingOption {
  id: string;
  name: string;
  eta: string;
  cost: number;
  isEnabled: boolean;
}

export interface PaymentOptionConfig {
  id: PaymentMethod;
  label: string;
  description: string;
  providers: string[];
  isEnabled: boolean;
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  email: string;
  phone: string;
  address: string;
  logoUrl: string;
  shippingMethods: ShippingOption[];
  paymentMethods: PaymentOptionConfig[];
  updatedAt: string;
}

export type CustomerPage =
  | 'home'
  | 'catalog'
  | 'product'
  | 'promo'
  | 'cart'
  | 'checkout'
  | 'tracking'
  | 'profile'
  | 'auth';

export type AdminTab =
  | 'overview'
  | 'products'
  | 'categories'
  | 'orders'
  | 'customers'
  | 'inventory'
  | 'promotions'
  | 'reports'
  | 'settings';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}
