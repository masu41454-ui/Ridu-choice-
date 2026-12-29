import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  User,
} from 'firebase/auth';
import { Bell, X } from 'lucide-react';
import { auth, googleProvider } from './lib/firebase';
import {
  cancelPendingOrderByReseller,
  deleteBannerByAdmin,
  deleteNoticeByAdmin,
  deleteProductByAdmin,
  ensureUserProfile,
  fetchAllNoticesForAdmin,
  fetchAllOrdersForAdmin,
  fetchAllResellersForAdmin,
  fetchAllWithdrawalsForAdmin,
  fetchBanners,
  fetchProducts,
  fetchResellerOrders,
  fetchResellerWithdrawals,
  getUserProfileByUid,
  placeResellerOrder,
  requestProfitWithdrawal,
  resolveWithdrawalByAdmin,
  saveBannerByAdmin,
  SaveBannerInput,
  saveNoticeByAdmin,
  SaveNoticeInput,
  saveProductByAdmin,
  SaveProductInput,
  seedSampleProductsByAdmin,
  subscribeActiveNotices,
  toggleResellerActiveByAdmin,
  updateOrderStatusByAdmin,
  updateUserProfileInfo,
} from './lib/firestoreService';
import {
  ADMIN_EMAIL,
  BD_PHONE_REGEX,
  BRAND_LOGO_URL,
  BRAND_NAME,
  BRAND_TAGLINE,
  CustomerArea,
  OrderStatus,
  Product,
  ResellerNotice,
  ResellerOrder,
  StoreBanner,
  SUPPORT_NOTE,
  SUPPORT_WHATSAPP,
  SUPPORT_WHATSAPP_URL,
  UserProfile,
  WithdrawAccountType,
  WithdrawMethod,
  WithdrawalRequest,
} from './types/models';
import { formatBDT } from './lib/format';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppView, Header } from './components/Header';
import { StorefrontView } from './components/StorefrontView';
import { OrderModal } from './components/OrderModal';
import { ResellerOrdersView } from './components/ResellerOrdersView';
import { WalletView } from './components/WalletView';
import { AdminPanelView } from './components/AdminPanelView';
import { AuthGateCard } from './components/AuthGateCard';
import { ReceiptPreviewModal } from './components/ReceiptPreviewModal';
import { CustomerCareView } from './components/CustomerCareView';
import { NoticeCenterModal } from './components/NoticeCenterModal';
import { ResellerProfileModal } from './components/ResellerProfileModal';

interface ToastState {
  message: string;
  tone: 'success' | 'error';
}

const SEEN_NOTICES_KEY = 'ridu_seen_notices_v1';
const PUSHED_NOTICES_KEY = 'ridu_pushed_notices_v1';

function readStoredIds(key: string): string[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

function writeStoredIds(key: string, ids: string[]): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(ids.slice(0, 60)));
  } catch {
    // ignore storage limits
  }
}

