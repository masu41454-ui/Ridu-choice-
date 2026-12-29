import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  ADMIN_EMAIL,
  CustomerArea,
  DELIVERY_CHARGES,
  FIELD_LIMITS,
  OrderStatus,
  Product,
  ProductCategory,
  ResellerNotice,
  ResellerOrder,
  SAMPLE_SEED_PRODUCTS,
  StoreBanner,
  UserProfile,
  WithdrawAccountType,
  WithdrawMethod,
  WithdrawalRequest,
} from '../types/models';
import {
  generateOrderCode,
  generateResellerCode,
  generateSafeId,
  generateWithdrawalCode,
} from './format';

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  try {
    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);

    if (snap.exists()) {
      return snap.data() as UserProfile;
    }

    const isAdminUser =
      user.emailVerified &&
      user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();

    const safeName = (user.displayName || user.email?.split('@')[0] || 'রিসেলার')
      .trim()
      .slice(0, FIELD_LIMITS.DISPLAY_NAME_MAX);

    const safePhoto =
      user.photoURL && user.photoURL.startsWith('https://')
        ? user.photoURL.slice(0, FIELD_LIMITS.IMAGE_URL_MAX)
        : '';

    const profileData = {
      uid: user.uid,
      resellerId: generateResellerCode(user.uid),
      displayName: safeName,
      email: (user.email || '').slice(0, 160),
      phone: '',
      whatsapp: '',
      shopName: '',
      photoUrl: safePhoto,
      role: isAdminUser ? ('admin' as const) : ('reseller' as const),
      profitBalance: 0,
      totalEarned: 0,
      totalWithdrawn: 0,
      ordersCount: 0,
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(userRef, profileData);
    const createdSnap = await getDoc(userRef);
    return createdSnap.data() as UserProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function getUserProfileByUid(
  uid: string
): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as UserProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function updateUserProfileInfo(
  uid: string,
  payload: {
    displayName: string;
    phone: string;
    whatsapp: string;
    shopName: string;
    photoUrl: string;
  }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: payload.displayName.trim().slice(0, FIELD_LIMITS.DISPLAY_NAME_MAX),
      phone: payload.phone.trim().slice(0, FIELD_LIMITS.PHONE_MAX),
      whatsapp: payload.whatsapp.trim().slice(0, FIELD_LIMITS.PHONE_MAX),
      shopName: payload.shopName.trim().slice(0, FIELD_LIMITS.SHOP_NAME_MAX),
      photoUrl: payload.photoUrl.trim().slice(0, FIELD_LIMITS.IMAGE_URL_MAX),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchProducts(onlyActive = true): Promise<Product[]> {
  const path = 'products';
  try {
    const q = onlyActive
      ? query(
          collection(db, path),
          where('isActive', '==', true),
          limit(100)
        )
      : query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));

    const snap = await getDocs(q);
    const items = snap.docs.map((d) => d.data() as Product);
    return items.sort((a, b) => {
      const aTime = a.createdAt?.toMillis?.() ?? 0;
      const bTime = b.createdAt?.toMillis?.() ?? 0;
      return bTime - aTime;
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface SaveProductInput {
  id?: string;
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
}

export async function saveProductByAdmin(
  adminUid: string,
  input: SaveProductInput
): Promise<string> {
  const productId = input.id || generateSafeId('prd');
  const path = `products/${productId}`;
  const productPrice = Math.round(input.productPrice);
  const resellerPrice = Math.round(input.resellerPrice);
  const stock = Math.max(0, Math.round(input.stock));
  const cleanUrls = (
    input.imageUrls && input.imageUrls.length > 0
      ? input.imageUrls
      : input.imageUrl
      ? [input.imageUrl]
      : []
  )
    .map((url) => url.trim().slice(0, FIELD_LIMITS.IMAGE_URL_MAX))
    .filter(Boolean)
    .slice(0, FIELD_LIMITS.MAX_PRODUCT_IMAGES);
  const primaryImageUrl =
    cleanUrls[0] || input.imageUrl.trim().slice(0, FIELD_LIMITS.IMAGE_URL_MAX);

  try {
    const ref = doc(db, 'products', productId);
    if (input.id) {
      await updateDoc(ref, {
        name: input.name.trim().slice(0, FIELD_LIMITS.NAME_MAX),
        category: input.category,
        description: input.description.trim().slice(0, FIELD_LIMITS.DESCRIPTION_MAX),
        imageUrl: primaryImageUrl,
        imageUrls: cleanUrls,
        productPrice,
        resellerPrice,
        stock,
        sku: input.sku.trim().slice(0, FIELD_LIMITS.SKU_MAX),
        isActive: input.isActive,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: productId,
        name: input.name.trim().slice(0, FIELD_LIMITS.NAME_MAX),
        category: input.category,
        description: input.description.trim().slice(0, FIELD_LIMITS.DESCRIPTION_MAX),
        imageUrl: primaryImageUrl,
        imageUrls: cleanUrls,
        productPrice,
        resellerPrice,
        stock,
        sku: input.sku.trim().slice(0, FIELD_LIMITS.SKU_MAX),
        isActive: input.isActive,
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return productId;
  } catch (error) {
    handleFirestoreError(
      error,
      input.id ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function deleteProductByAdmin(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedSampleProductsByAdmin(
  adminUid: string
): Promise<number> {
  const path = 'products';
  try {
    const batch = writeBatch(db);
    for (const item of SAMPLE_SEED_PRODUCTS) {
      const id = `seed-${item.sku.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
      const ref = doc(db, 'products', id);
      batch.set(ref, {
        ...item,
        imageUrls: item.imageUrl ? [item.imageUrl] : [],
        id,
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return SAMPLE_SEED_PRODUCTS.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface PlaceOrderInput {
  reseller: UserProfile;
  productId: string;
  quantity: number;
  sellingPrice: number;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  customerArea: CustomerArea;
  note: string;
}

export async function placeResellerOrder(
  input: PlaceOrderInput
): Promise<string> {
  const orderId = generateSafeId('ord');
  const orderPath = `orders/${orderId}`;
  const qty = Math.round(input.quantity);
  const sellingPrice = Math.round(input.sellingPrice);
  const deliveryCharge = DELIVERY_CHARGES[input.customerArea];

  try {
    await runTransaction(db, async (tx) => {
      const productRef = doc(db, 'products', input.productId);
      const userRef = doc(db, 'users', input.reseller.uid);
      const orderRef = doc(db, 'orders', orderId);

      const [productSnap, userSnap] = await Promise.all([
        tx.get(productRef),
        tx.get(userRef),
      ]);

      if (!productSnap.exists()) {
        throw new Error('পণ্যটি খুঁজে পাওয়া যায়নি।');
      }
      if (!userSnap.exists()) {
        throw new Error('রিসেলার প্রোফাইল পাওয়া যায়নি।');
      }

      const product = productSnap.data() as Product;
      const user = userSnap.data() as UserProfile;

      if (!user.isActive) {
        throw new Error('আপনার রিসেলার অ্যাকাউন্টটি সাময়িকভাবে বন্ধ আছে।');
      }
      if (!product.isActive) {
        throw new Error('এই পণ্যটি বর্তমানে অর্ডারের জন্য বন্ধ রয়েছে।');
      }
      if (sellingPrice < product.resellerPrice) {
        throw new Error(
          `বিক্রয় মূল্য রিসেলার প্রাইস (৳${product.resellerPrice}) এর কম হতে পারবে না।`
        );
      }

      const expectedProfit = (sellingPrice - product.resellerPrice) * qty;
      const totalCustomerAmount = sellingPrice * qty + deliveryCharge;

      tx.set(orderRef, {
        id: orderId,
        orderCode: generateOrderCode(),
        resellerUid: user.uid,
        resellerId: user.resellerId,
        resellerName: user.displayName.slice(0, FIELD_LIMITS.DISPLAY_NAME_MAX),
        productId: product.id,
        productName: product.name.slice(0, FIELD_LIMITS.NAME_MAX),
        productImageUrl: product.imageUrl.slice(0, FIELD_LIMITS.IMAGE_URL_MAX),
        quantity: qty,
        productPrice: product.productPrice,
        resellerPrice: product.resellerPrice,
        sellingPrice,
        deliveryCharge,
        totalCustomerAmount,
        expectedProfit,
        customerName: input.customerName.trim().slice(0, FIELD_LIMITS.DISPLAY_NAME_MAX),
        customerPhone: input.customerPhone.trim(),
        customerAddress: input.customerAddress.trim().slice(0, FIELD_LIMITS.ADDRESS_MAX),
        customerArea: input.customerArea,
        note: input.note.trim().slice(0, FIELD_LIMITS.NOTE_MAX),
        adminNote: '',
        status: 'pending' as OrderStatus,
        profitCredited: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      tx.update(userRef, {
        ordersCount: (user.ordersCount || 0) + 1,
        updatedAt: serverTimestamp(),
      });
    });

    return orderId;
  } catch (error) {
    if (error instanceof Error && /[\u0980-\u09FF]/.test(error.message)) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, orderPath);
  }
}

export async function fetchResellerOrders(
  resellerUid: string
): Promise<ResellerOrder[]> {
  const path = 'orders';
  try {
    const q = query(
      collection(db, path),
      where('resellerUid', '==', resellerUid),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as ResellerOrder)
      .sort(
        (a, b) =>
          (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)
      );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllOrdersForAdmin(): Promise<ResellerOrder[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), limit(150));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as ResellerOrder)
      .sort(
        (a, b) =>
          (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)
      );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function cancelPendingOrderByReseller(
  orderId: string
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateOrderStatusByAdmin(
  orderId: string,
  newStatus: OrderStatus,
  adminNote: string
): Promise<{ profitJustCredited: boolean; creditedAmount: number }> {
  const path = `orders/${orderId}`;
  let profitJustCredited = false;
  let creditedAmount = 0;

  try {
    await runTransaction(db, async (tx) => {
      const orderRef = doc(db, 'orders', orderId);
      const orderSnap = await tx.get(orderRef);
      if (!orderSnap.exists()) {
        throw new Error('অর্ডারটি পাওয়া যায়নি।');
      }

      const order = orderSnap.data() as ResellerOrder;
      const shouldCreditProfit =
        newStatus === 'completed' && !order.profitCredited;

      if (shouldCreditProfit) {
        const userRef = doc(db, 'users', order.resellerUid);
        const userSnap = await tx.get(userRef);
        if (userSnap.exists()) {
          const user = userSnap.data() as UserProfile;
          const nextBalance =
            Math.round(user.profitBalance || 0) +
            Math.round(order.expectedProfit || 0);
          const nextEarned =
            Math.round(user.totalEarned || 0) +
            Math.round(order.expectedProfit || 0);

          tx.update(userRef, {
            profitBalance: nextBalance,
            totalEarned: nextEarned,
            updatedAt: serverTimestamp(),
          });
          profitJustCredited = true;
          creditedAmount = Math.round(order.expectedProfit || 0);
        }
      }

      tx.update(orderRef, {
        status: newStatus,
        adminNote: adminNote.trim().slice(0, FIELD_LIMITS.NOTE_MAX),
        profitCredited: shouldCreditProfit ? true : order.profitCredited,
        updatedAt: serverTimestamp(),
      });
    });

    return { profitJustCredited, creditedAmount };
  } catch (error) {
    if (error instanceof Error && /[\u0980-\u09FF]/.test(error.message)) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface CreateWithdrawalInput {
  resellerUid: string;
  method: WithdrawMethod;
  accountNumber: string;
  accountType: WithdrawAccountType;
  amount: number;
}

export async function requestProfitWithdrawal(
  input: CreateWithdrawalInput
): Promise<string> {
  const withdrawalId = generateSafeId('wdr');
  const path = `withdrawals/${withdrawalId}`;
  const amount = Math.round(input.amount);

  try {
    await runTransaction(db, async (tx) => {
      const userRef = doc(db, 'users', input.resellerUid);
      const userSnap = await tx.get(userRef);
      if (!userSnap.exists()) {
        throw new Error('রিসেলার অ্যাকাউন্ট পাওয়া যায়নি।');
      }
      const user = userSnap.data() as UserProfile;
      if (!user.isActive) {
        throw new Error('আপনার অ্যাকাউন্টটি নিষ্ক্রিয় অবস্থায় আছে।');
      }
      if (amount < FIELD_LIMITS.MIN_WITHDRAW) {
        throw new Error(`সর্বনিম্ন উইথড্র পরিমাণ ৳${FIELD_LIMITS.MIN_WITHDRAW}।`);
      }
      if (amount > FIELD_LIMITS.MAX_WITHDRAW) {
        throw new Error(
          `একবারে সর্বোচ্চ ৳${FIELD_LIMITS.MAX_WITHDRAW} উইথড্র করা যাবে।`
        );
      }
      if (user.profitBalance < amount) {
        throw new Error('আপনার প্রফিট কার্ডে পর্যাপ্ত ব্যালেন্স নেই।');
      }

      const withdrawalRef = doc(db, 'withdrawals', withdrawalId);
      tx.update(userRef, {
        profitBalance: Math.round(user.profitBalance) - amount,
        updatedAt: serverTimestamp(),
      });

      tx.set(withdrawalRef, {
        id: withdrawalId,
        withdrawalCode: generateWithdrawalCode(),
        resellerUid: user.uid,
        resellerId: user.resellerId,
        resellerName: user.displayName.slice(0, FIELD_LIMITS.DISPLAY_NAME_MAX),
        method: input.method,
        accountNumber: input.accountNumber.trim(),
        accountType: input.accountType,
        amount,
        status: 'pending',
        trxId: '',
        adminNote: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    return withdrawalId;
  } catch (error) {
    if (error instanceof Error && /[\u0980-\u09FF]/.test(error.message)) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchResellerWithdrawals(
  resellerUid: string
): Promise<WithdrawalRequest[]> {
  const path = 'withdrawals';
  try {
    const q = query(
      collection(db, path),
      where('resellerUid', '==', resellerUid),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as WithdrawalRequest)
      .sort(
        (a, b) =>
          (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)
      );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllWithdrawalsForAdmin(): Promise<
  WithdrawalRequest[]
> {
  const path = 'withdrawals';
  try {
    const q = query(collection(db, path), limit(150));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as WithdrawalRequest)
      .sort(
        (a, b) =>
          (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)
      );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function resolveWithdrawalByAdmin(
  withdrawalId: string,
  decision: 'paid' | 'rejected',
  trxId: string,
  adminNote: string
): Promise<void> {
  const path = `withdrawals/${withdrawalId}`;
  try {
    await runTransaction(db, async (tx) => {
      const wRef = doc(db, 'withdrawals', withdrawalId);
      const wSnap = await tx.get(wRef);
      if (!wSnap.exists()) {
        throw new Error('উইথড্র রিকোয়েস্ট পাওয়া যায়নি।');
      }
      const w = wSnap.data() as WithdrawalRequest;
      if (w.status !== 'pending') {
        throw new Error('এই রিকোয়েস্টটি ইতিমধ্যে প্রক্রিয়া সম্পন্ন হয়েছে।');
      }

      const userRef = doc(db, 'users', w.resellerUid);
      const userSnap = await tx.get(userRef);

      if (userSnap.exists()) {
        const user = userSnap.data() as UserProfile;
        if (decision === 'paid') {
          tx.update(userRef, {
            totalWithdrawn:
              Math.round(user.totalWithdrawn || 0) + Math.round(w.amount),
            updatedAt: serverTimestamp(),
          });
        } else {
          tx.update(userRef, {
            profitBalance:
              Math.round(user.profitBalance || 0) + Math.round(w.amount),
            updatedAt: serverTimestamp(),
          });
        }
      }

      tx.update(wRef, {
        status: decision,
        trxId:
          decision === 'paid'
            ? trxId.trim().slice(0, FIELD_LIMITS.TRX_ID_MAX)
            : '',
        adminNote: adminNote.trim().slice(0, FIELD_LIMITS.NOTE_MAX),
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    if (error instanceof Error && /[\u0980-\u09FF]/.test(error.message)) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAllResellersForAdmin(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const q = query(collection(db, path), limit(200));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as UserProfile)
      .sort(
        (a, b) =>
          (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)
      );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function toggleResellerActiveByAdmin(
  uid: string,
  isActive: boolean
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      isActive,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------- Storefront Banners ----------

export async function fetchBanners(onlyActive = true): Promise<StoreBanner[]> {
  const path = 'banners';
  try {
    const q = onlyActive
      ? query(collection(db, path), where('isActive', '==', true), limit(20))
      : query(collection(db, path), limit(30));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => d.data() as StoreBanner)
      .sort(
        (a, b) =>
          (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)
      );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface SaveBannerInput {
  id?: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  isActive: boolean;
}

export async function saveBannerByAdmin(
  adminUid: string,
  input: SaveBannerInput
): Promise<string> {
  const bannerId = input.id || generateSafeId('bnr');
  const path = `banners/${bannerId}`;
  try {
    const ref = doc(db, 'banners', bannerId);
    const title = input.title.trim().slice(0, FIELD_LIMITS.BANNER_TITLE_MAX);
    const subtitle = input.subtitle.trim().slice(0, FIELD_LIMITS.BANNER_SUBTITLE_MAX);
    const imageUrl = input.imageUrl.trim().slice(0, FIELD_LIMITS.IMAGE_URL_MAX);

    if (input.id) {
      await updateDoc(ref, {
        title,
        subtitle,
        imageUrl,
        isActive: input.isActive,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: bannerId,
        title,
        subtitle,
        imageUrl,
        isActive: input.isActive,
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return bannerId;
  } catch (error) {
    handleFirestoreError(
      error,
      input.id ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function deleteBannerByAdmin(bannerId: string): Promise<void> {
  const path = `banners/${bannerId}`;
  try {
    await deleteDoc(doc(db, 'banners', bannerId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------- Reseller Offer & Announcement Notices ----------

export async function fetchAllNoticesForAdmin(): Promise<ResellerNotice[]> {
  const path = 'notices';
  try {
    const snap = await getDocs(query(collection(db, path), limit(40)));
    return snap.docs
      .map((d) => d.data() as ResellerNotice)
      .sort(
        (a, b) =>
          (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)
      );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeActiveNotices(
  onData: (notices: ResellerNotice[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const q = query(
    collection(db, 'notices'),
    where('isActive', '==', true),
    limit(15)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => d.data() as ResellerNotice)
        .sort(
          (a, b) =>
            (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0)
        );
      onData(list);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export interface SaveNoticeInput {
  id?: string;
  title: string;
  message: string;
  imageUrl: string;
  isActive: boolean;
}

export async function saveNoticeByAdmin(
  adminUid: string,
  input: SaveNoticeInput
): Promise<string> {
  const noticeId = input.id || generateSafeId('ntc');
  const path = `notices/${noticeId}`;
  try {
    const ref = doc(db, 'notices', noticeId);
    const title = input.title.trim().slice(0, FIELD_LIMITS.NOTICE_TITLE_MAX);
    const message = input.message.trim().slice(0, FIELD_LIMITS.NOTICE_MESSAGE_MAX);
    const imageUrl = input.imageUrl.trim().slice(0, FIELD_LIMITS.IMAGE_URL_MAX);

    if (input.id) {
      await updateDoc(ref, {
        title,
        message,
        imageUrl,
        isActive: input.isActive,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: noticeId,
        title,
        message,
        imageUrl,
        isActive: input.isActive,
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return noticeId;
  } catch (error) {
    handleFirestoreError(
      error,
      input.id ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function deleteNoticeByAdmin(noticeId: string): Promise<void> {
  const path = `notices/${noticeId}`;
  try {
    await deleteDoc(doc(db, 'notices', noticeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
