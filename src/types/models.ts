import { Timestamp } from 'firebase/firestore';

export type UserRole = 'reseller' | 'admin';

export type ProductCategory =
  | 'fashion'
  | 'cosmetics'
  | 'skincare'
  | 'jewelry'
  | 'bags'
  | 'electronics'
  | 'home'
  | 'leather'
  | 'accessories'
  | 'baby'
  | 'grocery'
  | 'sports'
  | 'gifts'
  | 'other';

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'shipped'
  | 'completed'
  | 'cancelled';

export type CustomerArea = 'inside_dhaka' | 'outside_dhaka';

export type WithdrawMethod = 'bkash' | 'nagad' | 'rocket';

export type WithdrawAccountType = 'personal' | 'agent';

export type WithdrawStatus = 'pending' | 'paid' | 'rejected';

export interface UserProfile {
  uid: string;
  resellerId: string;
  displayName: string;
  email: string;
  phone: string;
  whatsapp?: string;
  shopName: string;
  photoUrl?: string;
  role: UserRole;
  profitBalance: number;
  totalEarned: number;
  totalWithdrawn: number;
  ordersCount: number;
  isActive: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface StoreBanner {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  isActive: boolean;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ResellerNotice {
  id: string;
  title: string;
  message: string;
  imageUrl: string;
  isActive: boolean;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  description: string;
  imageUrl: string;
  imageUrls?: string[];
  productPrice: number;
  resellerPrice: number;
  stock: number;
  sku: string;
  isActive: boolean;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ResellerOrder {
  id: string;
  orderCode: string;
  resellerUid: string;
  resellerId: string;
  resellerName: string;
  productId: string;
  productName: string;
  productImageUrl: string;
  quantity: number;
  productPrice: number;
  resellerPrice: number;
  sellingPrice: number;
  deliveryCharge: number;
  totalCustomerAmount: number;
  expectedProfit: number;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  customerArea: CustomerArea;
  note: string;
  adminNote: string;
  status: OrderStatus;
  profitCredited: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface WithdrawalRequest {
  id: string;
  withdrawalCode: string;
  resellerUid: string;
  resellerId: string;
  resellerName: string;
  method: WithdrawMethod;
  accountNumber: string;
  accountType: WithdrawAccountType;
  amount: number;
  status: WithdrawStatus;
  trxId: string;
  adminNote: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

// Validation constants synchronized with firebase-blueprint.json & firestore.rules
export const FIELD_LIMITS = {
  NAME_MIN: 2,
  NAME_MAX: 120,
  DISPLAY_NAME_MAX: 80,
  SHOP_NAME_MAX: 80,
  PHONE_MAX: 20,
  DESCRIPTION_MAX: 800,
  IMAGE_URL_MAX: 150000,
  MAX_PRODUCT_IMAGES: 6,
  SKU_MIN: 2,
  SKU_MAX: 40,
  ADDRESS_MIN: 5,
  ADDRESS_MAX: 260,
  NOTE_MAX: 240,
  TRX_ID_MAX: 64,
  MIN_WITHDRAW: 400,
  MAX_WITHDRAW: 50000,
  MAX_QTY: 100,
  BANNER_TITLE_MAX: 100,
  BANNER_SUBTITLE_MAX: 200,
  NOTICE_TITLE_MAX: 120,
  NOTICE_MESSAGE_MAX: 800,
} as const;

export const BD_PHONE_REGEX = /^01[3-9][0-9]{8}$/;
export const MFS_ACCOUNT_REGEX = /^01[3-9][0-9]{8,9}$/;
export const ADMIN_EMAIL = 'masu41454@gmail.com';

export const DELIVERY_CHARGES: Record<CustomerArea, number> = {
  inside_dhaka: 70,
  outside_dhaka: 130,
};

export const CATEGORY_LABELS: Record<ProductCategory, string> = {
  fashion: 'ফ্যাশন ও পোশাক',
  cosmetics: 'কসমেটিক্স ও বিউটি',
  skincare: 'স্কিন ও পার্সোনাল কেয়ার',
  jewelry: 'জুয়েলারি ও ঘড়ি',
  bags: 'ব্যাগ ও জুতা',
  electronics: 'ইলেকট্রনিক্স',
  home: 'হোম ও কিচেন',
  leather: 'লেদার পণ্য',
  accessories: 'অ্যাক্সেসরিজ',
  baby: 'বেবি ও কিডস',
  grocery: 'গ্রোসারি ও অর্গানিক',
  sports: 'স্পোর্টস ও ফিটনেস',
  gifts: 'গিফট ও স্টেশনারি',
  other: 'অন্যান্য পণ্য',
};

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; colorClass: string }
> = {
  pending: { label: 'অপেক্ষমাণ', colorClass: 'text-amber-700' },
  confirmed: { label: 'নিশ্চিত', colorClass: 'text-sky-700' },
  shipped: { label: 'ডেলিভারি পথে', colorClass: 'text-indigo-700' },
  completed: { label: 'সম্পন্ন', colorClass: 'text-emerald-700' },
  cancelled: { label: 'বাতিল', colorClass: 'text-rose-700' },
};

export const WITHDRAW_STATUS_META: Record<
  WithdrawStatus,
  { label: string; colorClass: string }
> = {
  pending: { label: 'প্রক্রিয়াধীন', colorClass: 'text-amber-700' },
  paid: { label: 'পরিশোধিত', colorClass: 'text-emerald-700' },
  rejected: { label: 'প্রত্যাখ্যাত', colorClass: 'text-rose-700' },
};

export const MFS_METHODS: Record<
  WithdrawMethod,
  {
    id: WithdrawMethod;
    label: string;
    shortCode: string;
    brandHex: string;
    borderActiveClass: string;
    bgActiveClass: string;
    textHexClass: string;
    hint: string;
  }
> = {
  bkash: {
    id: 'bkash',
    label: 'বিকাশ',
    shortCode: 'bK',
    brandHex: '#D12053',
    borderActiveClass: 'border-[#D12053]',
    bgActiveClass: 'bg-[#FDF2F5]',
    textHexClass: 'text-[#D12053]',
    hint: '১১ ডিজিটের বিকাশ নম্বর',
  },
  nagad: {
    id: 'nagad',
    label: 'নগদ',
    shortCode: 'Ng',
    brandHex: '#ED1C24',
    borderActiveClass: 'border-[#ED1C24]',
    bgActiveClass: 'bg-[#FEF2F2]',
    textHexClass: 'text-[#ED1C24]',
    hint: '১১ ডিজিটের নগদ নম্বর',
  },
  rocket: {
    id: 'rocket',
    label: 'রকেট',
    shortCode: 'Rk',
    brandHex: '#8C3494',
    borderActiveClass: 'border-[#8C3494]',
    bgActiveClass: 'bg-[#FAF5FB]',
    textHexClass: 'text-[#8C3494]',
    hint: '১১ বা ১২ ডিজিটের রকেট নম্বর',
  },
};

export const BRAND_NAME = 'RIDÜ CHÕĪÇÊ';
export const BRAND_TAGLINE = 'Better Choice · Brighter Life';
export const BRAND_LOGO_URL = '/assets/aistudio/_20261228_211036_005a46f8.JPG';
export const SUPPORT_WHATSAPP = '01867926506';
export const SUPPORT_WHATSAPP_URL = 'https://wa.me/8801867926506';
export const SUPPORT_NOTE = 'কোনো সমস্যা হলে সরাসরি যোগাযোগ করুন';

export const HERO_BANNER_IMAGE =
  '/src/assets/images/hero_sowda_showcase_1798462694264.jpg';

export const PRESET_PRODUCT_IMAGES = [
  {
    label: 'লিনেন পাঞ্জাবি',
    url: '/src/assets/images/product_panjabi_linen_1798462694481.jpg',
  },
  {
    label: 'ওয়্যারলেস ইয়ারবাডস',
    url: '/src/assets/images/product_wireless_earbuds_1798462695217.jpg',
  },
  {
    label: 'লেদার ওয়ালেট',
    url: '/src/assets/images/product_leather_wallet_1798462694543.jpg',
  },
  {
    label: 'স্মার্ট ওয়াচ',
    url: '/src/assets/images/product_smart_watch_1798462695391.jpg',
  },
  {
    label: 'গুজনেক কেটল',
    url: '/src/assets/images/product_ceramic_kettle_1798462694869.jpg',
  },
];

export const SAMPLE_SEED_PRODUCTS: Array<
  Omit<Product, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>
> = [
  {
    name: 'প্রিমিয়াম কটন লিনেন পাঞ্জাবি',
    category: 'fashion',
    sku: 'SWD-PNJ-101',
    description:
      'অলিভ-স্লেট রঙের আরামদায়ক ও নিখুঁত সেলাইয়ের কটন লিনেন পাঞ্জাবি। উৎসব ও প্রতিদিনের ব্যবহারের জন্য উপযুক্ত। সাইজ: M, L, XL।',
    imageUrl: '/src/assets/images/product_panjabi_linen_1798462694481.jpg',
    productPrice: 2150,
    resellerPrice: 1650,
    stock: 48,
    isActive: true,
  },
  {
    name: 'ম্যাট ব্ল্যাক ওয়্যারলেস ইয়ারবাডস প্রো',
    category: 'electronics',
    sku: 'SWD-EBD-204',
    description:
      'হাই-ডেফিনেশন সাউন্ড, নয়েজ আইসোলেশন এবং এক চার্জে দীর্ঘ ২৪ ঘণ্টা ব্যাটারি ব্যাকআপসহ কম্প্যাক্ট চার্জিং কেস।',
    imageUrl: '/src/assets/images/product_wireless_earbuds_1798462695217.jpg',
    productPrice: 1850,
    resellerPrice: 1320,
    stock: 35,
    isActive: true,
  },
  {
    name: 'হ্যান্ডক্রাফটেড ফুল-গ্রেইন লেদার ওয়ালেট',
    category: 'leather',
    sku: 'SWD-WLT-309',
    description:
      'আসল স্যাডল-ব্রাউন লেদারে হাতে তৈরি মিনিমালিস্ট বাই-ফোল্ড মানিব্যাগ। ৬টি কার্ড স্লট এবং মজবুত হ্যান্ড-স্টিচিং।',
    imageUrl: '/src/assets/images/product_leather_wallet_1798462694543.jpg',
    productPrice: 1290,
    resellerPrice: 880,
    stock: 60,
    isActive: true,
  },
  {
    name: 'টাইটানিয়াম মিনিমালিস্ট স্মার্ট ওয়াচ',
    category: 'accessories',
    sku: 'SWD-WTC-412',
    description:
      'ব্রাশড ডার্ক টাইটানিয়াম বডি ও ওভেন স্ট্র্যাপযুক্ত রাউন্ড ডায়াল স্মার্ট ওয়াচ। কল নোটিফিকেশন, হার্ট রেট ও ওয়াটার রেজিস্ট্যান্ট।',
    imageUrl: '/src/assets/images/product_smart_watch_1798462695391.jpg',
    productPrice: 3450,
    resellerPrice: 2650,
    stock: 22,
    isActive: true,
  },
  {
    name: 'ম্যাট চারকোল ইলেকট্রিক গুজনেক কেটল',
    category: 'home',
    sku: 'SWD-KTL-518',
    description:
      'ওক উড হ্যান্ডেল ও নির্ভুল পানি ঢালার গুজনেক স্পাউটসহ ০.৮ লিটার আধুনিক কফি ও চা তৈরির ইলেকট্রিক কেটল।',
    imageUrl: '/src/assets/images/product_ceramic_kettle_1798462694869.jpg',
    productPrice: 2890,
    resellerPrice: 2190,
    stock: 19,
    isActive: true,
  },
];
