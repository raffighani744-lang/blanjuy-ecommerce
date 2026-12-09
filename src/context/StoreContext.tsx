import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  generateId,
  generateOrderNumber,
  getEffectivePrice,
  hashPassword,
  slugify,
  verifyPassword,
} from '../lib/format';
import {
  SEED_ADDRESSES,
  SEED_CATEGORIES,
  SEED_CUSTOMERS,
  SEED_INVENTORY_LOGS,
  SEED_ORDERS,
  SEED_PAYMENTS,
  SEED_PRODUCTS,
  SEED_REVIEWS,
  SEED_STORE_SETTINGS,
  SEED_VOUCHERS,
} from '../data/seedData';
import type {
  Address,
  AdminTab,
  CartItem,
  Category,
  CustomerPage,
  InventoryChangeType,
  InventoryLog,
  Order,
  OrderItem,
  OrderStatus,
  Payment,
  PaymentMethod,
  PaymentStatus,
  Product,
  Review,
  StoreSettings,
  ToastMessage,
  UserProfile,
  Voucher,
} from '../types/ecommerce';

interface LocalUserRecord {
  profile: UserProfile;
  passwordHash: string;
}

interface LocalDbSnapshot {
  products: Product[];
  categories: Category[];
  orders: Order[];
  payments: Payment[];
  reviews: Review[];
  vouchers: Voucher[];
  inventoryLogs: InventoryLog[];
  customers: UserProfile[];
  addresses: Address[];
  settings: StoreSettings;
  localAccounts: LocalUserRecord[];
}

const STORAGE_DB_KEY = 'blanjuy_store_db_v1';
const STORAGE_CART_KEY = 'blanjuy_cart_v1';
const STORAGE_WISHLIST_KEY = 'blanjuy_wishlist_v1';
const STORAGE_LOCAL_SESSION_KEY = 'blanjuy_local_session_v1';

function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function getDefaultLocalDb(): LocalDbSnapshot {
  return {
    products: SEED_PRODUCTS,
    categories: SEED_CATEGORIES,
    orders: SEED_ORDERS,
    payments: SEED_PAYMENTS,
    reviews: SEED_REVIEWS,
    vouchers: SEED_VOUCHERS,
    inventoryLogs: SEED_INVENTORY_LOGS,
    customers: SEED_CUSTOMERS,
    addresses: SEED_ADDRESSES,
    settings: SEED_STORE_SETTINGS,
    localAccounts: [],
  };
}

function loadLocalDb(): LocalDbSnapshot {
  try {
    const raw = localStorage.getItem(STORAGE_DB_KEY);
    if (!raw) return getDefaultLocalDb();
    const parsed = JSON.parse(raw) as Partial<LocalDbSnapshot>;
    const def = getDefaultLocalDb();
    return {
      products: Array.isArray(parsed.products) && parsed.products.length > 0 ? parsed.products : def.products,
      categories: Array.isArray(parsed.categories) && parsed.categories.length > 0 ? parsed.categories : def.categories,
      orders: Array.isArray(parsed.orders) ? parsed.orders : def.orders,
      payments: Array.isArray(parsed.payments) ? parsed.payments : def.payments,
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : def.reviews,
      vouchers: Array.isArray(parsed.vouchers) ? parsed.vouchers : def.vouchers,
      inventoryLogs: Array.isArray(parsed.inventoryLogs) ? parsed.inventoryLogs : def.inventoryLogs,
      customers: Array.isArray(parsed.customers) ? parsed.customers : def.customers,
      addresses: Array.isArray(parsed.addresses) ? parsed.addresses : def.addresses,
      settings: parsed.settings || def.settings,
      localAccounts: Array.isArray(parsed.localAccounts) ? parsed.localAccounts : [],
    };
  } catch {
    return getDefaultLocalDb();
  }
}

interface CheckoutPayload {
  recipientName: string;
  phone: string;
  street: string;
  city: string;
  province: string;
  postalCode: string;
  shippingMethodId: string;
  paymentMethod: PaymentMethod;
  paymentProvider: string;
  notes?: string;
}

interface StoreContextValue {
  // Navigation & App Mode
  mode: 'customer' | 'admin';
  setMode: (mode: 'customer' | 'admin') => void;
  customerPage: CustomerPage;
  navigateCustomer: (page: CustomerPage, opts?: { productId?: string; categorySlug?: string; orderId?: string }) => void;
  adminTab: AdminTab;
  setAdminTab: (tab: AdminTab) => void;
  selectedProductId: string | null;
  selectedCategorySlug: string;
  setSelectedCategorySlug: (slug: string) => void;
  selectedOrderId: string | null;
  setSelectedOrderId: (id: string | null) => void;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;

  // Loading & Connectivity
  authReady: boolean;
  isLoadingData: boolean;
  isFirebaseSynced: boolean;

