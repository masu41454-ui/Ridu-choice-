import { Timestamp } from 'firebase/firestore';

export function formatBDT(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `৳${safe.toLocaleString('en-US')}`;
}

export function formatDateTimeBn(
  ts: Timestamp | null | undefined
): string {
  if (!ts || typeof ts.toDate !== 'function') {
    return 'এখনই';
  }
  const date = ts.toDate();
  return date.toLocaleString('bn-BD', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function generateSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  const timePart = Date.now().toString(36).toUpperCase();
  return `${prefix}-${timePart}${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function generateResellerCode(uid: string): string {
  let hash = 0;
  for (let i = 0; i < uid.length; i += 1) {
    hash = (hash * 31 + uid.charCodeAt(i)) % 900000;
  }
  const num = (100000 + Math.abs(hash)).toString();
  return `SWD-${num}`;
}

export function generateOrderCode(): string {
  const digits = Math.floor(100000 + Math.random() * 899999);
  return `ORD-${digits}`;
}

export function generateWithdrawalCode(): string {
  const digits = Math.floor(100000 + Math.random() * 899999);
  return `WDR-${digits}`;
}