function SowdaApp() {
  const [activeView, setActiveView] = useState<AppView>('storefront');
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  const [publicProducts, setPublicProducts] = useState<Product[]>([]);
  const [publicBanners, setPublicBanners] = useState<StoreBanner[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [seedingProducts, setSeedingProducts] = useState(false);

  // Real-time Offer & Announcement Notices
  const [activeNotices, setActiveNotices] = useState<ResellerNotice[]>([]);
  const [seenNoticeIds, setSeenNoticeIds] = useState<string[]>(() =>
    readStoredIds(SEEN_NOTICES_KEY)
  );
  const [noticeModalOpen, setNoticeModalOpen] = useState(false);
  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? window.Notification.permission
      : 'unsupported'
  );
  const initialNoticeLoadRef = useRef(true);

  const [resellerOrders, setResellerOrders] = useState<ResellerOrder[]>([]);
  const [resellerWithdrawals, setResellerWithdrawals] = useState<
    WithdrawalRequest[]
  >([]);
  const [loadingResellerData, setLoadingResellerData] = useState(false);

  // Admin state
  const [adminProducts, setAdminProducts] = useState<Product[]>([]);
  const [adminOrders, setAdminOrders] = useState<ResellerOrder[]>([]);
  const [adminWithdrawals, setAdminWithdrawals] = useState<WithdrawalRequest[]>(
    []
  );
  const [adminResellers, setAdminResellers] = useState<UserProfile[]>([]);
  const [adminBanners, setAdminBanners] = useState<StoreBanner[]>([]);
  const [adminNotices, setAdminNotices] = useState<ResellerNotice[]>([]);
  const [loadingAdminData, setLoadingAdminData] = useState(false);

  const [selectedProductForOrder, setSelectedProductForOrder] =
    useState<Product | null>(null);
  const [receiptOrder, setReceiptOrder] = useState<ResellerOrder | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback(
    (message: string, tone: 'success' | 'error' = 'success') => {
      setToast({ message, tone });
      window.setTimeout(() => {
        setToast((prev) => (prev?.message === message ? null : prev));
      }, 3600);
    },
    []
  );

  const isAdmin = Boolean(
    userProfile?.role === 'admin' ||
      (firebaseUser?.emailVerified &&
        firebaseUser.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase())
  );

  const needsProfileCompletion = Boolean(
    firebaseUser &&
      userProfile &&
      !isAdmin &&
      (!BD_PHONE_REGEX.test((userProfile.phone || '').trim()) ||
        !BD_PHONE_REGEX.test((userProfile.whatsapp || '').trim()) ||
        !(userProfile.photoUrl || '').trim())
  );

  const unreadNotices = useMemo(
    () => activeNotices.filter((n) => !seenNoticeIds.includes(n.id)),
    [activeNotices, seenNoticeIds]
  );

  const latestUnreadNotice = unreadNotices[0] || null;

  const markNoticeIdsSeen = useCallback((ids: string[]) => {
    setSeenNoticeIds((prev) => {
      const next = Array.from(new Set([...ids, ...prev]));
      writeStoredIds(SEEN_NOTICES_KEY, next);
      return next;
    });
  }, []);

  const handleRequestNotificationPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const result = await window.Notification.requestPermission();
      setNotificationPermission(result);
      if (result === 'granted') {
        showToast('ফোনে নোটিফিকেশন অ্যালার্ট চালু হয়েছে।');
      }
    } catch {
      // ignore inside restricted browsers
    }
  }, [showToast]);

  const loadPublicProducts = useCallback(async () => {
    setLoadingProducts(true);
    try {
      const [list, bannerList] = await Promise.all([
        fetchProducts(true),
        fetchBanners(true),
      ]);
      setPublicProducts(list);
      setPublicBanners(bannerList);
    } catch {
      showToast('পণ্য তালিকা লোড করতে সমস্যা হয়েছে।', 'error');
    } finally {
      setLoadingProducts(false);
    }
  }, [showToast]);

  const loadResellerWorkspace = useCallback(
    async (uid: string) => {
      setLoadingResellerData(true);
      try {
        const [freshProfile, ordersList, withdrawalsList] = await Promise.all([
          getUserProfileByUid(uid),
          fetchResellerOrders(uid),
          fetchResellerWithdrawals(uid),
        ]);
        if (freshProfile) setUserProfile(freshProfile);
        setResellerOrders(ordersList);
        setResellerWithdrawals(withdrawalsList);
      } catch {
        showToast('অর্ডার ও ওয়ালেট তথ্য লোড করা যায়নি।', 'error');
      } finally {
        setLoadingResellerData(false);
      }
    },
    [showToast]
  );

  const loadAdminWorkspace = useCallback(async () => {
    setLoadingAdminData(true);
    try {
      const [prods, ords, wdrs, users, bnrs, ntcs] = await Promise.all([
        fetchProducts(false),
        fetchAllOrdersForAdmin(),
        fetchAllWithdrawalsForAdmin(),
        fetchAllResellersForAdmin(),
        fetchBanners(false),
        fetchAllNoticesForAdmin(),
      ]);
      setAdminProducts(prods);
      setAdminOrders(ords);
      setAdminWithdrawals(wdrs);
      setAdminResellers(users);
      setAdminBanners(bnrs);
      setAdminNotices(ntcs);
    } catch {
      showToast('অ্যাডমিন প্যানেলের তথ্য লোড করা যায়নি।', 'error');
    } finally {
      setLoadingAdminData(false);
    }
  }, [showToast]);

  // Initial public catalog & banners load
  useEffect(() => {
    void loadPublicProducts();
  }, [loadPublicProducts]);

  // Live subscription to active notices (delivers immediately to all connected phones)
  useEffect(() => {
    const unsubscribe = subscribeActiveNotices((list) => {
      setActiveNotices(list);

      const alreadyPushed = readStoredIds(PUSHED_NOTICES_KEY);
      const unpushed = list.filter((n) => !alreadyPushed.includes(n.id));
      if (unpushed.length > 0) {
        writeStoredIds(PUSHED_NOTICES_KEY, [
          ...unpushed.map((n) => n.id),
          ...alreadyPushed,
        ]);

        if (!initialNoticeLoadRef.current) {
          showToast(`নতুন নোটিশ: ${unpushed[0].title}`);
        }

        if (
          typeof window !== 'undefined' &&
          'Notification' in window &&
          window.Notification.permission === 'granted'
        ) {
          try {
            const latest = unpushed[0];
            new window.Notification(`${BRAND_NAME}: ${latest.title}`, {
              body: latest.message,
              icon: latest.imageUrl || BRAND_LOGO_URL,
            });
          } catch {
            // ignore notification API errors in restricted contexts
          }
        }
      }
      initialNoticeLoadRef.current = false;
    });
    return unsubscribe;
  }, [showToast]);

  // Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const profile = await ensureUserProfile(user);
          setUserProfile(profile);
        } catch {
          showToast('প্রোফাইল তৈরি বা লোড করতে সমস্যা হয়েছে।', 'error');
        }
      } else {
        setUserProfile(null);
        setResellerOrders([]);
        setResellerWithdrawals([]);
        setAdminOrders([]);
        setAdminWithdrawals([]);
        setAdminResellers([]);
        setAdminBanners([]);
        setAdminNotices([]);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, [showToast]);

  // Load workspace data when navigating or auth changes
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    if (activeView === 'orders' || activeView === 'wallet') {
      void loadResellerWorkspace(firebaseUser.uid);
    } else if (activeView === 'admin' && isAdmin) {
      void loadAdminWorkspace();
    }
  }, [
    authReady,
    firebaseUser,
    activeView,
    isAdmin,
    loadResellerWorkspace,
    loadAdminWorkspace,
  ]);

  const formatAuthError = useCallback((err: unknown): { code: string; message: string } => {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    if (code === 'auth/unauthorized-domain') {
      return {
        code,
        message: `এই ডোমেইনে (${window.location.hostname}) লগইন অনুমোদিত নয়। Firebase Authorized domains চেক করুন।`,
      };
    }
    if (code === 'auth/popup-blocked') {
      return {
        code,
        message:
          'ব্রাউজার লগইন পপ-আপ ব্লক করেছে। অনুগ্রহ করে Pop-ups অনুমতি দিয়ে আবার চেষ্টা করুন।',
      };
    }
    if (
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request'
    ) {
      return {
        code,
        message: 'লগইন পপ-আপ বন্ধ করা হয়েছে। আবার চেষ্টা করুন।',
      };
    }
    if (code === 'auth/network-request-failed') {
      return {
        code,
        message: 'ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।',
      };
    }
    return {
      code,
      message: code
        ? `লগইন সম্পন্ন হয়নি (${code})। Firebase Console-এ Google লগইন চালু ও ডোমেইন যুক্ত আছে কিনা দেখুন।`
        : 'লগইন সম্পন্ন হয়নি। আবার চেষ্টা করুন।',
    };
  }, []);

  // Complete Google Redirect Sign-In if returning from redirect fallback
  useEffect(() => {
    getRedirectResult(auth)
      .then((res) => {
        if (res?.user) {
          try {
            window.sessionStorage.removeItem('ridu_redirect_attempt_ts');
          } catch {
            // ignore
          }
          showToast('সফলভাবে লগইন হয়েছে।');
        }
      })
      .catch((err) => {
        const { message } = formatAuthError(err);
        showToast(message, 'error');
      });
  }, [formatAuthError, showToast]);

  const handleSignIn = async () => {
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
      try {
        window.sessionStorage.removeItem('ridu_redirect_attempt_ts');
      } catch {
        // ignore
      }
      showToast('সফলভাবে লগইন হয়েছে।');
    } catch (err) {
      const { code, message } = formatAuthError(err);

      // Mobile browsers or strict popup environments can fail popup RPC with internal-error or popup-blocked
      if (code === 'auth/popup-blocked' || code === 'auth/internal-error') {
        let recentlyTriedRedirect = false;
        try {
          const lastTs = Number(
            window.sessionStorage.getItem('ridu_redirect_attempt_ts') || '0'
          );
          recentlyTriedRedirect = Date.now() - lastTs < 15000;
        } catch {
          recentlyTriedRedirect = false;
        }

        if (!recentlyTriedRedirect) {
          try {
            window.sessionStorage.setItem(
              'ridu_redirect_attempt_ts',
              String(Date.now())
            );
            await signInWithRedirect(auth, googleProvider);
            return;
          } catch (redirectErr) {
            const formattedRedirect = formatAuthError(redirectErr);
            showToast(formattedRedirect.message, 'error');
            return;
          }
        }
      }

      showToast(message, 'error');
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setActiveView('storefront');
      showToast('আপনি সফলভাবে লগআউট হয়েছেন।');
    } catch {
      showToast('লগআউট করতে সমস্যা হয়েছে।', 'error');
    }
  };

  const handleSelectProductToOrder = (product: Product) => {
    if (!firebaseUser || !userProfile) {
      showToast('অর্ডার করতে অনুগ্রহ করে প্রথমে লগইন করুন।', 'error');
      void handleSignIn();
      return;
    }
    if (!userProfile.isActive) {
      showToast('আপনার রিসেলার অ্যাকাউন্টটি সাময়িকভাবে বন্ধ আছে।', 'error');
      return;
    }
    setSelectedProductForOrder(product);
  };

  const handlePlaceOrder = async (payload: {
    productId: string;
    quantity: number;
    sellingPrice: number;
    customerName: string;
    customerPhone: string;
    customerAddress: string;
    customerArea: CustomerArea;
    note: string;
  }) => {
    if (!userProfile) return;
    await placeResellerOrder({
      reseller: userProfile,
      ...payload,
    });
    setSelectedProductForOrder(null);
    showToast('অর্ডার সফলভাবে জমা হয়েছে!');
    await loadResellerWorkspace(userProfile.uid);
    setActiveView('orders');
  };

  const handleCancelOrder = async (orderId: string) => {
    if (!firebaseUser) return;
    try {
      await cancelPendingOrderByReseller(orderId);
      showToast('অর্ডারটি বাতিল করা হয়েছে।');
      await loadResellerWorkspace(firebaseUser.uid);
    } catch {
      showToast('অর্ডার বাতিল করা যায়নি।', 'error');
    }
  };

  const handleWithdraw = async (payload: {
    method: WithdrawMethod;
    accountNumber: string;
    accountType: WithdrawAccountType;
    amount: number;
  }) => {
    if (!firebaseUser) return;
    await requestProfitWithdrawal({
      resellerUid: firebaseUser.uid,
      ...payload,
    });
    showToast('উইথড্র রিকোয়েস্ট সফলভাবে পাঠানো হয়েছে।');
    await loadResellerWorkspace(firebaseUser.uid);
  };

  const handleUpdateProfile = async (payload: {
    displayName: string;
    phone: string;
    whatsapp: string;
    shopName: string;
    photoUrl: string;
  }) => {
    if (!firebaseUser) return;
    await updateUserProfileInfo(firebaseUser.uid, payload);
    const updated = await getUserProfileByUid(firebaseUser.uid);
    if (updated) setUserProfile(updated);
    showToast('প্রোফাইল তথ্য ও ছবি সংরক্ষণ করা হয়েছে।');
    if (activeView === 'orders' || activeView === 'wallet') {
      await loadResellerWorkspace(firebaseUser.uid);
    }
  };

  // Admin handlers
  const handleSeedProducts = async () => {
    if (!firebaseUser || !isAdmin) return;
    setSeedingProducts(true);
    try {
      const count = await seedSampleProductsByAdmin(firebaseUser.uid);
      showToast(`${count}টি নমুনা পণ্য ক্যাটালগে যুক্ত হয়েছে।`);
      await loadPublicProducts();
      if (activeView === 'admin') {
        await loadAdminWorkspace();
      }
    } catch {
      showToast('নমুনা পণ্য যুক্ত করতে সমস্যা হয়েছে।', 'error');
    } finally {
      setSeedingProducts(false);
    }
  };

  const handleSaveProduct = async (input: SaveProductInput) => {
    if (!firebaseUser || !isAdmin) return;
    await saveProductByAdmin(firebaseUser.uid, input);
    showToast(
      input.id ? 'পণ্যের তথ্য হালনাগাদ হয়েছে।' : 'নতুন পণ্য সফলভাবে যুক্ত হয়েছে।'
    );
    await Promise.all([loadPublicProducts(), loadAdminWorkspace()]);
  };

  const handleDeleteProduct = async (productId: string) => {
    if (!isAdmin) return;
    try {
      await deleteProductByAdmin(productId);
      showToast('পণ্যটি মুছে ফেলা হয়েছে।');
      await Promise.all([loadPublicProducts(), loadAdminWorkspace()]);
    } catch {
      showToast('পণ্যটি মুছতে সমস্যা হয়েছে।', 'error');
    }
  };

  const handleAdminOrderStatus = async (
    orderId: string,
    status: OrderStatus,
    adminNote: string
  ) => {
    try {
      const res = await updateOrderStatusByAdmin(orderId, status, adminNote);
      if (res.profitJustCredited) {
        showToast(
          `অর্ডার সম্পন্ন — রিসেলার কার্ডে ${formatBDT(res.creditedAmount)} প্রফিট যুক্ত হয়েছে।`
        );
      } else {
        showToast('অর্ডারের অবস্থা আপডেট করা হয়েছে।');
      }
      await loadAdminWorkspace();
      if (firebaseUser) {
        void getUserProfileByUid(firebaseUser.uid).then((p) => {
          if (p) setUserProfile(p);
        });
      }
    } catch {
      showToast('অর্ডারের অবস্থা আপডেট করা যায়নি।', 'error');
    }
  };

  const handleAdminResolveWithdrawal = async (
    withdrawalId: string,
    decision: 'paid' | 'rejected',
    trxId: string,
    adminNote: string
  ) => {
    try {
      await resolveWithdrawalByAdmin(withdrawalId, decision, trxId, adminNote);
      showToast(
        decision === 'paid'
          ? 'উইথড্র পরিশোধিত হিসেবে চিহ্নিত হয়েছে।'
          : 'রিকোয়েস্ট বাতিল করে ব্যালেন্স রিসেলার কার্ডে রিফান্ড করা হয়েছে।'
      );
      await loadAdminWorkspace();
      if (firebaseUser) {
        void getUserProfileByUid(firebaseUser.uid).then((p) => {
          if (p) setUserProfile(p);
        });
      }
    } catch {
      showToast('উইথড্র রিকোয়েস্ট আপডেট করা যায়নি।', 'error');
    }
  };

  const handleToggleResellerActive = async (uid: string, isActive: boolean) => {
    try {
      await toggleResellerActiveByAdmin(uid, isActive);
      showToast(isActive ? 'রিসেলার অ্যাকাউন্ট চালু হয়েছে।' : 'রিসেলার অ্যাকাউন্ট বন্ধ করা হয়েছে।');
      await loadAdminWorkspace();
    } catch {
      showToast('স্ট্যাটাস পরিবর্তন করা যায়নি।', 'error');
    }
  };

  const handleSaveBanner = async (input: SaveBannerInput) => {
    if (!firebaseUser || !isAdmin) return;
    await saveBannerByAdmin(firebaseUser.uid, input);
    showToast(input.id ? 'ব্যানার আপডেট হয়েছে।' : 'নতুন ব্যানার প্রকাশিত হয়েছে।');
    await Promise.all([loadPublicProducts(), loadAdminWorkspace()]);
  };

  const handleDeleteBanner = async (bannerId: string) => {
    if (!isAdmin) return;
    try {
      await deleteBannerByAdmin(bannerId);
      showToast('ব্যানার মুছে ফেলা হয়েছে।');
      await Promise.all([loadPublicProducts(), loadAdminWorkspace()]);
    } catch {
      showToast('ব্যানার মুছতে সমস্যা হয়েছে।', 'error');
    }
  };

  const handleSaveNotice = async (input: SaveNoticeInput) => {
    if (!firebaseUser || !isAdmin) return;
    await saveNoticeByAdmin(firebaseUser.uid, input);
    showToast(
      input.id ? 'নোটিশ আপডেট হয়েছে।' : 'নতুন নোটিশ সকল রিসেলারের কাছে পাঠানো হয়েছে।'
    );
    await loadAdminWorkspace();
  };

  const handleDeleteNotice = async (noticeId: string) => {
    if (!isAdmin) return;
    try {
      await deleteNoticeByAdmin(noticeId);
      showToast('নোটিশ মুছে ফেলা হয়েছে।');
      await loadAdminWorkspace();
    } catch {
      showToast('নোটিশ মুছতে সমস্যা হয়েছে।', 'error');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FA] text-[#0F172A]">
      <Header
        activeView={activeView}
        onNavigate={setActiveView}
        userProfile={userProfile}
        isAdmin={isAdmin}
        isSignedIn={Boolean(firebaseUser)}
        onSignIn={() => void handleSignIn()}
        onSignOut={() => void handleSignOut()}
        authLoading={!authReady}
        unreadNoticesCount={unreadNotices.length}
        onOpenNotices={() => setNoticeModalOpen(true)}
      />

      {/* Slim dismissible announcement bar when an unread offer notice exists */}
      {latestUnreadNotice && (
        <div className="bg-slate-900 text-white border-b border-slate-800 print:hidden">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex items-center justify-between gap-3 text-xs">
            <button
              type="button"
              onClick={() => setNoticeModalOpen(true)}
              className="flex items-center gap-2 min-w-0 text-left hover:underline"
            >
              <Bell className="w-3.5 h-3.5 text-[#F5E1A4] shrink-0" aria-hidden="true" />
              <span className="font-semibold text-[#F5E1A4] shrink-0">
                নতুন নোটিশ:
              </span>
              <span className="truncate text-slate-100">
                {latestUnreadNotice.title}
              </span>
              <span className="text-emerald-300 font-semibold whitespace-nowrap shrink-0 ml-1">
                দেখুন →
              </span>
            </button>
            <button
              type="button"
              aria-label="নোটিশ ব্যানার বন্ধ করুন"
              onClick={() => markNoticeIdsSeen([latestUnreadNotice.id])}
              className="p-1 text-slate-400 hover:text-white rounded shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {activeView === 'storefront' && (
          <StorefrontView
            products={publicProducts}
            banners={publicBanners}
            loading={loadingProducts}
            isAdmin={isAdmin}
            isSignedIn={Boolean(firebaseUser)}
            onSelectProduct={handleSelectProductToOrder}
            onGoToWallet={() => setActiveView('wallet')}
            onGoToAdmin={() => setActiveView('admin')}
            onSeedProducts={handleSeedProducts}
            seeding={seedingProducts}
            onSignIn={() => void handleSignIn()}
          />
        )}

        {activeView === 'orders' &&
          (!firebaseUser || !userProfile ? (
            <div className="px-4">
              <AuthGateCard
                title="আপনার অর্ডারগুলো দেখতে লগইন করুন"
                description="লগইন করার পর আপনি ক্যাটালগ থেকে কাস্টমারের জন্য অর্ডার করতে পারবেন এবং প্রতিটি অর্ডারের ডেলিভারি ও লাভ ট্র্যাক করতে পারবেন।"
                onSignIn={() => void handleSignIn()}
                signingIn={signingIn}
              />
            </div>
          ) : (
            <ResellerOrdersView
              orders={resellerOrders}
              loading={loadingResellerData}
              onCancelOrder={handleCancelOrder}
              onGoToStorefront={() => setActiveView('storefront')}
              onPreviewReceipt={setReceiptOrder}
            />
          ))}

        {activeView === 'wallet' &&
          (!firebaseUser || !userProfile ? (
            <div className="px-4">
              <AuthGateCard
                title="প্রফিট কার্ড ও উইথড্র দেখতে লগইন করুন"
                description="আপনার আলাদা রিসেলার আইডি, জমানো লাভের কার্ড এবং বিকাশ, নগদ ও রকেট উইথড্র সুবিধা ব্যবহার করতে লগইন করুন।"
                onSignIn={() => void handleSignIn()}
                signingIn={signingIn}
              />
            </div>
          ) : (
            <WalletView
              profile={userProfile}
              orders={resellerOrders}
              withdrawals={resellerWithdrawals}
              loading={loadingResellerData}
              onWithdraw={handleWithdraw}
              onUpdateProfile={handleUpdateProfile}
            />
          ))}

        {activeView === 'support' && <CustomerCareView />}

        {activeView === 'admin' &&
          (!firebaseUser || !userProfile ? (
            <div className="px-4">
              <AuthGateCard
                title="অ্যাডমিন প্যানেলে প্রবেশ করতে লগইন করুন"
                description="শুধুমাত্র অনুমোদিত অ্যাডমিন অ্যাকাউন্ট দিয়ে প্রোডাক্ট, অর্ডার ও উইথড্র পরিচালনা করা যাবে।"
                onSignIn={() => void handleSignIn()}
                signingIn={signingIn}
              />
            </div>
          ) : !isAdmin ? (
            <div className="max-w-lg mx-auto my-16 px-4 text-center">
              <div className="bg-white border border-slate-200 rounded-xl p-8">
                <h2 className="text-xl font-bold text-slate-900 mb-2">
                  প্রবেশাধিকার নেই
                </h2>
                <p className="text-sm text-slate-600 mb-6">
                  এই অংশটি শুধুমাত্র অ্যাডমিন অ্যাকাউন্টের জন্য সংরক্ষিত।
                </p>
                <button
                  onClick={() => setActiveView('storefront')}
                  className="px-5 py-2.5 bg-slate-900 text-white text-sm font-medium rounded-lg"
                >
                  পণ্য ক্যাটালগে ফিরুন
                </button>
              </div>
            </div>
          ) : (
            <AdminPanelView
              products={adminProducts}
              orders={adminOrders}
              withdrawals={adminWithdrawals}
              resellers={adminResellers}
              banners={adminBanners}
              notices={adminNotices}
              loading={loadingAdminData}
              onSaveProduct={handleSaveProduct}
              onDeleteProduct={handleDeleteProduct}
              onSeedProducts={handleSeedProducts}
              seeding={seedingProducts}
              onUpdateOrderStatus={handleAdminOrderStatus}
              onResolveWithdrawal={handleAdminResolveWithdrawal}
              onToggleResellerActive={handleToggleResellerActive}
              onPreviewReceipt={setReceiptOrder}
              onSaveBanner={handleSaveBanner}
              onDeleteBanner={handleDeleteBanner}
              onSaveNotice={handleSaveNotice}
              onDeleteNotice={handleDeleteNotice}
            />
          ))}
      </main>

      {/* Mandatory Reseller Profile Completion Gate (Phone, WhatsApp, Photo) */}
      {needsProfileCompletion && userProfile && (
        <ResellerProfileModal
          profile={userProfile}
          mandatory
          onSave={handleUpdateProfile}
        />
      )}

      {/* Offer & Announcement Notice Center Modal */}
      {noticeModalOpen && (
        <NoticeCenterModal
          notices={activeNotices}
          seenIds={seenNoticeIds}
          notificationPermission={notificationPermission}
          onRequestNotificationPermission={handleRequestNotificationPermission}
          onMarkAllSeen={() =>
            markNoticeIdsSeen(activeNotices.map((n) => n.id))
          }
          onClose={() => setNoticeModalOpen(false)}
        />
      )}

      {/* Order Modal */}
      {selectedProductForOrder && userProfile && !needsProfileCompletion && (
        <OrderModal
          product={selectedProductForOrder}
          reseller={userProfile}
          onClose={() => setSelectedProductForOrder(null)}
          onSubmitOrder={handlePlaceOrder}
        />
      )}

      {/* Branded Receipt Preview & PDF Modal */}
      {receiptOrder && (
        <ReceiptPreviewModal
          order={receiptOrder}
          onClose={() => setReceiptOrder(null)}
        />
      )}

      {/* Subtle Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 max-w-sm px-4 py-3 rounded-lg border text-sm font-medium shadow-md transition-opacity print:hidden ${
            toast.tone === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-slate-900 border-slate-800 text-white'
          }`}
        >
          {toast.message}
        </div>
      )}

      {/* Quiet Footer with Customer Care Contact */}
      <footer className="border-t border-slate-200 bg-white mt-auto print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2.5">
            <img
              src={BRAND_LOGO_URL}
              alt={BRAND_NAME}
              className="w-6 h-6 rounded-full object-cover border border-[#D4AF37] bg-black"
            />
            <span className="font-semibold text-slate-800 tracking-wide">
              {BRAND_NAME}
            </span>
            <span aria-hidden="true">·</span>
            <span>{BRAND_TAGLINE}</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 text-slate-600">
            <button
              type="button"
              onClick={() => setActiveView('support')}
              className="font-semibold text-slate-800 hover:text-[#047857] underline underline-offset-2"
            >
              কাস্টমার কেয়ার
            </button>
            <span aria-hidden="true">·</span>
            <span>{SUPPORT_NOTE}</span>
            <span aria-hidden="true">·</span>
            <a
              href={SUPPORT_WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono font-semibold text-[#047857] hover:underline tabular-nums"
            >
              WhatsApp: {SUPPORT_WHATSAPP}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SowdaApp />
    </ErrorBoundary>
  );
}
