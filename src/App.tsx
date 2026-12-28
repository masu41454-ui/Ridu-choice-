import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, googleProvider } from './lib/firebase';
import {
  cancelPendingOrderByReseller,
  deleteProductByAdmin,
  ensureUserProfile,
  fetchAllOrdersForAdmin,
  fetchAllResellersForAdmin,
  fetchAllWithdrawalsForAdmin,
  fetchProducts,
  fetchResellerOrders,
  fetchResellerWithdrawals,
  getUserProfileByUid,
  placeResellerOrder,
  requestProfitWithdrawal,
  resolveWithdrawalByAdmin,
  saveProductByAdmin,
  SaveProductInput,
  seedSampleProductsByAdmin,
  toggleResellerActiveByAdmin,
  updateOrderStatusByAdmin,
  updateUserProfileInfo,
} from './lib/firestoreService';
import {
  ADMIN_EMAIL,
  BRAND_LOGO_URL,
  BRAND_NAME,
  BRAND_TAGLINE,
  CustomerArea,
  OrderStatus,
  Product,
  ResellerOrder,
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

interface ToastState {
  message: string;
  tone: 'success' | 'error';
}

function SowdaApp() {
  const [activeView, setActiveView] = useState<AppView>('storefront');
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  const [publicProducts, setPublicProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [seedingProducts, setSeedingProducts] = useState(false);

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

  const loadPublicProducts = useCallback(async () => {
    setLoadingProducts(true);
    try {
      const list = await fetchProducts(true);
      setPublicProducts(list);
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
      const [prods, ords, wdrs, users] = await Promise.all([
        fetchProducts(false),
        fetchAllOrdersForAdmin(),
        fetchAllWithdrawalsForAdmin(),
        fetchAllResellersForAdmin(),
      ]);
      setAdminProducts(prods);
      setAdminOrders(ords);
      setAdminWithdrawals(wdrs);
      setAdminResellers(users);
    } catch {
      showToast('অ্যাডমিন প্যানেলের তথ্য লোড করা যায়নি।', 'error');
    } finally {
      setLoadingAdminData(false);
    }
  }, [showToast]);

  // Initial public catalog load
  useEffect(() => {
    void loadPublicProducts();
  }, [loadPublicProducts]);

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

  const handleSignIn = async () => {
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('সফলভাবে লগইন হয়েছে।');
    } catch (error) {
      const code = (error as { code?: string } | null)?.code;
      let message = 'লগইন সম্পন্ন হয়নি। আবার চেষ্টা করুন।';
      if (code === 'auth/unauthorized-domain') {
        message = 'এই ওয়েবসাইটের ঠিকানায় লগইন এখনো চালু করা হয়নি। কাস্টমার কেয়ারে যোগাযোগ করুন।';
      } else if (code === 'auth/popup-blocked') {
        message = 'ব্রাউজার লগইন উইন্ডো আটকে দিয়েছে। পপ-আপ চালু করে আবার চেষ্টা করুন।';
      }
      console.error('Sign-in failed:', code ?? error);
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
    shopName: string;
  }) => {
    if (!firebaseUser) return;
    await updateUserProfileInfo(firebaseUser.uid, payload);
    showToast('প্রোফাইল তথ্য সংরক্ষণ করা হয়েছে।');
    await loadResellerWorkspace(firebaseUser.uid);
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
      />

      <main className="flex-1">
        {activeView === 'storefront' && (
          <StorefrontView
            products={publicProducts}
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
              loading={loadingAdminData}
              onSaveProduct={handleSaveProduct}
              onDeleteProduct={handleDeleteProduct}
              onSeedProducts={handleSeedProducts}
              seeding={seedingProducts}
              onUpdateOrderStatus={handleAdminOrderStatus}
              onResolveWithdrawal={handleAdminResolveWithdrawal}
              onToggleResellerActive={handleToggleResellerActive}
              onPreviewReceipt={setReceiptOrder}
            />
          ))}
      </main>

      {/* Order Modal */}
      {selectedProductForOrder && userProfile && (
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