  // Auth & User
  firebaseUser: FirebaseUser | null;
  currentUser: UserProfile | null;
  isAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  registerWithEmail: (input: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }) => Promise<{ ok: boolean; message?: string; needsConsoleSetup?: boolean }>;
  loginWithEmail: (
    email: string,
    password: string,
  ) => Promise<{ ok: boolean; message?: string }>;
  loginDemoUser: (role: 'customer' | 'admin') => void;
  sendForgotPassword: (email: string) => Promise<{ ok: boolean; message: string }>;
  updateUserProfile: (input: { name: string; phone: string }) => Promise<void>;
  changeUserPassword: (newPassword: string) => Promise<{ ok: boolean; message: string }>;
  logout: () => Promise<void>;

  // Data collections
  products: Product[];
  categories: Category[];
  orders: Order[];
  payments: Payment[];
  reviews: Review[];
  vouchers: Voucher[];
  inventoryLogs: InventoryLog[];
  customers: UserProfile[];
  addresses: Address[];
  settings: StoreSettings;

  // Cart & Wishlist
  cart: CartItem[];
  appliedVoucherCode: string;
  wishlistIds: string[];
  addToCart: (product: Product, quantity?: number) => void;
  updateCartQty: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  applyVoucher: (code: string) => { ok: boolean; message: string };
  removeVoucher: () => void;
  toggleWishlist: (productId: string) => void;

  // Customer Transactions & Actions
  saveAddress: (addr: Omit<Address, 'id' | 'userId' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<void>;
  deleteAddress: (id: string) => Promise<void>;
  placeOrder: (payload: CheckoutPayload) => Promise<{ ok: boolean; order?: Order; message?: string }>;
  simulateConfirmPayment: (orderId: string) => Promise<void>;
  cancelCustomerOrder: (orderId: string) => Promise<void>;
  submitReview: (input: { productId: string; rating: number; comment: string }) => Promise<boolean>;

  // Admin Operations
  seedFirestoreFromDemo: () => Promise<void>;
  upsertProduct: (product: Omit<Product, 'createdAt' | 'updatedAt'>) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  upsertCategory: (cat: Omit<Category, 'createdAt' | 'updatedAt'>) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  updateOrderAdmin: (
    orderId: string,
    updates: { status?: OrderStatus; paymentStatus?: PaymentStatus; trackingNumber?: string },
  ) => Promise<void>;
  toggleCustomerStatus: (uid: string) => Promise<void>;
  adjustInventory: (input: {
    productId: string;
    changeType: InventoryChangeType;
    quantityDelta: number;
    note: string;
  }) => Promise<void>;
  upsertVoucher: (voucher: Omit<Voucher, 'createdAt' | 'updatedAt'>) => Promise<void>;
  deleteVoucher: (id: string) => Promise<void>;
  saveStoreSettings: (next: Omit<StoreSettings, 'updatedAt'>) => Promise<void>;

  // Toasts
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialDb = useMemo(() => loadLocalDb(), []);

  const [mode, setModeState] = useState<'customer' | 'admin'>('customer');
  const [customerPage, setCustomerPage] = useState<CustomerPage>('home');
  const [adminTab, setAdminTab] = useState<AdminTab>('overview');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string>('all');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [globalSearch, setGlobalSearch] = useState<string>('');

  const [authReady, setAuthReady] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [isFirebaseSynced, setIsFirebaseSynced] = useState(false);

  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_LOCAL_SESSION_KEY);
      return saved ? (JSON.parse(saved) as UserProfile) : null;
    } catch {
      return null;
    }
  });

  const [products, setProducts] = useState<Product[]>(initialDb.products);
  const [categories, setCategories] = useState<Category[]>(initialDb.categories);
  const [orders, setOrders] = useState<Order[]>(initialDb.orders);
  const [payments, setPayments] = useState<Payment[]>(initialDb.payments);
  const [reviews, setReviews] = useState<Review[]>(initialDb.reviews);
  const [vouchers, setVouchers] = useState<Voucher[]>(initialDb.vouchers);
  const [inventoryLogs, setInventoryLogs] = useState<InventoryLog[]>(initialDb.inventoryLogs);
  const [customers, setCustomers] = useState<UserProfile[]>(initialDb.customers);
  const [addresses, setAddresses] = useState<Address[]>(initialDb.addresses);
  const [settings, setSettings] = useState<StoreSettings>(initialDb.settings);
  const [localAccounts, setLocalAccounts] = useState<LocalUserRecord[]>(initialDb.localAccounts);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_CART_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [appliedVoucherCode, setAppliedVoucherCode] = useState<string>('');
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_WISHLIST_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = generateId('toast');
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const isAdmin = useMemo(() => {
    if (!currentUser) return false;
    return (
      currentUser.role === 'admin' ||
      (Boolean(firebaseUser?.emailVerified) &&
        firebaseUser?.email?.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase())
    );
  }, [currentUser, firebaseUser]);

  // Persist local DB snapshot safely
  useEffect(() => {
    try {
      const snapshot: LocalDbSnapshot = {
        products,
        categories,
        orders,
        payments,
        reviews,
        vouchers,
        inventoryLogs,
        customers,
        addresses,
        settings,
        localAccounts,
      };
      localStorage.setItem(STORAGE_DB_KEY, JSON.stringify(snapshot));
    } catch {
      // ignore storage quota errors
    }
  }, [
    products,
    categories,
    orders,
    payments,
    reviews,
    vouchers,
    inventoryLogs,
    customers,
    addresses,
    settings,
    localAccounts,
  ]);

  // Persist cart & wishlist in localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_WISHLIST_KEY, JSON.stringify(wishlistIds));
    } catch {
      // ignore
    }
  }, [wishlistIds]);

  // Sync cart to Firestore when authenticated via Firebase
  const syncCartToFirestore = useCallback(
    async (nextCart: CartItem[], nextVoucher: string) => {
      if (!firebaseUser || !firebaseUser.emailVerified) return;
      try {
        const ref = doc(db, 'carts', firebaseUser.uid);
        await setDoc(ref, {
          userId: firebaseUser.uid,
          items: nextCart.slice(0, 50),
          voucherCode: nextVoucher,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // fallback remains in localStorage
      }
    },
    [firebaseUser],
  );

  // Sync wishlist to Firestore when authenticated via Firebase
  const syncWishlistToFirestore = useCallback(
    async (nextIds: string[]) => {
      if (!firebaseUser || !firebaseUser.emailVerified) return;
      try {
        const ref = doc(db, 'wishlists', firebaseUser.uid);
        await setDoc(ref, {
          userId: firebaseUser.uid,
          productIds: nextIds.slice(0, 100),
          updatedAt: serverTimestamp(),
        });
      } catch {
        // fallback remains in localStorage
      }
    },
    [firebaseUser],
  );

  // Load public catalog & settings from Firestore on startup
  useEffect(() => {
    let active = true;
    async function loadPublicCatalog() {
      setIsLoadingData(true);
      try {
        const [catSnap, prodSnap, vchSnap, revSnap, setSnap] = await Promise.all([
          getDocs(query(collection(db, 'categories'), where('isActive', '==', true), limit(50))),
          getDocs(query(collection(db, 'products'), where('status', '==', 'active'), limit(100))),
          getDocs(query(collection(db, 'vouchers'), where('isActive', '==', true), limit(30))),
          getDocs(query(collection(db, 'reviews'), where('isPublished', '==', true), limit(100))),
          getDoc(doc(db, 'store_settings', 'main')),
        ]);

        if (!active) return;

        if (!catSnap.empty) {
          setCategories(
            catSnap.docs.map((d) => {
              const raw = d.data();
              return {
                ...raw,
                id: d.id,
                createdAt: tsToIso(raw.createdAt),
                updatedAt: tsToIso(raw.updatedAt),
              } as Category;
            }),
          );
          setIsFirebaseSynced(true);
        }

        if (!prodSnap.empty) {
          setProducts(
            prodSnap.docs.map((d) => {
              const raw = d.data();
              return {
                ...raw,
                id: d.id,
                createdAt: tsToIso(raw.createdAt),
                updatedAt: tsToIso(raw.updatedAt),
              } as Product;
            }),
          );
          setIsFirebaseSynced(true);
        }

        if (!vchSnap.empty) {
          setVouchers(
            vchSnap.docs.map((d) => {
              const raw = d.data();
              return {
                ...raw,
                id: d.id,
                createdAt: tsToIso(raw.createdAt),
                updatedAt: tsToIso(raw.updatedAt),
              } as Voucher;
            }),
          );
        }

        if (!revSnap.empty) {
          setReviews(
            revSnap.docs.map((d) => {
              const raw = d.data();
              return {
                ...raw,
                id: d.id,
                createdAt: tsToIso(raw.createdAt),
              } as Review;
            }),
          );
        }

        if (setSnap.exists()) {
          const raw = setSnap.data();
          setSettings({
            ...raw,
            updatedAt: tsToIso(raw.updatedAt),
          } as StoreSettings);
        }
      } catch {
        // Keep local seed data if Firestore is empty or offline
      } finally {
        if (active) setIsLoadingData(false);
      }
    }

    void loadPublicCatalog();
    return () => {
      active = false;
    };
  }, []);

  // Auth State Subscription & User Data Hydration
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);

      if (!fbUser) {
        setAuthReady(true);
        return;
      }

      try {
        const userRef = doc(db, 'users', fbUser.uid);
        const snap = await getDoc(userRef);
        const isBootAdmin =
          fbUser.emailVerified &&
          fbUser.email?.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase();

        let profile: UserProfile;
        if (snap.exists()) {
          const data = snap.data();
          profile = {
            uid: fbUser.uid,
            name: String(data.name || fbUser.displayName || 'Pelanggan BLANJUY'),
            email: String(data.email || fbUser.email || ''),
            phone: String(data.phone || ''),
            role: isBootAdmin ? 'admin' : ((data.role as 'customer' | 'admin') || 'customer'),
            status: (data.status as 'active' | 'suspended') || 'active',
            avatarUrl: data.avatarUrl || fbUser.photoURL || '',
            totalOrders: Number(data.totalOrders || 0),
            totalSpent: Number(data.totalSpent || 0),
            createdAt: tsToIso(data.createdAt),
            updatedAt: tsToIso(data.updatedAt),
            authSource: 'firebase',
          };
        } else {
          const safeName = (fbUser.displayName || fbUser.email?.split('@')[0] || 'Pelanggan BLANJUY').slice(0, 100);
          if (fbUser.emailVerified) {
            await setDoc(userRef, {
              uid: fbUser.uid,
              name: safeName,
              email: fbUser.email || '',
              phone: '',
              role: 'customer',
              status: 'active',
              avatarUrl: fbUser.photoURL || '',
              totalOrders: 0,
              totalSpent: 0,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          profile = {
            uid: fbUser.uid,
            name: safeName,
            email: fbUser.email || '',
            phone: '',
            role: isBootAdmin ? 'admin' : 'customer',
            status: 'active',
            avatarUrl: fbUser.photoURL || '',
            totalOrders: 0,
            totalSpent: 0,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            authSource: 'firebase',
          };
        }

        setCurrentUser(profile);
        localStorage.removeItem(STORAGE_LOCAL_SESSION_KEY);

        // Load user's Firestore cart, wishlist, addresses, orders
        if (fbUser.emailVerified) {
          const [cartSnap, wishSnap, addrSnap] = await Promise.all([
            getDoc(doc(db, 'carts', fbUser.uid)),
            getDoc(doc(db, 'wishlists', fbUser.uid)),
            getDocs(query(collection(db, 'addresses'), where('userId', '==', fbUser.uid), limit(20))),
          ]);

          if (cartSnap.exists()) {
            const fbItems = (cartSnap.data().items || []) as CartItem[];
            if (fbItems.length > 0) {
              setCart(fbItems);
            }
          }
          if (wishSnap.exists()) {
            const fbWish = (wishSnap.data().productIds || []) as string[];
            if (fbWish.length > 0) {
              setWishlistIds(fbWish);
            }
          }
          if (!addrSnap.empty) {
            const fbAddrs = addrSnap.docs.map((d) => ({
              ...d.data(),
              id: d.id,
              createdAt: tsToIso(d.data().createdAt),
              updatedAt: tsToIso(d.data().updatedAt),
            })) as Address[];
            setAddresses((prev) => {
              const others = prev.filter((a) => a.userId !== fbUser.uid);
              return [...fbAddrs, ...others];
            });
          }

          // Load orders (all if admin, own if customer)
          const ordersQuery =
            profile.role === 'admin'
              ? query(collection(db, 'orders'), limit(100))
              : query(collection(db, 'orders'), where('userId', '==', fbUser.uid), limit(50));

          const [ordSnap, itemSnap, paySnap] = await Promise.all([
            getDocs(ordersQuery),
            getDocs(
              profile.role === 'admin'
                ? query(collection(db, 'order_items'), limit(250))
                : query(collection(db, 'order_items'), where('userId', '==', fbUser.uid), limit(150)),
            ),
            getDocs(
              profile.role === 'admin'
                ? query(collection(db, 'payments'), limit(100))
                : query(collection(db, 'payments'), where('userId', '==', fbUser.uid), limit(50)),
            ),
          ]);

          if (!ordSnap.empty) {
            const itemsMap = new Map<string, OrderItem[]>();
            itemSnap.docs.forEach((d) => {
              const raw = d.data();
              const item = {
                ...raw,
                id: d.id,
                createdAt: tsToIso(raw.createdAt),
              } as OrderItem;
              const arr = itemsMap.get(item.orderId) || [];
              arr.push(item);
              itemsMap.set(item.orderId, arr);
            });

            const fbOrders = ordSnap.docs.map((d) => {
              const raw = d.data();
              return {
                ...raw,
                id: d.id,
                items: itemsMap.get(d.id) || [],
                createdAt: tsToIso(raw.createdAt),
                updatedAt: tsToIso(raw.updatedAt),
              } as Order;
            });
            setOrders((prev) => {
              const existingIds = new Set(fbOrders.map((o) => o.id));
              const localKeep = prev.filter((o) => !existingIds.has(o.id));
              return [...fbOrders, ...localKeep].sort(
                (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
              );
            });
          }

          if (!paySnap.empty) {
            const fbPays = paySnap.docs.map((d) => {
              const raw = d.data();
              return {
                ...raw,
                id: d.id,
                paidAt: raw.paidAt ? tsToIso(raw.paidAt) : undefined,
                createdAt: tsToIso(raw.createdAt),
                updatedAt: tsToIso(raw.updatedAt),
              } as Payment;
            });
            setPayments((prev) => {
              const ids = new Set(fbPays.map((p) => p.id));
              return [...fbPays, ...prev.filter((p) => !ids.has(p.id))];
            });
          }

          if (profile.role === 'admin') {
            const [usersSnap, logsSnap, allProdSnap, allCatSnap, allVchSnap] = await Promise.all([
              getDocs(query(collection(db, 'users'), limit(100))),
              getDocs(query(collection(db, 'inventory_logs'), limit(100))),
              getDocs(query(collection(db, 'products'), limit(100))),
              getDocs(query(collection(db, 'categories'), limit(50))),
              getDocs(query(collection(db, 'vouchers'), limit(50))),
            ]);
            if (!usersSnap.empty) {
              const fbUsers = usersSnap.docs.map((d) => ({
                ...d.data(),
                uid: d.id,
                createdAt: tsToIso(d.data().createdAt),
                updatedAt: tsToIso(d.data().updatedAt),
              })) as UserProfile[];
              setCustomers(fbUsers);
            }
            if (!logsSnap.empty) {
              setInventoryLogs(
                logsSnap.docs.map((d) => ({
                  ...d.data(),
                  id: d.id,
                  createdAt: tsToIso(d.data().createdAt),
                })) as InventoryLog[],
              );
            }
            if (!allProdSnap.empty) {
              setProducts(
                allProdSnap.docs.map((d) => ({
                  ...d.data(),
                  id: d.id,
                  createdAt: tsToIso(d.data().createdAt),
                  updatedAt: tsToIso(d.data().updatedAt),
                })) as Product[],
              );
            }
            if (!allCatSnap.empty) {
              setCategories(
                allCatSnap.docs.map((d) => ({
                  ...d.data(),
                  id: d.id,
                  createdAt: tsToIso(d.data().createdAt),
                  updatedAt: tsToIso(d.data().updatedAt),
                })) as Category[],
              );
            }
            if (!allVchSnap.empty) {
              setVouchers(
                allVchSnap.docs.map((d) => ({
                  ...d.data(),
                  id: d.id,
                  createdAt: tsToIso(d.data().createdAt),
                  updatedAt: tsToIso(d.data().updatedAt),
                })) as Voucher[],
              );
            }
          }
        }
      } catch (err) {
        console.error('Auth hydration error:', err);
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsub();
  }, []);

  // Navigation helpers
  const setMode = useCallback(
    (nextMode: 'customer' | 'admin') => {
      if (nextMode === 'admin' && !isAdmin) {
        pushToast({
          type: 'error',
          title: 'Akses Ditolak',
          description: 'Hanya akun Admin yang dapat mengakses Dashboard Admin BLANJUY.',
        });
        return;
      }
      setModeState(nextMode);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [isAdmin, pushToast],
  );

  const navigateCustomer = useCallback(
    (
      page: CustomerPage,
      opts?: { productId?: string; categorySlug?: string; orderId?: string },
    ) => {
      setModeState('customer');
      setCustomerPage(page);
      if (opts?.productId) setSelectedProductId(opts.productId);
      if (opts?.categorySlug !== undefined) setSelectedCategorySlug(opts.categorySlug);
      if (opts?.orderId) setSelectedOrderId(opts.orderId);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [],
  );

  // Auth Methods
  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      pushToast({
        type: 'success',
        title: 'Berhasil Masuk',
        description: 'Akun Google Anda telah terhubung dengan BLANJUY.',
      });
      setCustomerPage('home');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal masuk dengan Google.';
      pushToast({
        type: 'error',
        title: 'Login Google Gagal',
        description: msg,
      });
    }
  }, [pushToast]);

  const registerWithEmail = useCallback(
    async (input: { name: string; email: string; phone: string; password: string }) => {
      const email = input.email.trim().toLowerCase();
      const name = input.name.trim();
      const phone = input.phone.trim();

      try {
        const cred = await createUserWithEmailAndPassword(auth, email, input.password);
        await updateProfile(cred.user, { displayName: name });
        await setDoc(doc(db, 'users', cred.user.uid), {
          uid: cred.user.uid,
          name,
          email,
          phone,
          role: 'customer',
          status: 'active',
          avatarUrl: '',
          totalOrders: 0,
          totalSpent: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        pushToast({
          type: 'success',
          title: 'Registrasi Berhasil',
          description: `Selamat datang di BLANJUY, ${name}!`,
        });
        setCustomerPage('home');
        return { ok: true };
      } catch (err: unknown) {
        const code = (err as { code?: string })?.code || '';
        if (code === 'auth/operation-not-allowed' || code === 'auth/configuration-not-found') {
          // Email/Password not enabled in Firebase Console yet -> create hashed local account
          const exists = localAccounts.some((acc) => acc.profile.email === email);
          if (exists) {
            return { ok: false, message: 'Email sudah terdaftar pada akun lokal.' };
          }
          const passwordHash = await hashPassword(input.password);
          const nowIso = new Date().toISOString();
          const newProfile: UserProfile = {
            uid: generateId('usr'),
            name,
            email,
            phone,
            role: 'customer',
            status: 'active',
            totalOrders: 0,
            totalSpent: 0,
            createdAt: nowIso,
            updatedAt: nowIso,
            authSource: 'local',
          };
          setLocalAccounts((prev) => [...prev, { profile: newProfile, passwordHash }]);
          setCustomers((prev) => [newProfile, ...prev]);
          setCurrentUser(newProfile);
          localStorage.setItem(STORAGE_LOCAL_SESSION_KEY, JSON.stringify(newProfile));
          pushToast({
            type: 'success',
            title: 'Akun Demo Lokal Terdaftar',
            description:
              'Password di-hash aman secara lokal. Aktifkan Email/Password di Firebase Console untuk sinkronisasi cloud.',
          });
          setCustomerPage('home');
          return { ok: true, needsConsoleSetup: true };
        }
        if (code === 'auth/email-already-in-use') {
          return { ok: false, message: 'Email sudah terdaftar. Silakan login.' };
        }
        return {
          ok: false,
          message: err instanceof Error ? err.message : 'Registrasi gagal.',
        };
      }
    },
    [localAccounts, pushToast],
  );

  const loginWithEmail = useCallback(
    async (rawEmail: string, password: string) => {
      const email = rawEmail.trim().toLowerCase();

      // Check local hashed accounts first if present
      const localMatch = localAccounts.find((acc) => acc.profile.email === email);
      if (localMatch) {
        const valid = await verifyPassword(password, localMatch.passwordHash);
        if (valid) {
          if (localMatch.profile.status === 'suspended') {
            return { ok: false, message: 'Akun Anda sedang dinonaktifkan oleh admin.' };
          }
          setCurrentUser(localMatch.profile);
          localStorage.setItem(STORAGE_LOCAL_SESSION_KEY, JSON.stringify(localMatch.profile));
          pushToast({
            type: 'success',
            title: 'Berhasil Masuk',
            description: `Selamat datang kembali, ${localMatch.profile.name}.`,
          });
          setCustomerPage('home');
          return { ok: true };
        }
      }

      try {
        await signInWithEmailAndPassword(auth, email, password);
        pushToast({
          type: 'success',
          title: 'Berhasil Masuk',
          description: 'Selamat berbelanja di BLANJUY.',
        });
        setCustomerPage('home');
        return { ok: true };
      } catch (err: unknown) {
        const code = (err as { code?: string })?.code || '';
        if (code === 'auth/operation-not-allowed' || code === 'auth/configuration-not-found') {
          return {
            ok: false,
            message:
              'Provider Email/Password belum diaktifkan di Firebase Console. Gunakan Login Google atau Masuk Mode Demo di bawah.',
          };
        }
        return {
          ok: false,
          message: 'Email atau kata sandi tidak cocok.',
        };
      }
    },
    [localAccounts, pushToast],
  );

  const loginDemoUser = useCallback(
    (role: 'customer' | 'admin') => {
      const nowIso = new Date().toISOString();
      const demoProfile: UserProfile =
        role === 'admin'
          ? {
              uid: 'demo_admin_blanjuy',
              name: 'Raffi Ghani (Admin BLANJUY)',
              email: 'admin@blanjuy.id',
              phone: '0811-9000-2026',
              role: 'admin',
              status: 'active',
              totalOrders: 0,
              totalSpent: 0,
              createdAt: nowIso,
              updatedAt: nowIso,
              authSource: 'local',
            }
          : {
              uid: 'cust_nadia',
              name: 'Nadia Kusuma',
              email: 'nadia.kusuma@contoh.id',
              phone: '0812-8890-1122',
              role: 'customer',
              status: 'active',
              totalOrders: 4,
              totalSpent: 6480000,
              createdAt: '2026-09-14T09:00:00.000Z',
              updatedAt: nowIso,
              authSource: 'local',
            };

      setCurrentUser(demoProfile);
      localStorage.setItem(STORAGE_LOCAL_SESSION_KEY, JSON.stringify(demoProfile));
      pushToast({
        type: 'success',
        title: role === 'admin' ? 'Masuk sebagai Admin (Mode Demo)' : 'Masuk sebagai Pelanggan (Mode Demo)',
        description:
          role === 'admin'
            ? 'Anda dapat membuka Dashboard Admin penuh dari menu navigasi.'
            : 'Anda dapat mencoba keranjang, checkout, pelacakan pesanan, dan profil.',
      });
      if (role === 'admin') {
        setModeState('admin');
        setAdminTab('overview');
      } else {
        setModeState('customer');
        setCustomerPage('home');
      }
    },
    [pushToast],
  );

  const sendForgotPassword = useCallback(async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
      return {
        ok: true,
        message: 'Tautan atur ulang kata sandi telah dikirim ke email Anda.',
      };
    } catch {
      return {
        ok: true,
        message:
          'Permintaan reset kata sandi dicatat. Jika menggunakan Firebase Email/Password, pastikan fitur tersebut aktif di Firebase Console.',
      };
    }
  }, []);

  const updateUserProfile = useCallback(
    async (input: { name: string; phone: string }) => {
      if (!currentUser) return;
      const updated: UserProfile = {
        ...currentUser,
        name: input.name.trim(),
        phone: input.phone.trim(),
        updatedAt: new Date().toISOString(),
      };
      setCurrentUser(updated);
      if (currentUser.authSource === 'local') {
        localStorage.setItem(STORAGE_LOCAL_SESSION_KEY, JSON.stringify(updated));
        setLocalAccounts((prev) =>
          prev.map((a) => (a.profile.uid === updated.uid ? { ...a, profile: updated } : a)),
        );
      }
      setCustomers((prev) =>
        prev.map((c) => (c.uid === updated.uid ? { ...c, name: updated.name, phone: updated.phone } : c)),
      );

      if (firebaseUser && firebaseUser.emailVerified) {
        try {
          await updateProfile(firebaseUser, { displayName: updated.name });
          await updateDoc(doc(db, 'users', firebaseUser.uid), {
            name: updated.name,
            phone: updated.phone,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
        }
      }

      pushToast({ type: 'success', title: 'Profil Diperbarui' });
    },
    [currentUser, firebaseUser, pushToast],
  );

  const changeUserPassword = useCallback(
    async (newPassword: string) => {
      if (!currentUser) return { ok: false, message: 'Silakan login terlebih dahulu.' };
      if (currentUser.authSource === 'local') {
        const newHash = await hashPassword(newPassword);
        setLocalAccounts((prev) =>
          prev.map((a) =>
            a.profile.uid === currentUser.uid ? { ...a, passwordHash: newHash } : a,
          ),
        );
        pushToast({ type: 'success', title: 'Kata Sandi Lokal Diperbarui' });
        return { ok: true, message: 'Kata sandi akun lokal berhasil diperbarui.' };
      }

      if (firebaseUser) {
        try {
          await updatePassword(firebaseUser, newPassword);
          pushToast({ type: 'success', title: 'Kata Sandi Diperbarui' });
          return { ok: true, message: 'Kata sandi berhasil diperbarui.' };
        } catch {
          return {
            ok: false,
            message:
              'Perubahan kata sandi memerlukan login ulang terbaru (atau tidak berlaku untuk akun Google Sign-In).',
          };
        }
      }
      return { ok: false, message: 'Sesi tidak ditemukan.' };
    },
    [currentUser, firebaseUser, pushToast],
  );

  const logout = useCallback(async () => {
    try {
      if (firebaseUser) {
        await signOut(auth);
      }
    } catch {
      // ignore
    }
    setCurrentUser(null);
    localStorage.removeItem(STORAGE_LOCAL_SESSION_KEY);
    setModeState('customer');
    setCustomerPage('home');
    pushToast({ type: 'info', title: 'Anda telah keluar dari akun' });
  }, [firebaseUser, pushToast]);

  // Cart & Wishlist Actions
  const addToCart = useCallback(
    (product: Product, quantity = 1) => {
      if (product.stock <= 0) {
        pushToast({
          type: 'error',
          title: 'Stok Habis',
          description: `${product.name} sedang tidak tersedia.`,
        });
        return;
      }

      setCart((prev) => {
        const existing = prev.find((i) => i.productId === product.id);
        const effPrice = getEffectivePrice(product.price, product.discountPrice);
        let next: CartItem[];

        if (existing) {
          const newQty = Math.min(product.stock, existing.quantity + quantity);
          next = prev.map((i) =>
            i.productId === product.id ? { ...i, quantity: newQty, price: effPrice } : i,
          );
        } else {
          next = [
            ...prev,
            {
              productId: product.id,
              name: product.name,
              sku: product.sku,
              price: effPrice,
              originalPrice: product.price,
              quantity: Math.min(product.stock, quantity),
              imageUrl: product.images[0] || '',
              visualKey: product.visualKey,
              categoryName: product.categoryName,
            },
          ];
        }
        void syncCartToFirestore(next, appliedVoucherCode);
        return next;
      });

      pushToast({
        type: 'success',
        title: 'Ditambahkan ke Keranjang',
        description: `${product.name} (${quantity}x)`,
      });
    },
    [appliedVoucherCode, pushToast, syncCartToFirestore],
  );

  const updateCartQty = useCallback(
    (productId: string, quantity: number) => {
      const prod = products.find((p) => p.id === productId);
      const maxStock = prod ? prod.stock : 99;
      setCart((prev) => {
        const next =
          quantity <= 0
            ? prev.filter((i) => i.productId !== productId)
            : prev.map((i) =>
                i.productId === productId
                  ? { ...i, quantity: Math.min(maxStock, quantity) }
                  : i,
              );
        void syncCartToFirestore(next, appliedVoucherCode);
        return next;
      });
    },
    [appliedVoucherCode, products, syncCartToFirestore],
  );

  const removeFromCart = useCallback(
    (productId: string) => {
      setCart((prev) => {
        const next = prev.filter((i) => i.productId !== productId);
        void syncCartToFirestore(next, appliedVoucherCode);
        return next;
      });
    },
    [appliedVoucherCode, syncCartToFirestore],
  );

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedVoucherCode('');
    void syncCartToFirestore([], '');
  }, [syncCartToFirestore]);

  const applyVoucher = useCallback(
    (rawCode: string) => {
      const code = rawCode.trim().toUpperCase();
      const v = vouchers.find((item) => item.code.toUpperCase() === code && item.isActive);
      if (!v) {
        return { ok: false, message: 'Kode promo tidak ditemukan atau sudah tidak aktif.' };
      }
      if (v.usedCount >= v.usageLimit) {
        return { ok: false, message: 'Kuota penggunaan voucher telah habis.' };
      }
      const subtotal = cart.reduce((acc, i) => acc + i.price * i.quantity, 0);
      if (subtotal < v.minPurchase) {
        return {
          ok: false,
          message: `Minimal belanja Rp${v.minPurchase.toLocaleString('id-ID')} untuk memakai ${v.code}.`,
        };
      }
      setAppliedVoucherCode(v.code);
      void syncCartToFirestore(cart, v.code);
      return { ok: true, message: `Voucher ${v.code} berhasil diterapkan!` };
    },
    [cart, syncCartToFirestore, vouchers],
  );

  const removeVoucher = useCallback(() => {
    setAppliedVoucherCode('');
    void syncCartToFirestore(cart, '');
  }, [cart, syncCartToFirestore]);

  const toggleWishlist = useCallback(
    (productId: string) => {
      setWishlistIds((prev) => {
        const exists = prev.includes(productId);
        const next = exists ? prev.filter((id) => id !== productId) : [...prev, productId];
        void syncWishlistToFirestore(next);
        pushToast({
          type: 'info',
          title: exists ? 'Dihapus dari Wishlist' : 'Disimpan ke Wishlist',
        });
        return next;
      });
    },
    [pushToast, syncWishlistToFirestore],
  );

  // Addresses
  const saveAddress = useCallback(
    async (
      addr: Omit<Address, 'id' | 'userId' | 'createdAt' | 'updatedAt'> & { id?: string },
    ) => {
      if (!currentUser) return;
      const nowIso = new Date().toISOString();
      const id = addr.id || generateId('addr');
      const fullAddr: Address = {
        id,
        userId: currentUser.uid,
        label: addr.label,
        recipientName: addr.recipientName,
        phone: addr.phone,
        street: addr.street,
        city: addr.city,
        province: addr.province,
        postalCode: addr.postalCode,
        isDefault: addr.isDefault,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      setAddresses((prev) => {
        const mapped = addr.isDefault
          ? prev.map((a) => (a.userId === currentUser.uid ? { ...a, isDefault: false } : a))
          : prev;
        const exists = mapped.some((a) => a.id === id);
        return exists
          ? mapped.map((a) => (a.id === id ? fullAddr : a))
          : [fullAddr, ...mapped];
      });

      if (firebaseUser && firebaseUser.emailVerified) {
        try {
          if (addr.id) {
            await updateDoc(doc(db, 'addresses', id), {
              label: fullAddr.label,
              recipientName: fullAddr.recipientName,
              phone: fullAddr.phone,
              street: fullAddr.street,
              city: fullAddr.city,
              province: fullAddr.province,
              postalCode: fullAddr.postalCode,
              isDefault: fullAddr.isDefault,
              updatedAt: serverTimestamp(),
            });
          } else {
            await setDoc(doc(db, 'addresses', id), {
              id,
              userId: firebaseUser.uid,
              label: fullAddr.label,
              recipientName: fullAddr.recipientName,
              phone: fullAddr.phone,
              street: fullAddr.street,
              city: fullAddr.city,
              province: fullAddr.province,
              postalCode: fullAddr.postalCode,
              isDefault: fullAddr.isDefault,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `addresses/${id}`);
        }
      }
      pushToast({ type: 'success', title: 'Alamat Disimpan' });
    },
    [currentUser, firebaseUser, pushToast],
  );

  const deleteAddress = useCallback(
    async (id: string) => {
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      if (firebaseUser && firebaseUser.emailVerified) {
        try {
          await deleteDoc(doc(db, 'addresses', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `addresses/${id}`);
        }
      }
      pushToast({ type: 'info', title: 'Alamat Dihapus' });
    },
    [firebaseUser, pushToast],
  );

  // Place Order (with Stock Validation + Atomic Batch)
  const placeOrder = useCallback(
    async (payload: CheckoutPayload) => {
      if (!currentUser) {
        return { ok: false, message: 'Silakan masuk terlebih dahulu untuk melanjutkan checkout.' };
      }
      if (cart.length === 0) {
        return { ok: false, message: 'Keranjang belanja Anda kosong.' };
      }

      // Stock validation
      for (const item of cart) {
        const prod = products.find((p) => p.id === item.productId);
        if (!prod) {
          return { ok: false, message: `Produk ${item.name} tidak lagi tersedia.` };
        }
        if (prod.stock < item.quantity) {
          return {
            ok: false,
            message: `Stok ${prod.name} tersisa ${prod.stock} unit (Anda memilih ${item.quantity}).`,
          };
        }
      }

      const shipping = settings.shippingMethods.find((s) => s.id === payload.shippingMethodId) || settings.shippingMethods[0];
      const shippingCost = shipping ? shipping.cost : 18000;
      const subtotal = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);

      let discountAmount = 0;
      const voucher = appliedVoucherCode
        ? vouchers.find((v) => v.code.toUpperCase() === appliedVoucherCode.toUpperCase() && v.isActive)
        : undefined;
      if (voucher && subtotal >= voucher.minPurchase && voucher.usedCount < voucher.usageLimit) {
        if (voucher.discountType === 'percent') {
          discountAmount = Math.round((subtotal * voucher.discountValue) / 100);
          if (voucher.maxDiscount) {
            discountAmount = Math.min(discountAmount, voucher.maxDiscount);
          }
        } else {
          discountAmount = Math.min(subtotal, voucher.discountValue);
        }
      }

      const totalAmount = Math.max(0, subtotal - discountAmount + shippingCost);
      const nowIso = new Date().toISOString();
      const orderId = generateId('ord');
      const orderNumber = generateOrderNumber();
      const paymentId = generateId('pay');
      const isCod = payload.paymentMethod === 'cod';
      const initialOrderStatus: OrderStatus = isCod ? 'processing' : 'pending_payment';
      const shippingAddressText = `${payload.street}, ${payload.city}, ${payload.province} ${payload.postalCode}`;

      const orderItems: OrderItem[] = cart.map((c, idx) => ({
        id: `${orderId}_item_${idx + 1}`,
        orderId,
        userId: currentUser.uid,
        productId: c.productId,
        productName: c.name,
        sku: c.sku,
        price: c.price,
        quantity: c.quantity,
        subtotal: c.price * c.quantity,
        imageUrl: c.imageUrl,
        visualKey: c.visualKey,
        createdAt: nowIso,
      }));

      const newOrder: Order = {
        id: orderId,
        orderNumber,
        userId: currentUser.uid,
        customerName: payload.recipientName,
        customerEmail: currentUser.email,
        customerPhone: payload.phone,
        shippingAddressText,
        shippingMethod: shipping ? shipping.name : 'Reguler Nasional',
        shippingCost,
        subtotal,
        discountAmount,
        voucherCode: voucher ? voucher.code : undefined,
        totalAmount,
        paymentMethod: payload.paymentMethod,
        paymentStatus: 'pending',
        status: initialOrderStatus,
        notes: payload.notes || '',
        items: orderItems,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      const accountNumber =
        payload.paymentMethod === 'virtual_account'
          ? `8801${Math.floor(1000000000 + Math.random() * 8999999999)}`
          : payload.paymentMethod === 'bank_transfer'
            ? '5420-8819-0021 (PT BLANJUY Digital Niaga)'
            : payload.paymentMethod === 'qris'
              ? `QRIS-${orderNumber}`
              : payload.paymentMethod === 'ewallet'
                ? payload.phone
                : 'COD-KURIR';

      const newPayment: Payment = {
        id: paymentId,
        orderId,
        userId: currentUser.uid,
        method: payload.paymentMethod,
        provider: payload.paymentProvider,
        accountNumber,
        amount: totalAmount,
        status: 'pending',
        isSimulated: true,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      const newLogs: InventoryLog[] = [];

      // Persist to Firestore if authenticated & verified
      if (firebaseUser && firebaseUser.emailVerified) {
        try {
          const batch = writeBatch(db);
          const orderPayload: Record<string, unknown> = {
            id: orderId,
            orderNumber,
            userId: firebaseUser.uid,
            customerName: payload.recipientName,
            customerEmail: currentUser.email,
            customerPhone: payload.phone,
            shippingAddressText,
            shippingMethod: newOrder.shippingMethod,
            shippingCost,
            subtotal,
            discountAmount,
            totalAmount,
            paymentMethod: payload.paymentMethod,
            paymentStatus: 'pending',
            status: initialOrderStatus,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          if (voucher) orderPayload.voucherCode = voucher.code;
          if (payload.notes) orderPayload.notes = payload.notes;

          batch.set(doc(db, 'orders', orderId), orderPayload);

          for (const oi of orderItems) {
            batch.set(doc(db, 'order_items', oi.id), {
              id: oi.id,
              orderId,
              userId: firebaseUser.uid,
              productId: oi.productId,
              productName: oi.productName,
              sku: oi.sku,
              price: oi.price,
              quantity: oi.quantity,
              subtotal: oi.subtotal,
              imageUrl: oi.imageUrl,
              createdAt: serverTimestamp(),
            });
          }

          batch.set(doc(db, 'payments', paymentId), {
            id: paymentId,
            orderId,
            userId: firebaseUser.uid,
            method: payload.paymentMethod,
            provider: payload.paymentProvider,
            accountNumber,
            amount: totalAmount,
            status: 'pending',
            isSimulated: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          // Decrement stocks in Firestore only if the product document exists there
          for (const oi of orderItems) {
            const pSnap = await getDoc(doc(db, 'products', oi.productId));
            const prod = products.find((p) => p.id === oi.productId);
            if (pSnap.exists() && prod) {
              const prevStock = Number(pSnap.data().stock || prod.stock);
              const nextStock = Math.max(0, prevStock - oi.quantity);
              const nextSold = Number(pSnap.data().soldCount || prod.soldCount) + oi.quantity;
              batch.update(doc(db, 'products', oi.productId), {
                stock: nextStock,
                soldCount: nextSold,
                updatedAt: serverTimestamp(),
              });

              const logId = generateId('inv');
              const logObj: InventoryLog = {
                id: logId,
                productId: oi.productId,
                productName: oi.productName,
                sku: oi.sku,
                changeType: 'order_deduction',
                quantityDelta: -oi.quantity,
                previousStock: prevStock,
                newStock: nextStock,
                note: `Pesanan ${orderNumber}`,
                actorId: firebaseUser.uid,
                createdAt: nowIso,
              };
              newLogs.push(logObj);
              batch.set(doc(db, 'inventory_logs', logId), {
                ...logObj,
                createdAt: serverTimestamp(),
              });
            }
          }

          if (voucher) {
            const vSnap = await getDoc(doc(db, 'vouchers', voucher.id));
            if (vSnap.exists()) {
              batch.update(doc(db, 'vouchers', voucher.id), {
                usedCount: Number(vSnap.data().usedCount || 0) + 1,
                updatedAt: serverTimestamp(),
              });
            }
          }

          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `orders/${orderId}`);
        }
      }

      // Update local state immediately
      setProducts((prev) =>
        prev.map((p) => {
          const item = orderItems.find((oi) => oi.productId === p.id);
          if (!item) return p;
          const nextStock = Math.max(0, p.stock - item.quantity);
          if (newLogs.every((l) => l.productId !== p.id)) {
            newLogs.push({
              id: generateId('inv'),
              productId: p.id,
              productName: p.name,
              sku: p.sku,
              changeType: 'order_deduction',
              quantityDelta: -item.quantity,
              previousStock: p.stock,
              newStock: nextStock,
              note: `Pesanan ${orderNumber}`,
              actorId: currentUser.uid,
              createdAt: nowIso,
            });
          }
          return {
            ...p,
            stock: nextStock,
            soldCount: p.soldCount + item.quantity,
            updatedAt: nowIso,
          };
        }),
      );

      if (newLogs.length > 0) {
        setInventoryLogs((prev) => [...newLogs, ...prev]);
      }

      if (voucher) {
        setVouchers((prev) =>
          prev.map((v) =>
            v.id === voucher.id ? { ...v, usedCount: v.usedCount + 1, updatedAt: nowIso } : v,
          ),
        );
      }

      setOrders((prev) => [newOrder, ...prev]);
      setPayments((prev) => [newPayment, ...prev]);
      setCustomers((prev) => {
        const exists = prev.some((c) => c.uid === currentUser.uid);
        if (!exists) {
          return [
            {
              ...currentUser,
              totalOrders: 1,
              totalSpent: totalAmount,
            },
            ...prev,
          ];
        }
        return prev.map((c) =>
          c.uid === currentUser.uid
            ? {
                ...c,
                totalOrders: c.totalOrders + 1,
                totalSpent: c.totalSpent + totalAmount,
                updatedAt: nowIso,
              }
            : c,
        );
      });

      clearCart();
      setSelectedOrderId(orderId);

      pushToast({
        type: 'success',
        title: `Pesanan ${orderNumber} Dibuat`,
        description: isCod
          ? 'Pesanan COD Anda sedang diproses tim kami.'
          : 'Silakan selesaikan simulasi pembayaran pada halaman lacak pesanan.',
      });

      return { ok: true, order: newOrder };
    },
    [
      appliedVoucherCode,
      cart,
      clearCart,
      currentUser,
      firebaseUser,
      products,
      pushToast,
      settings.shippingMethods,
      vouchers,
    ],
  );

  // Customer simulated payment confirmation
  const simulateConfirmPayment = useCallback(
    async (orderId: string) => {
      const nowIso = new Date().toISOString();
      const targetOrder = orders.find((o) => o.id === orderId);
      const targetPayment = payments.find((p) => p.orderId === orderId);

      if (firebaseUser && firebaseUser.emailVerified && targetOrder) {
        try {
          const batch = writeBatch(db);
          batch.update(doc(db, 'orders', orderId), {
            status: 'processing',
            paymentStatus: 'paid',
            updatedAt: serverTimestamp(),
          });
          if (targetPayment) {
            batch.update(doc(db, 'payments', targetPayment.id), {
              status: 'paid',
              paidAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
        }
      }

      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? { ...o, status: 'processing', paymentStatus: 'paid', updatedAt: nowIso }
            : o,
        ),
      );
      setPayments((prev) =>
        prev.map((p) =>
          p.orderId === orderId
            ? { ...p, status: 'paid', paidAt: nowIso, updatedAt: nowIso }
            : p,
        ),
      );

      pushToast({
        type: 'success',
        title: 'Simulasi Pembayaran Berhasil',
        description: 'Status pesanan kini berubah menjadi Diproses.',
      });
    },
    [firebaseUser, orders, payments, pushToast],
  );

  const cancelCustomerOrder = useCallback(
    async (orderId: string) => {
      const nowIso = new Date().toISOString();
      const targetOrder = orders.find((o) => o.id === orderId);
      if (!targetOrder || targetOrder.status !== 'pending_payment') return;

      if (firebaseUser && firebaseUser.emailVerified) {
        try {
          await updateDoc(doc(db, 'orders', orderId), {
            status: 'cancelled',
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
        }
      }

      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId ? { ...o, status: 'cancelled', updatedAt: nowIso } : o,
        ),
      );

      pushToast({ type: 'info', title: 'Pesanan Dibatalkan' });
    },
    [firebaseUser, orders, pushToast],
  );

  const submitReview = useCallback(
    async (input: { productId: string; rating: number; comment: string }) => {
      if (!currentUser) {
        pushToast({
          type: 'error',
          title: 'Login Diperlukan',
          description: 'Silakan masuk terlebih dahulu untuk menulis ulasan produk.',
        });
        return false;
      }

      const id = generateId('rev');
      const nowIso = new Date().toISOString();
      const newRev: Review = {
        id,
        productId: input.productId,
        userId: currentUser.uid,
        userName: currentUser.name,
        rating: input.rating,
        comment: input.comment.trim(),
        isPublished: true,
        createdAt: nowIso,
      };

      if (firebaseUser && firebaseUser.emailVerified) {
        try {
          const pSnap = await getDoc(doc(db, 'products', input.productId));
          if (pSnap.exists()) {
            await setDoc(doc(db, 'reviews', id), {
              id,
              productId: input.productId,
              userId: firebaseUser.uid,
              userName: currentUser.name,
              rating: input.rating,
              comment: input.comment.trim(),
              isPublished: true,
              createdAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `reviews/${id}`);
        }
      }

      setReviews((prev) => [newRev, ...prev]);
      pushToast({ type: 'success', title: 'Ulasan Terkirim', description: 'Terima kasih atas ulasan Anda.' });
      return true;
    },
    [currentUser, firebaseUser, pushToast],
  );

  // Admin: Seed Firestore with initial sample catalog
  const seedFirestoreFromDemo = useCallback(async () => {
    if (!firebaseUser || !isAdmin) {
      pushToast({
        type: 'info',
        title: 'Data Contoh Sudah Aktif',
        description: 'Masuk dengan akun Admin Google untuk menyinkronkan data ke Cloud Firestore.',
      });
      return;
    }

    try {
      const batch = writeBatch(db);
      for (const cat of SEED_CATEGORIES) {
        batch.set(doc(db, 'categories', cat.id), {
          id: cat.id,
          name: cat.name,
          slug: cat.slug,
          description: cat.description,
          imageUrl: cat.imageUrl,
          isActive: cat.isActive,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const prod of SEED_PRODUCTS) {
        const pData: Record<string, unknown> = {
          id: prod.id,
          name: prod.name,
          slug: prod.slug,
          description: prod.description,
          price: prod.price,
          categoryId: prod.categoryId,
          categoryName: prod.categoryName,
          sku: prod.sku,
          stock: prod.stock,
          status: prod.status,
          isFeatured: prod.isFeatured,
          isFlashSale: prod.isFlashSale,
          isNewArrival: prod.isNewArrival,
          rating: prod.rating,
          reviewCount: prod.reviewCount,
          soldCount: prod.soldCount,
          images: prod.images,
          specs: prod.specs,
          visualKey: prod.visualKey,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (typeof prod.discountPrice === 'number') {
          pData.discountPrice = prod.discountPrice;
        }
        batch.set(doc(db, 'products', prod.id), pData);
      }
      for (const vch of SEED_VOUCHERS) {
        const vData: Record<string, unknown> = {
          id: vch.id,
          code: vch.code,
          title: vch.title,
          discountType: vch.discountType,
          discountValue: vch.discountValue,
          minPurchase: vch.minPurchase,
          usageLimit: vch.usageLimit,
          usedCount: vch.usedCount,
          startDate: vch.startDate,
          endDate: vch.endDate,
          isActive: vch.isActive,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (typeof vch.maxDiscount === 'number') {
          vData.maxDiscount = vch.maxDiscount;
        }
        batch.set(doc(db, 'vouchers', vch.id), vData);
      }
      batch.set(doc(db, 'store_settings', 'main'), {
        storeName: SEED_STORE_SETTINGS.storeName,
        tagline: SEED_STORE_SETTINGS.tagline,
        email: SEED_STORE_SETTINGS.email,
        phone: SEED_STORE_SETTINGS.phone,
        address: SEED_STORE_SETTINGS.address,
        logoUrl: SEED_STORE_SETTINGS.logoUrl,
        shippingMethods: SEED_STORE_SETTINGS.shippingMethods,
        paymentMethods: SEED_STORE_SETTINGS.paymentMethods,
        updatedAt: serverTimestamp(),
      });

      await batch.commit();
      setIsFirebaseSynced(true);
      pushToast({
        type: 'success',
        title: 'Database Cloud Firestore Disinkronkan',
        description: '24 produk, 6 kategori, 4 voucher, dan pengaturan toko tersimpan di Firestore.',
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'seed_batch');
    }
  }, [firebaseUser, isAdmin, pushToast]);

  // Admin: Product CRUD
  const upsertProduct = useCallback(
    async (prod: Omit<Product, 'createdAt' | 'updatedAt'>) => {
      const nowIso = new Date().toISOString();
      const existing = products.find((p) => p.id === prod.id);
      const nextProd: Product = {
        ...prod,
        slug: prod.slug || slugify(prod.name),
        createdAt: existing ? existing.createdAt : nowIso,
        updatedAt: nowIso,
      };

      if (firebaseUser && isAdmin) {
        try {
          const payload: Record<string, unknown> = {
            id: nextProd.id,
            name: nextProd.name,
            slug: nextProd.slug,
            description: nextProd.description,
            price: nextProd.price,
            categoryId: nextProd.categoryId,
            categoryName: nextProd.categoryName,
            sku: nextProd.sku,
            stock: nextProd.stock,
            status: nextProd.status,
            isFeatured: nextProd.isFeatured,
            isFlashSale: nextProd.isFlashSale,
            isNewArrival: nextProd.isNewArrival,
            rating: nextProd.rating,
            reviewCount: nextProd.reviewCount,
            soldCount: nextProd.soldCount,
            images: nextProd.images.slice(0, 6),
            specs: nextProd.specs.slice(0, 15),
            visualKey: nextProd.visualKey,
            updatedAt: serverTimestamp(),
          };
          if (typeof nextProd.discountPrice === 'number' && nextProd.discountPrice > 0) {
            payload.discountPrice = nextProd.discountPrice;
          }

          if (existing) {
            const snap = await getDoc(doc(db, 'products', nextProd.id));
            if (snap.exists()) {
              await setDoc(doc(db, 'products', nextProd.id), {
                ...payload,
                createdAt: snap.data().createdAt,
              });
            } else {
              await setDoc(doc(db, 'products', nextProd.id), {
                ...payload,
                createdAt: serverTimestamp(),
              });
            }
          } else {
            await setDoc(doc(db, 'products', nextProd.id), {
              ...payload,
              createdAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `products/${nextProd.id}`);
        }
      }

      setProducts((prev) =>
        existing
          ? prev.map((p) => (p.id === nextProd.id ? nextProd : p))
          : [nextProd, ...prev],
      );
      pushToast({
        type: 'success',
        title: existing ? 'Produk Diperbarui' : 'Produk Ditambahkan',
        description: nextProd.name,
      });
    },
    [firebaseUser, isAdmin, products, pushToast],
  );

  const deleteProduct = useCallback(
    async (id: string) => {
      if (firebaseUser && isAdmin) {
        try {
          await deleteDoc(doc(db, 'products', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `products/${id}`);
        }
      }
      setProducts((prev) => prev.filter((p) => p.id !== id));
      pushToast({ type: 'info', title: 'Produk Dihapus' });
    },
    [firebaseUser, isAdmin, pushToast],
  );

  // Admin: Category CRUD
  const upsertCategory = useCallback(
    async (cat: Omit<Category, 'createdAt' | 'updatedAt'>) => {
      const nowIso = new Date().toISOString();
      const existing = categories.find((c) => c.id === cat.id);
      const nextCat: Category = {
        ...cat,
        slug: cat.slug || slugify(cat.name),
        createdAt: existing ? existing.createdAt : nowIso,
        updatedAt: nowIso,
      };

      if (firebaseUser && isAdmin) {
        try {
          const snap = await getDoc(doc(db, 'categories', nextCat.id));
          await setDoc(doc(db, 'categories', nextCat.id), {
            id: nextCat.id,
            name: nextCat.name,
            slug: nextCat.slug,
            description: nextCat.description,
            imageUrl: nextCat.imageUrl,
            isActive: nextCat.isActive,
            createdAt: snap.exists() ? snap.data().createdAt : serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `categories/${nextCat.id}`);
        }
      }

      setCategories((prev) =>
        existing
          ? prev.map((c) => (c.id === nextCat.id ? nextCat : c))
          : [...prev, nextCat],
      );
      // Sync categoryName on linked products
      setProducts((prev) =>
        prev.map((p) =>
          p.categoryId === nextCat.id ? { ...p, categoryName: nextCat.name } : p,
        ),
      );
      pushToast({
        type: 'success',
        title: existing ? 'Kategori Diperbarui' : 'Kategori Ditambahkan',
      });
    },
    [categories, firebaseUser, isAdmin, pushToast],
  );

  const deleteCategory = useCallback(
    async (id: string) => {
      if (firebaseUser && isAdmin) {
        try {
          await deleteDoc(doc(db, 'categories', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `categories/${id}`);
        }
      }
      setCategories((prev) => prev.filter((c) => c.id !== id));
      pushToast({ type: 'info', title: 'Kategori Dihapus' });
    },
    [firebaseUser, isAdmin, pushToast],
  );

  // Admin: Order Management
  const updateOrderAdmin = useCallback(
    async (
      orderId: string,
      updates: { status?: OrderStatus; paymentStatus?: PaymentStatus; trackingNumber?: string },
    ) => {
      const nowIso = new Date().toISOString();
      const target = orders.find((o) => o.id === orderId);
      if (!target) return;

      if (firebaseUser && isAdmin) {
        try {
          const snap = await getDoc(doc(db, 'orders', orderId));
          if (snap.exists()) {
            const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
            if (updates.status) payload.status = updates.status;
            if (updates.paymentStatus) payload.paymentStatus = updates.paymentStatus;
            if (updates.trackingNumber !== undefined) payload.trackingNumber = updates.trackingNumber;
            await updateDoc(doc(db, 'orders', orderId), payload);
          }
          const pay = payments.find((p) => p.orderId === orderId);
          if (pay && updates.paymentStatus) {
            const paySnap = await getDoc(doc(db, 'payments', pay.id));
            if (paySnap.exists()) {
              await updateDoc(doc(db, 'payments', pay.id), {
                status: updates.paymentStatus,
                ...(updates.paymentStatus === 'paid' ? { paidAt: serverTimestamp() } : {}),
                updatedAt: serverTimestamp(),
              });
            }
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
        }
      }

      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                ...(updates.status ? { status: updates.status } : {}),
                ...(updates.paymentStatus ? { paymentStatus: updates.paymentStatus } : {}),
                ...(updates.trackingNumber !== undefined
                  ? { trackingNumber: updates.trackingNumber }
                  : {}),
                updatedAt: nowIso,
              }
            : o,
        ),
      );
      if (updates.paymentStatus) {
        setPayments((prev) =>
          prev.map((p) =>
            p.orderId === orderId
              ? {
                  ...p,
                  status: updates.paymentStatus!,
                  paidAt: updates.paymentStatus === 'paid' ? nowIso : p.paidAt,
                  updatedAt: nowIso,
                }
              : p,
          ),
        );
      }

      pushToast({ type: 'success', title: `Pesanan ${target.orderNumber} Diperbarui` });
    },
    [firebaseUser, isAdmin, orders, payments, pushToast],
  );

  // Admin: Customer Status
  const toggleCustomerStatus = useCallback(
    async (uid: string) => {
      const target = customers.find((c) => c.uid === uid);
      if (!target) return;
      const nextStatus = target.status === 'active' ? 'suspended' : 'active';
      const nowIso = new Date().toISOString();

      if (firebaseUser && isAdmin) {
        try {
          const snap = await getDoc(doc(db, 'users', uid));
          if (snap.exists()) {
            await updateDoc(doc(db, 'users', uid), {
              status: nextStatus,
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
        }
      }

      setCustomers((prev) =>
        prev.map((c) =>
          c.uid === uid ? { ...c, status: nextStatus, updatedAt: nowIso } : c,
        ),
      );
      pushToast({
        type: 'info',
        title: nextStatus === 'active' ? 'Akun Diaktifkan' : 'Akun Dinonaktifkan',
        description: target.name,
      });
    },
    [customers, firebaseUser, isAdmin, pushToast],
  );

  // Admin: Inventory Adjustment
  const adjustInventory = useCallback(
    async (input: {
      productId: string;
      changeType: InventoryChangeType;
      quantityDelta: number;
      note: string;
    }) => {
      const prod = products.find((p) => p.id === input.productId);
      if (!prod) return;
      const nowIso = new Date().toISOString();
      const newStock = Math.max(0, prod.stock + input.quantityDelta);
      const logId = generateId('inv');

      const logEntry: InventoryLog = {
        id: logId,
        productId: prod.id,
        productName: prod.name,
        sku: prod.sku,
        changeType: input.changeType,
        quantityDelta: input.quantityDelta,
        previousStock: prod.stock,
        newStock,
        note: input.note.trim() || 'Penyesuaian stok admin',
        actorId: currentUser?.uid || 'admin',
        createdAt: nowIso,
      };

      if (firebaseUser && isAdmin) {
        try {
          const batch = writeBatch(db);
          const pSnap = await getDoc(doc(db, 'products', prod.id));
          if (pSnap.exists()) {
            batch.update(doc(db, 'products', prod.id), {
              stock: newStock,
              updatedAt: serverTimestamp(),
            });
          }
          batch.set(doc(db, 'inventory_logs', logId), {
            ...logEntry,
            createdAt: serverTimestamp(),
          });
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `inventory_logs/${logId}`);
        }
      }

      setProducts((prev) =>
        prev.map((p) =>
          p.id === prod.id ? { ...p, stock: newStock, updatedAt: nowIso } : p,
        ),
      );
      setInventoryLogs((prev) => [logEntry, ...prev]);
      pushToast({
        type: 'success',
        title: 'Stok Diperbarui',
        description: `${prod.name}: ${prod.stock} → ${newStock} unit`,
      });
    },
    [currentUser?.uid, firebaseUser, isAdmin, products, pushToast],
  );

  // Admin: Vouchers CRUD
  const upsertVoucher = useCallback(
    async (vch: Omit<Voucher, 'createdAt' | 'updatedAt'>) => {
      const nowIso = new Date().toISOString();
      const existing = vouchers.find((v) => v.id === vch.id);
      const nextVoucher: Voucher = {
        ...vch,
        code: vch.code.trim().toUpperCase(),
        createdAt: existing ? existing.createdAt : nowIso,
        updatedAt: nowIso,
      };

      if (firebaseUser && isAdmin) {
        try {
          const snap = await getDoc(doc(db, 'vouchers', nextVoucher.id));
          const payload: Record<string, unknown> = {
            id: nextVoucher.id,
            code: nextVoucher.code,
            title: nextVoucher.title,
            discountType: nextVoucher.discountType,
            discountValue: nextVoucher.discountValue,
            minPurchase: nextVoucher.minPurchase,
            usageLimit: nextVoucher.usageLimit,
            usedCount: nextVoucher.usedCount,
            startDate: nextVoucher.startDate,
            endDate: nextVoucher.endDate,
            isActive: nextVoucher.isActive,
            createdAt: snap.exists() ? snap.data().createdAt : serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          if (typeof nextVoucher.maxDiscount === 'number' && nextVoucher.maxDiscount > 0) {
            payload.maxDiscount = nextVoucher.maxDiscount;
          }
          await setDoc(doc(db, 'vouchers', nextVoucher.id), payload);
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `vouchers/${nextVoucher.id}`);
        }
      }

      setVouchers((prev) =>
        existing
          ? prev.map((v) => (v.id === nextVoucher.id ? nextVoucher : v))
          : [nextVoucher, ...prev],
      );
      pushToast({
        type: 'success',
        title: existing ? 'Voucher Diperbarui' : 'Voucher Dibuat',
        description: nextVoucher.code,
      });
    },
    [firebaseUser, isAdmin, pushToast, vouchers],
  );

  const deleteVoucher = useCallback(
    async (id: string) => {
      if (firebaseUser && isAdmin) {
        try {
          await deleteDoc(doc(db, 'vouchers', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `vouchers/${id}`);
        }
      }
      setVouchers((prev) => prev.filter((v) => v.id !== id));
      pushToast({ type: 'info', title: 'Voucher Dihapus' });
    },
    [firebaseUser, isAdmin, pushToast],
  );

  // Admin: Store Settings
  const saveStoreSettings = useCallback(
    async (next: Omit<StoreSettings, 'updatedAt'>) => {
      const nowIso = new Date().toISOString();
      const updated: StoreSettings = { ...next, updatedAt: nowIso };
      if (firebaseUser && isAdmin) {
        try {
          await setDoc(doc(db, 'store_settings', 'main'), {
            ...next,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, 'store_settings/main');
        }
      }
      setSettings(updated);
      pushToast({ type: 'success', title: 'Pengaturan Toko Disimpan' });
    },
    [firebaseUser, isAdmin, pushToast],
  );

  const value: StoreContextValue = {
    mode,
    setMode,
    customerPage,
    navigateCustomer,
    adminTab,
    setAdminTab,
    selectedProductId,
    selectedCategorySlug,
    setSelectedCategorySlug,
    selectedOrderId,
    setSelectedOrderId,
    globalSearch,
    setGlobalSearch,
    authReady,
    isLoadingData,
    isFirebaseSynced,
    firebaseUser,
    currentUser,
    isAdmin,
    signInWithGoogle,
    registerWithEmail,
    loginWithEmail,
    loginDemoUser,
    sendForgotPassword,
    updateUserProfile,
    changeUserPassword,
    logout,
    products,
    categories,
    orders,
    payments,
    reviews,
    vouchers,
    inventoryLogs,
    customers,
    addresses,
    settings,
    cart,
    appliedVoucherCode,
    wishlistIds,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    applyVoucher,
    removeVoucher,
    toggleWishlist,
    saveAddress,
    deleteAddress,
    placeOrder,
    simulateConfirmPayment,
    cancelCustomerOrder,
    submitReview,
    seedFirestoreFromDemo,
    upsertProduct,
    deleteProduct,
    upsertCategory,
    deleteCategory,
    updateOrderAdmin,
    toggleCustomerStatus,
    adjustInventory,
    upsertVoucher,
    deleteVoucher,
    saveStoreSettings,
    toasts,
    pushToast,
    dismissToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}
