import type { OrderStatus, PaymentMethod, PaymentStatus } from '../types/ecommerce';

export function formatIDR(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function formatDateWIB(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDateTimeWIB(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '-';
  return (
    new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date) + ' WIB'
  );
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function generateId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function generateOrderNumber(): string {
  const now = new Date();
  const y = now.getFullYear().toString().slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `BLJ-${y}${m}${d}-${rand}`;
}

export function getEffectivePrice(price: number, discountPrice?: number): number {
  if (typeof discountPrice === 'number' && discountPrice > 0 && discountPrice < price) {
    return discountPrice;
  }
  return price;
}

export function getDiscountPercent(price: number, discountPrice?: number): number {
  if (typeof discountPrice === 'number' && discountPrice > 0 && discountPrice < price) {
    return Math.round(((price - discountPrice) / price) * 100);
  }
  return 0;
}

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; colorClass: string; stepIndex: number }
> = {
  pending_payment: {
    label: 'Menunggu Pembayaran',
    colorClass: 'text-amber-700 bg-amber-50 border-amber-200',
    stepIndex: 0,
  },
  processing: {
    label: 'Diproses',
    colorClass: 'text-blue-700 bg-blue-50 border-blue-200',
    stepIndex: 1,
  },
  packing: {
    label: 'Dikemas',
    colorClass: 'text-indigo-700 bg-indigo-50 border-indigo-200',
    stepIndex: 2,
  },
  shipped: {
    label: 'Dikirim',
    colorClass: 'text-sky-700 bg-sky-50 border-sky-200',
    stepIndex: 3,
  },
  completed: {
    label: 'Selesai',
    colorClass: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    stepIndex: 4,
  },
  cancelled: {
    label: 'Dibatalkan',
    colorClass: 'text-rose-700 bg-rose-50 border-rose-200',
    stepIndex: -1,
  },
};

export const PAYMENT_STATUS_META: Record<PaymentStatus, { label: string; colorClass: string }> = {
  pending: { label: 'Menunggu Verifikasi', colorClass: 'text-amber-700' },
  paid: { label: 'Lunas', colorClass: 'text-emerald-700' },
  failed: { label: 'Gagal', colorClass: 'text-rose-700' },
  refunded: { label: 'Dana Dikembalikan', colorClass: 'text-zinc-600' },
};

export const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  bank_transfer: 'Transfer Bank Manual',
  virtual_account: 'Virtual Account',
  ewallet: 'E-Wallet (GoPay / OVO / DANA)',
  qris: 'QRIS Instan',
  cod: 'Bayar di Tempat (COD)',
};

export async function hashPassword(password: string, salt?: string): Promise<string> {
  const actualSalt =
    salt ||
    Array.from(crypto.getRandomValues(new Uint8Array(16)))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: enc.encode(actualSalt),
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256,
  );
  const hashHex = Array.from(new Uint8Array(bits))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `${actualSalt}:${hashHex}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const [salt] = storedHash.split(':');
  if (!salt) return false;
  const computed = await hashPassword(password, salt);
  return computed === storedHash;
}

export function exportToCsv(filename: string, rows: Array<Record<string, string | number>>): void {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0]);
  const escape = (val: string | number) => {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csv = [
    headers.join(','),
    ...rows.map((row) => headers.map((h) => escape(row[h])).join(',')),
  ].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
