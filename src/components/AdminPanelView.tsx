import { ChangeEvent, FormEvent, useState } from 'react';
import {
  Bell,
  Download,
  FileText,
  ImagePlus,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  FIELD_LIMITS,
  MFS_METHODS,
  ORDER_STATUS_META,
  OrderStatus,
  PRESET_PRODUCT_IMAGES,
  Product,
  ProductCategory,
  ResellerNotice,
  ResellerOrder,
  StoreBanner,
  UserProfile,
  WITHDRAW_STATUS_META,
  WithdrawalRequest,
} from '../types/models';
import { formatBDT, formatDateTimeBn } from '../lib/format';
import {
  SaveBannerInput,
  SaveNoticeInput,
  SaveProductInput,
} from '../lib/firestoreService';
import { compressGalleryImage } from '../lib/imageCompressor';
import {
  downloadCatalogPdf,
  downloadWithdrawalReceiptPdf,
} from '../lib/pdfGenerator';
import { ProductImage } from './ProductImage';

type AdminTab =
  | 'overview'
  | 'products'
  | 'orders'
  | 'withdrawals'
  | 'banners'
  | 'notices'
  | 'resellers';

interface AdminPanelViewProps {
  products: Product[];
  orders: ResellerOrder[];
  withdrawals: WithdrawalRequest[];
  resellers: UserProfile[];
  banners: StoreBanner[];
  notices: ResellerNotice[];
  loading: boolean;
  onSaveProduct: (input: SaveProductInput) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
  onSeedProducts: () => Promise<void>;
  seeding: boolean;
  onUpdateOrderStatus: (
    orderId: string,
    status: OrderStatus,
    adminNote: string
  ) => Promise<void>;
  onResolveWithdrawal: (
    withdrawalId: string,
    decision: 'paid' | 'rejected',
    trxId: string,
    adminNote: string
  ) => Promise<void>;
  onToggleResellerActive: (uid: string, isActive: boolean) => Promise<void>;
  onPreviewReceipt: (order: ResellerOrder) => void;
  onSaveBanner: (input: SaveBannerInput) => Promise<void>;
  onDeleteBanner: (bannerId: string) => Promise<void>;
  onSaveNotice: (input: SaveNoticeInput) => Promise<void>;
  onDeleteNotice: (noticeId: string) => Promise<void>;
}

const CATEGORIES: ProductCategory[] = [
  'fashion',
  'cosmetics',
  'skincare',
  'jewelry',
  'bags',
  'electronics',
  'home',
  'leather',
  'accessories',
  'baby',
  'grocery',
  'sports',
  'gifts',
  'other',
];

const EMPTY_FORM: SaveProductInput = {
  name: '',
  category: 'fashion',
  description: '',
  imageUrl: PRESET_PRODUCT_IMAGES[0].url,
  imageUrls: [PRESET_PRODUCT_IMAGES[0].url],
  productPrice: 1500,
  resellerPrice: 1100,
  stock: 25,
  sku: '',
  isActive: true,
};

export function AdminPanelView({
  products,
  orders,
  withdrawals,
  resellers,
  banners,
  notices,
  loading,
  onSaveProduct,
  onDeleteProduct,
  onSeedProducts,
  seeding,
  onUpdateOrderStatus,
  onResolveWithdrawal,
  onToggleResellerActive,
  onPreviewReceipt,
  onSaveBanner,
  onDeleteBanner,
  onSaveNotice,
  onDeleteNotice,
}: AdminPanelViewProps) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [formState, setFormState] = useState<SaveProductInput>(EMPTY_FORM);
  const [urlDraft, setUrlDraft] = useState('');
  const [uploadingImages, setUploadingImages] = useState(false);
  const [formError, setFormError] = useState('');
  const [savingProduct, setSavingProduct] = useState(false);
  const [exportingCatalog, setExportingCatalog] = useState(false);
  const [downloadingWdrId, setDownloadingWdrId] = useState<string | null>(null);

  // Order inline update state
  const [orderDraftNotes, setOrderDraftNotes] = useState<Record<string, string>>({});
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  // Withdrawal inline approval state
  const [trxDrafts, setTrxDrafts] = useState<Record<string, string>>({});
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [resolvingId, setResolvingId] = useState<string | null>(null);

  // Banner editor state
  const [bannerTitle, setBannerTitle] = useState('');
  const [bannerSubtitle, setBannerSubtitle] = useState('');
  const [bannerImageUrl, setBannerImageUrl] = useState('');
  const [bannerActive, setBannerActive] = useState(true);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [savingBanner, setSavingBanner] = useState(false);
  const [bannerError, setBannerError] = useState('');

  // Notice editor state
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeMessage, setNoticeMessage] = useState('');
  const [noticeImageUrl, setNoticeImageUrl] = useState('');
  const [noticeActive, setNoticeActive] = useState(true);
  const [uploadingNoticeImg, setUploadingNoticeImg] = useState(false);
  const [savingNotice, setSavingNotice] = useState(false);
  const [noticeError, setNoticeError] = useState('');

  const pendingOrdersCount = orders.filter((o) => o.status === 'pending').length;
  const pendingWithdrawalsCount = withdrawals.filter(
    (w) => w.status === 'pending'
  ).length;
  const completedRevenue = orders
    .filter((o) => o.status === 'completed')
    .reduce((sum, o) => sum + (o.totalCustomerAmount || 0), 0);

  const openAddProduct = () => {
    setFormState({
      ...EMPTY_FORM,
      imageUrls: [PRESET_PRODUCT_IMAGES[0].url],
      sku: `SWD-${Math.floor(100 + Math.random() * 899)}`,
    });
    setUrlDraft('');
    setFormError('');
    setProductModalOpen(true);
  };

  const openEditProduct = (p: Product) => {
    const initialImages =
      p.imageUrls && p.imageUrls.length > 0
        ? p.imageUrls.slice(0, FIELD_LIMITS.MAX_PRODUCT_IMAGES)
        : p.imageUrl
        ? [p.imageUrl]
        : [];

    setFormState({
      id: p.id,
      name: p.name,
      category: p.category,
      description: p.description,
      imageUrl: initialImages[0] || p.imageUrl,
      imageUrls: initialImages,
      productPrice: p.productPrice,
      resellerPrice: p.resellerPrice,
      stock: p.stock,
      sku: p.sku,
      isActive: p.isActive,
    });
    setUrlDraft('');
    setFormError('');
    setProductModalOpen(true);
  };

  const currentImages = formState.imageUrls || [];

  const updateImages = (nextUrls: string[]) => {
    const trimmed = nextUrls
      .filter(Boolean)
      .slice(0, FIELD_LIMITS.MAX_PRODUCT_IMAGES);
    setFormState((s) => ({
      ...s,
      imageUrls: trimmed,
      imageUrl: trimmed[0] || '',
    }));
  };

  const handleGalleryUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList);
    e.target.value = '';
    setFormError('');

    const remainingSlots = FIELD_LIMITS.MAX_PRODUCT_IMAGES - currentImages.length;
    if (remainingSlots <= 0) {
      setFormError(
        `সর্বোচ্চ ${FIELD_LIMITS.MAX_PRODUCT_IMAGES}টি ছবি যোগ করা যাবে।`
      );
      return;
    }

    const selectedFiles = files.slice(0, remainingSlots);
    setUploadingImages(true);
    try {
      const compressedList: string[] = [];
      for (const file of selectedFiles) {
        const dataUrl = await compressGalleryImage(file);
        compressedList.push(dataUrl);
      }
      updateImages([...currentImages, ...compressedList]);
      if (files.length > remainingSlots) {
        setFormError(
          `সর্বোচ্চ ${FIELD_LIMITS.MAX_PRODUCT_IMAGES}টি ছবি অনুমোদিত হওয়ায় প্রথম ${remainingSlots}টি যোগ হয়েছে।`
        );
      }
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'গ্যালারি থেকে ছবি যোগ করা যায়নি।'
      );
    } finally {
      setUploadingImages(false);
    }
  };

  const handleAddImageUrl = () => {
    const cleaned = urlDraft.trim();
    if (!cleaned) return;
    setFormError('');
    if (currentImages.length >= FIELD_LIMITS.MAX_PRODUCT_IMAGES) {
      setFormError(
        `সর্বোচ্চ ${FIELD_LIMITS.MAX_PRODUCT_IMAGES}টি ছবি যোগ করা যাবে।`
      );
      return;
    }
    if (
      !cleaned.startsWith('https://') &&
      !cleaned.startsWith('/src/assets/images/')
    ) {
      setFormError('সঠিক https:// ইমেজ লিংক দিন অথবা ফোনের গ্যালারি থেকে আপলোড করুন।');
      return;
    }
    if (!currentImages.includes(cleaned)) {
      updateImages([...currentImages, cleaned]);
    }
    setUrlDraft('');
  };

  const handleTogglePresetImage = (url: string) => {
    setFormError('');
    if (currentImages.includes(url)) {
      if (currentImages.length > 1) {
        updateImages(currentImages.filter((u) => u !== url));
      }
      return;
    }
    if (currentImages.length >= FIELD_LIMITS.MAX_PRODUCT_IMAGES) {
      // Replace the last image or move preset to front if full
      setFormError(
        `সর্বোচ্চ ${FIELD_LIMITS.MAX_PRODUCT_IMAGES}টি ছবি পূর্ণ হয়েছে। আগে একটি ছবি মুছুন।`
      );
      return;
    }
    updateImages([...currentImages, url]);
  };

  const handleProductSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    const retail = Math.round(Number(formState.productPrice));
    const wholesale = Math.round(Number(formState.resellerPrice));
    if (formState.name.trim().length < 2) {
      setFormError('পণ্যের নাম লিখুন।');
      return;
    }
    if (retail <= 0 || wholesale <= 0) {
      setFormError('দাম ০ এর চেয়ে বেশি হতে হবে।');
      return;
    }
    if (wholesale > retail) {
      setFormError('রিসেলার প্রাইস কখনো প্রোডাক্ট প্রাইসের চেয়ে বেশি হতে পারবে না।');
      return;
    }
    if (formState.sku.trim().length < 2) {
      setFormError('সঠিক SKU কোড লিখুন।');
      return;
    }
    if (currentImages.length === 0) {
      setFormError('অন্তত ১টি পণ্যের ছবি যোগ করুন (সর্বোচ্চ ৬টি)।');
      return;
    }

    setSavingProduct(true);
    try {
      await onSaveProduct({
        ...formState,
        imageUrls: currentImages,
        imageUrl: currentImages[0],
        productPrice: retail,
        resellerPrice: wholesale,
      });
      setProductModalOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'পণ্য সংরক্ষণে সমস্যা হয়েছে।'
      );
    } finally {
      setSavingProduct(false);
    }
  };

  const handleOrderStatus = async (order: ResellerOrder, next: OrderStatus) => {
    setUpdatingOrderId(order.id);
    try {
      await onUpdateOrderStatus(
        order.id,
        next,
        orderDraftNotes[order.id] ?? order.adminNote ?? ''
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleWithdrawalDecision = async (
    w: WithdrawalRequest,
    decision: 'paid' | 'rejected'
  ) => {
    const trx = (trxDrafts[w.id] || '').trim();
    const note = (noteDrafts[w.id] || '').trim();
    setResolvingId(w.id);
    try {
      await onResolveWithdrawal(w.id, decision, trx, note);
    } finally {
      setResolvingId(null);
    }
  };

  const handleBannerPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBannerError('');
    setUploadingBanner(true);
    try {
      const compressed = await compressGalleryImage(file, { maxDimension: 1120 });
      setBannerImageUrl(compressed);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'ব্যানার ছবি আপলোড হয়নি।');
    } finally {
      setUploadingBanner(false);
    }
  };

  const handleBannerSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBannerError('');
    if (!bannerImageUrl.trim()) {
      setBannerError('ব্যানারের জন্য একটি ছবি আপলোড বা লিংক দিন।');
      return;
    }
    setSavingBanner(true);
    try {
      await onSaveBanner({
        title: bannerTitle.trim(),
        subtitle: bannerSubtitle.trim(),
        imageUrl: bannerImageUrl.trim(),
        isActive: bannerActive,
      });
      setBannerTitle('');
      setBannerSubtitle('');
      setBannerImageUrl('');
      setBannerActive(true);
    } catch (err) {
      setBannerError(err instanceof Error ? err.message : 'ব্যানার সেভ করা যায়নি।');
    } finally {
      setSavingBanner(false);
    }
  };

  const handleNoticePhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setNoticeError('');
    setUploadingNoticeImg(true);
    try {
      const compressed = await compressGalleryImage(file, { maxDimension: 820 });
      setNoticeImageUrl(compressed);
    } catch (err) {
      setNoticeError(err instanceof Error ? err.message : 'ছবি প্রসেস হয়নি।');
    } finally {
      setUploadingNoticeImg(false);
    }
  };

  const handleNoticeSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setNoticeError('');
    if (noticeTitle.trim().length < 2 || noticeMessage.trim().length < 2) {
      setNoticeError('নোটিশের শিরোনাম ও বিস্তারিত বার্তা লিখুন।');
      return;
    }
    setSavingNotice(true);
    try {
      await onSaveNotice({
        title: noticeTitle.trim(),
        message: noticeMessage.trim(),
        imageUrl: noticeImageUrl.trim(),
        isActive: noticeActive,
      });
      setNoticeTitle('');
      setNoticeMessage('');
      setNoticeImageUrl('');
      setNoticeActive(true);
    } catch (err) {
      setNoticeError(err instanceof Error ? err.message : 'নোটিশ পাঠানো যায়নি।');
    } finally {
      setSavingNotice(false);
    }
  };

  const tabItems: Array<{ id: AdminTab; label: string }> = [
    { id: 'overview', label: 'সারসংক্ষেপ' },
    { id: 'products', label: `পণ্যসমূহ (${products.length})` },
    { id: 'orders', label: `অর্ডার (${pendingOrdersCount})` },
    { id: 'withdrawals', label: `উইথড্র (${pendingWithdrawalsCount})` },
    { id: 'banners', label: `ব্যানার (${banners.length})` },
    { id: 'notices', label: `নোটিশ (${notices.length})` },
    { id: 'resellers', label: `রিসেলার (${resellers.length})` },
  ];

  const profitPreview = Math.max(
    0,
    Math.round(Number(formState.productPrice || 0)) -
      Math.round(Number(formState.resellerPrice || 0))
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            অ্যাডমিন প্যানেল
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            প্রোডাক্ট প্রাইস, রিসেলার প্রাইস, অর্ডার অনুমোদন এবং বিকাশ/নগদ/রকেট পেমেন্ট পরিচালনা করুন।
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          {products.length > 0 && (
            <button
              type="button"
              disabled={exportingCatalog}
              onClick={async () => {
                setExportingCatalog(true);
                try {
                  await downloadCatalogPdf(products);
                } finally {
                  setExportingCatalog(false);
                }
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-300 hover:border-slate-400 text-slate-800 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <Download className="w-4 h-4 text-[#047857]" aria-hidden="true" />
              <span>
                {exportingCatalog ? 'PDF তৈরি হচ্ছে...' : 'ক্যাটালগ PDF'}
              </span>
            </button>
          )}
          <button
            onClick={openAddProduct}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#047857] hover:bg-[#065F46] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>নতুন পণ্য যোগ করুন</span>
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-slate-200">
        {tabItems.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors tabular-nums ${
                active
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="h-48 bg-white border border-slate-200 rounded-xl animate-pulse" />
      ) : (
        <>
          {/* ---------- Overview Tab ---------- */}
          {tab === 'overview' && (
            <div className="space-y-8">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500 mb-1">মোট ক্যাটালগ পণ্য</p>
                  <p className="font-mono text-2xl sm:text-3xl font-semibold text-slate-900 tabular-nums">
                    {products.length}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500 mb-1">অপেক্ষমাণ অর্ডার</p>
                  <p className="font-mono text-2xl sm:text-3xl font-semibold text-amber-700 tabular-nums">
                    {pendingOrdersCount}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500 mb-1">পেন্ডিং উইথড্র</p>
                  <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#D12053] tabular-nums">
                    {pendingWithdrawalsCount}
                  </p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500 mb-1">সম্পন্ন অর্ডার মূল্য</p>
                  <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#047857] tabular-nums">
                    {formatBDT(completedRevenue)}
                  </p>
                </div>
              </div>

              {products.length === 0 && (
                <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">
                      শুরু করতে ৫টি নমুনা পণ্য যুক্ত করুন
                    </h2>
                    <p className="text-sm text-slate-600 mt-0.5">
                      এরপর আপনি নিজের ইচ্ছেমতো দাম, স্টক ও ছবি পরিবর্তন করতে পারবেন।
                    </p>
                  </div>
                  <button
                    onClick={() => void onSeedProducts()}
                    disabled={seeding}
                    className="px-4 py-2.5 bg-[#047857] hover:bg-[#065F46] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
                  >
                    {seeding ? 'যুক্ত হচ্ছে...' : 'নমুনা পণ্য যুক্ত করুন'}
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-base font-bold text-slate-900">
                      সাম্প্রতিক অর্ডার
                    </h2>
                    <button
                      onClick={() => setTab('orders')}
                      className="text-xs font-semibold text-[#047857] hover:underline"
                    >
                      সব দেখুন
                    </button>
                  </div>
                  {orders.length === 0 ? (
                    <p className="text-sm text-slate-500 py-4">
                      এখনো কোনো অর্ডার আসেনি।
                    </p>
                  ) : (
                    <ul className="divide-y divide-slate-100 text-sm">
                      {orders.slice(0, 5).map((o) => (
                        <li
                          key={o.id}
                          className="py-3 flex items-center justify-between gap-4"
                        >
                          <div className="min-w-0">
                            <p className="font-medium text-slate-900 truncate">
                              {o.productName}
                            </p>
                            <p className="text-xs text-slate-500 font-mono tabular-nums">
                              {o.orderCode} · {o.resellerId}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="font-mono font-semibold text-slate-900 tabular-nums">
                              {formatBDT(o.totalCustomerAmount)}
                            </p>
                            <p
                              className={`text-xs font-medium ${ORDER_STATUS_META[o.status].colorClass}`}
                            >
                              {ORDER_STATUS_META[o.status].label}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-base font-bold text-slate-900">
                      উইথড্র রিকোয়েস্ট
                    </h2>
                    <button
                      onClick={() => setTab('withdrawals')}
                      className="text-xs font-semibold text-[#047857] hover:underline"
                    >
                      সব দেখুন
                    </button>
                  </div>
                  {withdrawals.length === 0 ? (
                    <p className="text-sm text-slate-500 py-4">
                      কোনো উইথড্র রিকোয়েস্ট নেই।
                    </p>
                  ) : (
                    <ul className="divide-y divide-slate-100 text-sm">
                      {withdrawals.slice(0, 5).map((w) => {
                        const m = MFS_METHODS[w.method];
                        return (
                          <li
                            key={w.id}
                            className="py-3 flex items-center justify-between gap-4"
                          >
                            <div className="min-w-0">
                              <p className="font-medium text-slate-900">
                                <span style={{ color: m.brandHex }}>
                                  {m.label}
                                </span>{' '}
                                ·{' '}
                                <span className="font-mono tabular-nums">
                                  {w.accountNumber}
                                </span>
                              </p>
                              <p className="text-xs text-slate-500 font-mono tabular-nums">
                                {w.resellerId} · {w.resellerName}
                              </p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="font-mono font-semibold text-slate-900 tabular-nums">
                                {formatBDT(w.amount)}
                              </p>
                              <p
                                className={`text-xs font-medium ${WITHDRAW_STATUS_META[w.status].colorClass}`}
                              >
                                {WITHDRAW_STATUS_META[w.status].label}
                              </p>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ---------- Products Tab ---------- */}
          {tab === 'products' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              {products.length === 0 ? (
                <div className="p-12 text-center space-y-4">
                  <p className="text-base font-semibold text-slate-900">
                    ক্যাটালগে কোনো পণ্য নেই
                  </p>
                  <div className="flex flex-wrap justify-center gap-3">
                    <button
                      onClick={() => void onSeedProducts()}
                      disabled={seeding}
                      className="px-4 py-2.5 bg-[#047857] hover:bg-[#065F46] text-white text-sm font-semibold rounded-lg"
                    >
                      {seeding ? 'যুক্ত হচ্ছে...' : 'নমুনা পণ্য যুক্ত করুন'}
                    </button>
                    <button
                      onClick={openAddProduct}
                      className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-900 text-sm font-medium rounded-lg"
                    >
                      নিজে পণ্য যোগ করুন
                    </button>
                  </div>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[780px]">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                        <th className="py-3.5 px-4">পণ্য</th>
                        <th className="py-3.5 px-4 text-right">প্রোডাক্ট প্রাইস</th>
                        <th className="py-3.5 px-4 text-right">রিসেলার প্রাইস</th>
                        <th className="py-3.5 px-4 text-right">রিসেলার লাভ</th>
                        <th className="py-3.5 px-4 text-right">স্টক</th>
                        <th className="py-3.5 px-4">অবস্থা</th>
                        <th className="py-3.5 px-4 text-right">সম্পাদনা</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {products.map((p) => (
                        <tr key={p.id} className="hover:bg-slate-50/70">
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-12 h-10 rounded-md overflow-hidden bg-slate-100 shrink-0">
                                <ProductImage src={p.imageUrl} alt={p.name} />
                              </div>
                              <div>
                                <p className="font-semibold text-slate-900">
                                  {p.name}
                                </p>
                                <p className="text-xs text-slate-500">
                                  {CATEGORY_LABELS[p.category]} ·{' '}
                                  <span className="font-mono">{p.sku}</span>
                                  {(p.imageUrls?.length ?? 0) > 1 && (
                                    <span> · {p.imageUrls!.length} ছবি</span>
                                  )}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                            {formatBDT(p.productPrice)}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-nums text-slate-900">
                            {formatBDT(p.resellerPrice)}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-nums text-[#047857]">
                            +{formatBDT(p.productPrice - p.resellerPrice)}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-800">
                            {p.stock}
                          </td>
                          <td className="py-3.5 px-4 text-sm font-medium">
                            <span
                              className={
                                p.isActive ? 'text-emerald-700' : 'text-slate-500'
                              }
                            >
                              {p.isActive ? 'সক্রিয়' : 'বন্ধ'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                onClick={() => openEditProduct(p)}
                                className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg"
                                aria-label="সম্পাদনা করুন"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => void onDeleteProduct(p.id)}
                                className="p-2 text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-lg"
                                aria-label="মুছে ফেলুন"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ---------- Orders Tab ---------- */}
          {tab === 'orders' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              {orders.length === 0 ? (
                <p className="p-10 text-center text-sm text-slate-500">
                  এখনো কোনো রিসেলার অর্ডার আসেনি।
                </p>
              ) : (
                <div className="divide-y divide-slate-200">
                  {orders.map((o) => {
                    const meta = ORDER_STATUS_META[o.status];
                    const busy = updatingOrderId === o.id;
                    return (
                      <div
                        key={o.id}
                        className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                      >
                        <div className="space-y-1 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span className="font-mono font-medium text-slate-800">
                              {o.orderCode}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">{o.resellerId}</span>
                            <span>({o.resellerName})</span>
                            <span aria-hidden="true">·</span>
                            <span>{formatDateTimeBn(o.createdAt)}</span>
                          </div>
                          <p className="text-[15px] font-semibold text-slate-900">
                            {o.productName} × {o.quantity}
                          </p>
                          <p className="text-xs text-slate-600">
                            কাস্টমার: {o.customerName} ·{' '}
                            <span className="font-mono">{o.customerPhone}</span> ·{' '}
                            {o.customerAddress}
                          </p>
                          <div className="flex flex-wrap items-center gap-3 pt-1 text-xs font-mono tabular-nums">
                            <span className="text-slate-700">
                              মোট বিল: {formatBDT(o.totalCustomerAmount)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="text-slate-700">
                              রিসেলার খরচ: {formatBDT(o.resellerPrice * o.quantity)}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#047857] font-semibold">
                              প্রফিট: +{formatBDT(o.expectedProfit)}{' '}
                              {o.profitCredited ? '(যুক্ত হয়েছে)' : ''}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onPreviewReceipt(o)}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
                          >
                            <FileText className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
                            <span>রিসিট PDF</span>
                          </button>
                          <input
                            type="text"
                            maxLength={FIELD_LIMITS.NOTE_MAX}
                            value={orderDraftNotes[o.id] ?? o.adminNote ?? ''}
                            onChange={(e) =>
                              setOrderDraftNotes((prev) => ({
                                ...prev,
                                [o.id]: e.target.value,
                              }))
                            }
                            placeholder="কুরিয়ার বা অ্যাডমিন নোট"
                            className="px-3 py-2 border border-slate-200 rounded-lg text-xs w-full sm:w-44 focus:outline-none focus:ring-2 focus:ring-[#047857]"
                          />
                          <select
                            aria-label="অর্ডারের অবস্থা পরিবর্তন করুন"
                            disabled={busy}
                            value={o.status}
                            onChange={(e) =>
                              void handleOrderStatus(
                                o,
                                e.target.value as OrderStatus
                              )
                            }
                            className={`px-3 py-2 border border-slate-200 rounded-lg text-xs font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-[#047857] ${meta.colorClass}`}
                          >
                            <option value="pending">অপেক্ষমাণ</option>
                            <option value="confirmed">নিশ্চিত</option>
                            <option value="shipped">ডেলিভারি পথে</option>
                            <option value="completed">
                              সম্পন্ন (লাভ কার্ডে যুক্ত হবে)
                            </option>
                            <option value="cancelled">বাতিল</option>
                          </select>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ---------- Withdrawals Tab ---------- */}
          {tab === 'withdrawals' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              {withdrawals.length === 0 ? (
                <p className="p-10 text-center text-sm text-slate-500">
                  এখনো কোনো উইথড্র রিকোয়েস্ট আসেনি।
                </p>
              ) : (
                <div className="divide-y divide-slate-200">
                  {withdrawals.map((w) => {
                    const m = MFS_METHODS[w.method];
                    const s = WITHDRAW_STATUS_META[w.status];
                    const busy = resolvingId === w.id;
                    return (
                      <div
                        key={w.id}
                        className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span className="font-mono text-slate-800">
                              {w.withdrawalCode}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">{w.resellerId}</span>
                            <span>({w.resellerName})</span>
                            <span aria-hidden="true">·</span>
                            <span>{formatDateTimeBn(w.createdAt)}</span>
                          </div>
                          <p className="text-[15px] font-semibold text-slate-900">
                            <span style={{ color: m.brandHex }}>{m.label}</span>{' '}
                            <span className="font-mono tabular-nums ml-1">
                              {w.accountNumber}
                            </span>
                            <span className="text-xs font-normal text-slate-500 ml-2">
                              ({w.accountType === 'personal' ? 'পার্সোনাল' : 'এজেন্ট'})
                            </span>
                          </p>
                          <p className="text-sm font-mono font-bold text-slate-900 tabular-nums">
                            পরিমাণ: {formatBDT(w.amount)} ·{' '}
                            <span className={s.colorClass}>{s.label}</span>
                          </p>
                          {(w.trxId || w.adminNote) && (
                            <p className="text-xs text-slate-600">
                              {w.trxId && (
                                <span className="font-mono mr-2">
                                  TrxID: {w.trxId}
                                </span>
                              )}
                              {w.adminNote}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={downloadingWdrId === w.id}
                            onClick={async () => {
                              setDownloadingWdrId(w.id);
                              try {
                                await downloadWithdrawalReceiptPdf(w);
                              } finally {
                                setDownloadingWdrId(null);
                              }
                            }}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg disabled:opacity-50 whitespace-nowrap"
                          >
                            <FileText className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
                            <span>
                              {downloadingWdrId === w.id
                                ? 'তৈরি হচ্ছে...'
                                : 'রিসিট PDF'}
                            </span>
                          </button>

                          {w.status === 'pending' && (
                            <>
                              <input
                                type="text"
                                maxLength={FIELD_LIMITS.TRX_ID_MAX}
                                value={trxDrafts[w.id] || ''}
                                onChange={(e) =>
                                  setTrxDrafts((p) => ({
                                    ...p,
                                    [w.id]: e.target.value,
                                  }))
                                }
                                placeholder="TrxID (পরিশোধের ক্ষেত্রে)"
                                className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono w-full sm:w-40"
                              />
                              <input
                                type="text"
                                maxLength={FIELD_LIMITS.NOTE_MAX}
                                value={noteDrafts[w.id] || ''}
                                onChange={(e) =>
                                  setNoteDrafts((p) => ({
                                    ...p,
                                    [w.id]: e.target.value,
                                  }))
                                }
                                placeholder="নোট (ঐচ্ছিক)"
                                className="px-3 py-2 border border-slate-200 rounded-lg text-xs w-full sm:w-32"
                              />
                              <button
                                disabled={busy}
                                onClick={() =>
                                  void handleWithdrawalDecision(w, 'paid')
                                }
                                className="px-3.5 py-2 bg-[#047857] hover:bg-[#065F46] text-white text-xs font-semibold rounded-lg disabled:opacity-50 whitespace-nowrap"
                              >
                                পরিশোধিত
                              </button>
                              <button
                                disabled={busy}
                                onClick={() =>
                                  void handleWithdrawalDecision(w, 'rejected')
                                }
                                className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold rounded-lg disabled:opacity-50 whitespace-nowrap"
                              >
                                বাতিল ও রিফান্ড
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ---------- Banners Tab ---------- */}
          {tab === 'banners' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <form
                onSubmit={(e) => void handleBannerSubmit(e)}
                className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
              >
                <h2 className="text-base font-bold text-slate-900">
                  নতুন ব্যানার যোগ করুন
                </h2>
                <p className="text-xs text-slate-500">
                  স্টোরফ্রন্টের মূল অংশে অফার ও ক্যাম্পেইন ব্যানার হিসেবে প্রদর্শিত হবে।
                </p>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    ব্যানার শিরোনাম (ঐচ্ছিক)
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.BANNER_TITLE_MAX}
                    value={bannerTitle}
                    onChange={(e) => setBannerTitle(e.target.value)}
                    placeholder="যেমন: ঈদ স্পেশাল রিসেলার অফার"
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#047857]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    উপ-শিরোনাম (ঐচ্ছিক)
                  </label>
                  <input
                    type="text"
                    maxLength={FIELD_LIMITS.BANNER_SUBTITLE_MAX}
                    value={bannerSubtitle}
                    onChange={(e) => setBannerSubtitle(e.target.value)}
                    placeholder="যেমন: প্রতিটি পণ্যে বাড়তি কমিশন পান"
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#047857]"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-medium text-slate-700">
                    ব্যানার ছবি *
                  </label>
                  {bannerImageUrl && (
                    <div className="relative aspect-[16/9] rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                      <ProductImage src={bannerImageUrl} alt="ব্যানার প্রিভিউ" />
                      <button
                        type="button"
                        onClick={() => setBannerImageUrl('')}
                        aria-label="ছবি মুছুন"
                        className="absolute top-2 right-2 p-1 rounded-full bg-slate-900/75 text-white hover:bg-rose-600"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                  <label className="flex items-center justify-center gap-2 w-full py-2.5 px-4 border-2 border-dashed border-[#047857]/40 bg-emerald-50/50 hover:bg-emerald-50 text-[#047857] text-xs font-semibold rounded-lg cursor-pointer">
                    <ImagePlus className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {uploadingBanner
                        ? 'ছবি প্রসেস হচ্ছে...'
                        : 'ফোন গ্যালারি থেকে ব্যানার আপলোড করুন'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingBanner}
                      onChange={(e) => void handleBannerPhoto(e)}
                      className="sr-only"
                    />
                  </label>
                  <input
                    type="url"
                    value={bannerImageUrl.startsWith('data:') ? '' : bannerImageUrl}
                    onChange={(e) => setBannerImageUrl(e.target.value)}
                    placeholder="অথবা https://... ব্যানার লিংক দিন"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#047857]"
                  />
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bannerActive}
                    onChange={(e) => setBannerActive(e.target.checked)}
                    className="w-4 h-4 accent-[#047857]"
                  />
                  <span>স্টোরফ্রন্টে সক্রিয় রাখুন</span>
                </label>

                {bannerError && (
                  <p className="text-xs font-medium text-rose-700" role="alert">
                    {bannerError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={savingBanner || uploadingBanner}
                  className="w-full py-2.5 px-4 bg-[#047857] hover:bg-[#065F46] text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60"
                >
                  {savingBanner ? 'যোগ হচ্ছে...' : 'ব্যানার প্রকাশ করুন'}
                </button>
              </form>

              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
                {banners.length === 0 ? (
                  <p className="p-10 text-center text-sm text-slate-500">
                    এখনো কোনো কাস্টম ব্যানার যোগ করা হয়নি।
                  </p>
                ) : (
                  <div className="divide-y divide-slate-200">
                    {banners.map((b) => (
                      <div
                        key={b.id}
                        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="w-24 h-14 rounded-lg overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                            <ProductImage src={b.imageUrl} alt={b.title || 'ব্যানার'} />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 truncate">
                              {b.title || 'শিরোনামহীন ব্যানার'}
                            </p>
                            {b.subtitle && (
                              <p className="text-xs text-slate-500 truncate">
                                {b.subtitle}
                              </p>
                            )}
                            <p className="text-[11px] font-medium mt-0.5">
                              <span
                                className={
                                  b.isActive ? 'text-emerald-700' : 'text-slate-500'
                                }
                              >
                                {b.isActive ? 'সক্রিয়' : 'বন্ধ'}
                              </span>
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              void onSaveBanner({
                                id: b.id,
                                title: b.title,
                                subtitle: b.subtitle,
                                imageUrl: b.imageUrl,
                                isActive: !b.isActive,
                              })
                            }
                            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-medium rounded-lg whitespace-nowrap"
                          >
                            {b.isActive ? 'বন্ধ করুন' : 'চালু করুন'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void onDeleteBanner(b.id)}
                            aria-label="ব্যানার মুছুন"
                            className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ---------- Notices Tab ---------- */}
          {tab === 'notices' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <form
                onSubmit={(e) => void handleNoticeSubmit(e)}
                className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
              >
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-[#047857]" aria-hidden="true" />
                  <h2 className="text-base font-bold text-slate-900">
                    রিসেলারদের জন্য অফার নোটিশ পাঠান
                  </h2>
                </div>
                <p className="text-xs text-slate-500">
                  এখান থেকে ছবিসহ অফার বা জরুরি নোটিশ দিলে সকল রিসেলারের ফোনে সরাসরি পৌঁছে যাবে।
                </p>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    নোটিশের শিরোনাম *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.NOTICE_TITLE_MAX}
                    value={noticeTitle}
                    onChange={(e) => setNoticeTitle(e.target.value)}
                    placeholder="যেমন: আজ রাত ১২টা পর্যন্ত বিশেষ অফার!"
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#047857]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    বিস্তারিত বার্তা *
                  </label>
                  <textarea
                    rows={4}
                    required
                    maxLength={FIELD_LIMITS.NOTICE_MESSAGE_MAX}
                    value={noticeMessage}
                    onChange={(e) => setNoticeMessage(e.target.value)}
                    placeholder="অফার বা ঘোষণার বিস্তারিত তথ্য লিখুন..."
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#047857]"
                  />
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-medium text-slate-700">
                    নোটিশের ছবি (ঐচ্ছিক)
                  </label>
                  {noticeImageUrl && (
                    <div className="relative aspect-[16/9] rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                      <ProductImage src={noticeImageUrl} alt="নোটিশ ছবি" />
                      <button
                        type="button"
                        onClick={() => setNoticeImageUrl('')}
                        aria-label="ছবি মুছুন"
                        className="absolute top-2 right-2 p-1 rounded-full bg-slate-900/75 text-white hover:bg-rose-600"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                  <label className="flex items-center justify-center gap-2 w-full py-2.5 px-4 border-2 border-dashed border-[#047857]/40 bg-emerald-50/50 hover:bg-emerald-50 text-[#047857] text-xs font-semibold rounded-lg cursor-pointer">
                    <ImagePlus className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {uploadingNoticeImg
                        ? 'ছবি প্রসেস হচ্ছে...'
                        : 'গ্যালারি থেকে নোটিশের ছবি যোগ করুন'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingNoticeImg}
                      onChange={(e) => void handleNoticePhoto(e)}
                      className="sr-only"
                    />
                  </label>
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={noticeActive}
                    onChange={(e) => setNoticeActive(e.target.checked)}
                    className="w-4 h-4 accent-[#047857]"
                  />
                  <span>সকল রিসেলারের কাছে লাইভ পাঠান</span>
                </label>

                {noticeError && (
                  <p className="text-xs font-medium text-rose-700" role="alert">
                    {noticeError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={savingNotice || uploadingNoticeImg}
                  className="w-full py-2.5 px-4 bg-[#047857] hover:bg-[#065F46] text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60"
                >
                  {savingNotice ? 'পাঠানো হচ্ছে...' : 'সকল রিসেলারকে নোটিশ পাঠান'}
                </button>
              </form>

              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
                {notices.length === 0 ? (
                  <p className="p-10 text-center text-sm text-slate-500">
                    এখনো কোনো নোটিশ পাঠানো হয়নি।
                  </p>
                ) : (
                  <div className="divide-y divide-slate-200">
                    {notices.map((n) => (
                      <div
                        key={n.id}
                        className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                      >
                        <div className="flex items-start gap-3.5 min-w-0">
                          {n.imageUrl && (
                            <div className="w-20 h-16 rounded-lg overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                              <ProductImage src={n.imageUrl} alt={n.title} />
                            </div>
                          )}
                          <div className="min-w-0 space-y-1">
                            <p className="text-sm font-semibold text-slate-900">
                              {n.title}
                            </p>
                            <p className="text-xs text-slate-600 line-clamp-2">
                              {n.message}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {formatDateTimeBn(n.createdAt)} ·{' '}
                              <span
                                className={
                                  n.isActive
                                    ? 'text-emerald-700 font-semibold'
                                    : 'text-slate-500'
                                }
                              >
                                {n.isActive ? 'সক্রিয়' : 'বন্ধ'}
                              </span>
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              void onSaveNotice({
                                id: n.id,
                                title: n.title,
                                message: n.message,
                                imageUrl: n.imageUrl,
                                isActive: !n.isActive,
                              })
                            }
                            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-medium rounded-lg whitespace-nowrap"
                          >
                            {n.isActive ? 'বন্ধ করুন' : 'চালু করুন'}
                          </button>
                          <button
                            type="button"
                            onClick={() => void onDeleteNotice(n.id)}
                            aria-label="নোটিশ মুছুন"
                            className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ---------- Resellers Tab ---------- */}
          {tab === 'resellers' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[820px]">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-3.5 px-4">রিসেলার ও আইডি</th>
                      <th className="py-3.5 px-4">ফোন ও WhatsApp</th>
                      <th className="py-3.5 px-4 text-right">অর্ডার</th>
                      <th className="py-3.5 px-4 text-right">কার্ড ব্যালেন্স</th>
                      <th className="py-3.5 px-4 text-right">মোট আয়</th>
                      <th className="py-3.5 px-4">অবস্থা</th>
                      <th className="py-3.5 px-4 text-right">নিয়ন্ত্রণ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {resellers.map((r) => (
                      <tr key={r.uid} className="hover:bg-slate-50/70">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full overflow-hidden bg-slate-100 border border-slate-200 shrink-0 flex items-center justify-center text-xs font-bold text-slate-500">
                              {r.photoUrl ? (
                                <img
                                  src={r.photoUrl}
                                  alt={r.displayName}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                r.displayName.slice(0, 1)
                              )}
                            </div>
                            <div>
                              <p className="font-semibold text-slate-900">
                                {r.displayName}
                                {r.shopName ? (
                                  <span className="text-xs font-normal text-slate-500 ml-1.5">
                                    ({r.shopName})
                                  </span>
                                ) : null}
                              </p>
                              <p className="font-mono text-xs text-slate-500 tabular-nums">
                                {r.resellerId} ·{' '}
                                {r.role === 'admin' ? 'অ্যাডমিন' : 'রিসেলার'}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="text-xs text-slate-800 font-mono tabular-nums">
                            ফোন: {r.phone || '—'}
                          </p>
                          <p className="text-xs text-[#047857] font-mono tabular-nums">
                            WA: {r.whatsapp || '—'}
                          </p>
                          <p className="text-[11px] text-slate-500">{r.email}</p>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-800">
                          {r.ordersCount}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-nums text-[#047857]">
                          {formatBDT(r.profitBalance)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                          {formatBDT(r.totalEarned)}
                        </td>
                        <td className="py-3.5 px-4 font-medium">
                          <span
                            className={
                              r.isActive ? 'text-emerald-700' : 'text-rose-700'
                            }
                          >
                            {r.isActive ? 'সক্রিয়' : 'বন্ধ'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {r.role !== 'admin' ? (
                            <button
                              onClick={() =>
                                void onToggleResellerActive(r.uid, !r.isActive)
                              }
                              className="text-xs font-semibold text-slate-700 hover:text-slate-900 underline underline-offset-2"
                            >
                              {r.isActive ? 'বন্ধ করুন' : 'চালু করুন'}
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* ---------- Add / Edit Product Modal ---------- */}
      {productModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-xl border border-slate-200 w-full max-w-2xl my-auto max-h-[92vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <h2 className="text-lg font-bold text-slate-900">
                {formState.id ? 'পণ্য সম্পাদনা করুন' : 'নতুন পণ্য যোগ করুন'}
              </h2>
              <button
                onClick={() => setProductModalOpen(false)}
                className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg"
                aria-label="বন্ধ করুন"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => void handleProductSubmit(e)}
              className="p-6 space-y-5 overflow-y-auto"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    পণ্যের নাম
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.NAME_MAX}
                    value={formState.name}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, name: e.target.value }))
                    }
                    placeholder="যেমন: প্রিমিয়াম কটন লিনেন পাঞ্জাবি"
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#047857]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    ক্যাটাগরি
                  </label>
                  <select
                    value={formState.category}
                    onChange={(e) =>
                      setFormState((s) => ({
                        ...s,
                        category: e.target.value as ProductCategory,
                      }))
                    }
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#047857]"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {CATEGORY_LABELS[c]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    SKU কোড
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.SKU_MAX}
                    value={formState.sku}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, sku: e.target.value }))
                    }
                    placeholder="SWD-101"
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#047857]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    প্রোডাক্ট প্রাইস / বিক্রয় মূল্য (৳)
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={formState.productPrice}
                    onChange={(e) =>
                      setFormState((s) => ({
                        ...s,
                        productPrice: Number(e.target.value),
                      }))
                    }
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#047857]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    রিসেলার প্রাইস / পাইকারি মূল্য (৳)
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={formState.resellerPrice}
                    onChange={(e) =>
                      setFormState((s) => ({
                        ...s,
                        resellerPrice: Number(e.target.value),
                      }))
                    }
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#047857]"
                  />
                </div>

                <div className="sm:col-span-2 bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 flex items-center justify-between text-sm">
                  <span className="text-slate-600">
                    রিসেলারের প্রতি পিস নির্ধারিত লাভ:
                  </span>
                  <span className="font-mono font-bold text-[#047857] tabular-nums">
                    +{formatBDT(profitPreview)}
                  </span>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    স্টক পরিমাণ
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={formState.stock}
                    onChange={(e) =>
                      setFormState((s) => ({
                        ...s,
                        stock: Number(e.target.value),
                      }))
                    }
                    className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#047857]"
                  />
                </div>

                <div className="flex items-center pt-6">
                  <label className="inline-flex items-center gap-2.5 cursor-pointer text-sm font-medium text-slate-800">
                    <input
                      type="checkbox"
                      checked={formState.isActive}
                      onChange={(e) =>
                        setFormState((s) => ({
                          ...s,
                          isActive: e.target.checked,
                        }))
                      }
                      className="w-4 h-4 accent-[#047857]"
                    />
                    <span>ক্যাটালগে সক্রিয় রাখুন</span>
                  </label>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-sm font-medium text-slate-700">
                    পণ্যের ছবি গ্যালারি (১ থেকে সর্বোচ্চ {FIELD_LIMITS.MAX_PRODUCT_IMAGES}টি)
                  </label>
                  <span className="text-xs font-mono text-slate-500 tabular-nums">
                    {currentImages.length}/{FIELD_LIMITS.MAX_PRODUCT_IMAGES}টি নির্বাচিত
                  </span>
                </div>

                {/* Selected Gallery Thumbnails (up to 6) */}
                {currentImages.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                    {currentImages.map((img, idx) => (
                      <div
                        key={`${img.slice(0, 28)}-${idx}`}
                        className={`relative aspect-square rounded-lg overflow-hidden border-2 bg-slate-100 ${
                          idx === 0 ? 'border-[#047857]' : 'border-slate-200'
                        }`}
                      >
                        <ProductImage src={img} alt={`ছবি ${idx + 1}`} />
                        <button
                          type="button"
                          onClick={() =>
                            updateImages(currentImages.filter((_, i) => i !== idx))
                          }
                          aria-label={`ছবি ${idx + 1} মুছুন`}
                          className="absolute top-1 right-1 p-1 rounded-full bg-slate-900/75 text-white hover:bg-rose-600 transition-colors"
                        >
                          <X className="w-3 h-3" />
                        </button>
                        {idx === 0 ? (
                          <span className="absolute bottom-0 inset-x-0 bg-[#047857]/90 text-white text-[10px] font-semibold text-center py-0.5">
                            প্রচ্ছদ
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              const reordered = [
                                img,
                                ...currentImages.filter((_, i) => i !== idx),
                              ];
                              updateImages(reordered);
                            }}
                            className="absolute bottom-0 inset-x-0 bg-slate-900/70 hover:bg-slate-900 text-white text-[10px] font-medium text-center py-0.5"
                          >
                            প্রচ্ছদ করুন
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Phone Gallery Upload Button */}
                <label
                  className={`flex items-center justify-center gap-2.5 w-full py-3 px-4 border-2 border-dashed rounded-xl text-sm font-semibold transition-colors ${
                    currentImages.length >= FIELD_LIMITS.MAX_PRODUCT_IMAGES ||
                    uploadingImages
                      ? 'border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed'
                      : 'border-[#047857]/40 bg-emerald-50/50 hover:bg-emerald-50 text-[#047857] cursor-pointer'
                  }`}
                >
                  <ImagePlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {uploadingImages
                      ? 'ছবি প্রসেস হচ্ছে...'
                      : currentImages.length >= FIELD_LIMITS.MAX_PRODUCT_IMAGES
                      ? `সর্বোচ্চ ${FIELD_LIMITS.MAX_PRODUCT_IMAGES}টি ছবি যুক্ত হয়েছে`
                      : 'ফোন গ্যালারি থেকে ছবি নির্বাচন করুন (৫-৬টি পর্যন্ত)'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={
                      uploadingImages ||
                      currentImages.length >= FIELD_LIMITS.MAX_PRODUCT_IMAGES
                    }
                    onChange={(e) => void handleGalleryUpload(e)}
                    className="sr-only"
                  />
                </label>

                {/* Studio Presets */}
                <div>
                  <p className="text-xs text-slate-500 mb-1.5">
                    অথবা স্টুডিও নমুনা ছবি যোগ করুন:
                  </p>
                  <div className="grid grid-cols-5 gap-2">
                    {PRESET_PRODUCT_IMAGES.map((img) => {
                      const selected = currentImages.includes(img.url);
                      return (
                        <button
                          key={img.url}
                          type="button"
                          onClick={() => handleTogglePresetImage(img.url)}
                          className={`aspect-[4/3] rounded-lg overflow-hidden border-2 transition-colors ${
                            selected
                              ? 'border-[#047857]'
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                          title={img.label}
                        >
                          <ProductImage src={img.url} alt={img.label} />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Optional HTTPS URL Adder */}
                <div className="flex items-center gap-2">
                  <input
                    type="url"
                    value={urlDraft}
                    onChange={(e) => setUrlDraft(e.target.value)}
                    placeholder="ঐচ্ছিক: https://... ছবির লিংক দিন"
                    className="flex-1 px-3.5 py-2 border border-slate-200 rounded-lg text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#047857]"
                  />
                  <button
                    type="button"
                    onClick={handleAddImageUrl}
                    disabled={
                      !urlDraft.trim() ||
                      currentImages.length >= FIELD_LIMITS.MAX_PRODUCT_IMAGES
                    }
                    className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg disabled:opacity-50 whitespace-nowrap"
                  >
                    + লিংক যোগ
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  বিবরণ
                </label>
                <textarea
                  rows={3}
                  maxLength={FIELD_LIMITS.DESCRIPTION_MAX}
                  value={formState.description}
                  onChange={(e) =>
                    setFormState((s) => ({ ...s, description: e.target.value }))
                  }
                  placeholder="পণ্যের বৈশিষ্ট্য, সাইজ বা রঙ লিখুন..."
                  className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#047857]"
                />
              </div>

              {formError && (
                <p className="text-sm text-rose-700 font-medium" role="alert">
                  {formError}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="px-6 py-2.5 bg-[#047857] hover:bg-[#065F46] text-white text-sm font-semibold rounded-lg disabled:opacity-60"
                >
                  {savingProduct ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
