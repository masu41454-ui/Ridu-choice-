import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ImageDown,
  Search,
  ShoppingBag,
  X,
} from 'lucide-react';
import {
  BRAND_LOGO_URL,
  BRAND_NAME,
  CATEGORY_LABELS,
  HERO_BANNER_IMAGE,
  Product,
  ProductCategory,
  SAMPLE_SEED_PRODUCTS,
  StoreBanner,
} from '../types/models';
import { formatBDT } from '../lib/format';
import { copyTextSafely, downloadImageFile } from '../lib/imageDownload';
import { downloadCatalogPdf } from '../lib/pdfGenerator';
import { productMatchesSearch } from '../lib/smartSearch';
import { ProductGalleryModal } from './ProductGalleryModal';
import { ProductImage } from './ProductImage';

interface StorefrontViewProps {
  products: Product[];
  banners: StoreBanner[];
  loading: boolean;
  isAdmin: boolean;
  isSignedIn: boolean;
  onSelectProduct: (product: Product) => void;
  onGoToWallet: () => void;
  onGoToAdmin: () => void;
  onSeedProducts: () => Promise<void>;
  seeding: boolean;
  onSignIn: () => void;
}

const ALL_CATEGORIES: Array<'all' | ProductCategory> = [
  'all',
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

export function StorefrontView({
  products,
  banners,
  loading,
  isAdmin,
  isSignedIn,
  onSelectProduct,
  onGoToWallet,
  onGoToAdmin,
  onSeedProducts,
  seeding,
  onSignIn,
}: StorefrontViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<
    'all' | ProductCategory
  >('all');
  const [searchText, setSearchText] = useState('');
  const [exportingPdf, setExportingPdf] = useState(false);
  const [galleryProduct, setGalleryProduct] = useState<
    (Product & { isPreview?: boolean }) | null
  >(null);
  const [bannerIdx, setBannerIdx] = useState(0);
  const [copiedCardKey, setCopiedCardKey] = useState<string | null>(null);
  const [savingCardId, setSavingCardId] = useState<string | null>(null);

  useEffect(() => {
    setBannerIdx(0);
  }, [banners.length]);

  useEffect(() => {
    if (banners.length <= 1) return;
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const timer = window.setInterval(() => {
      setBannerIdx((i) => (i + 1) % banners.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [banners.length]);

  const isPreviewMode = !loading && products.length === 0;

  const displayItems: Array<Product & { isPreview?: boolean }> = useMemo(() => {
    if (products.length > 0) {
      return products;
    }
    return SAMPLE_SEED_PRODUCTS.map((item, idx) => ({
      ...item,
      id: `preview-${idx}`,
      createdBy: 'system',
      isPreview: true,
    }));
  }, [products]);

  const filteredProducts = useMemo(() => {
    return displayItems.filter((item) => {
      const catMatch =
        selectedCategory === 'all' || item.category === selectedCategory;
      const textMatch = productMatchesSearch(item, searchText);
      return catMatch && textMatch;
    });
  }, [displayItems, selectedCategory, searchText]);

  const scrollToCatalog = () => {
    document
      .getElementById('product-catalog')
      ?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleDownloadCatalog = async () => {
    setExportingPdf(true);
    try {
      await downloadCatalogPdf(filteredProducts);
    } finally {
      setExportingPdf(false);
    }
  };

  return (
    <div className="space-y-16">
      {/* Hero Showcase Split */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-center py-4 lg:py-8">
            <div className="inline-flex items-center gap-2.5 mb-3">
              <img
                src={BRAND_LOGO_URL}
                alt={BRAND_NAME}
                className="w-7 h-7 rounded-full object-cover border border-[#D4AF37] bg-black shrink-0"
              />
              <span className="text-sm font-semibold tracking-wider text-[#047857]">
                {BRAND_NAME} · রিসেলার প্ল্যাটফর্ম
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold text-slate-900 leading-[1.18] tracking-tight text-balance mb-5">
              পণ্য নিন পাইকারি দামে, লাভ তুলুন নিজের কার্ডে
            </h1>
            <p className="text-base text-slate-600 leading-relaxed max-w-xl mb-8">
              আপনার কাস্টমারের জন্য অর্ডার দিন সরাসরি {BRAND_NAME} ক্যাটালগ থেকে। প্রতিটি সফল অর্ডারের প্রফিট স্বয়ংক্রিয়ভাবে আপনার রিসেলার কার্ডে যুক্ত হবে এবং বিকাশ, নগদ বা রকেটে উইথড্র করতে পারবেন।
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={scrollToCatalog}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#047857] hover:bg-[#065F46] text-white text-sm font-semibold rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] focus-visible:ring-offset-2"
              >
                <span>পণ্য দেখুন</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                onClick={isSignedIn ? onGoToWallet : onSignIn}
                className="px-6 py-3 bg-white border border-slate-300 hover:border-slate-400 text-slate-900 text-sm font-semibold rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857]"
              >
                {isSignedIn ? 'প্রফিট কার্ড দেখুন' : 'রিসেলার আইডি খুলুন'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 relative rounded-xl overflow-hidden bg-slate-200 min-h-[280px] sm:min-h-[360px] lg:min-h-[400px]">
            {banners.length > 0 ? (
              <>
                <ProductImage
                  src={banners[bannerIdx]?.imageUrl || HERO_BANNER_IMAGE}
                  alt={banners[bannerIdx]?.title || `${BRAND_NAME} ব্যানার`}
                  className="w-full h-full object-cover lg:h-full"
                />
                {(banners[bannerIdx]?.title || banners[bannerIdx]?.subtitle) && (
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-5 sm:p-6 text-white">
                    {banners[bannerIdx].title && (
                      <p className="text-lg sm:text-xl font-bold tracking-tight">
                        {banners[bannerIdx].title}
                      </p>
                    )}
                    {banners[bannerIdx].subtitle && (
                      <p className="text-xs sm:text-sm text-slate-200 mt-1">
                        {banners[bannerIdx].subtitle}
                      </p>
                    )}
                  </div>
                )}
                {banners.length > 1 && (
                  <>
                    <button
                      type="button"
                      aria-label="আগের ব্যানার"
                      onClick={() =>
                        setBannerIdx(
                          (i) => (i - 1 + banners.length) % banners.length
                        )
                      }
                      className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/90 hover:bg-white text-slate-900 shadow-sm"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="পরের ব্যানার"
                      onClick={() =>
                        setBannerIdx((i) => (i + 1) % banners.length)
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/90 hover:bg-white text-slate-900 shadow-sm"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <div className="absolute top-3 right-3 flex items-center gap-1.5 bg-black/40 px-2.5 py-1.5 rounded-full">
                      {banners.map((b, idx) => (
                        <button
                          key={b.id}
                          type="button"
                          aria-label={`ব্যানার ${idx + 1}`}
                          onClick={() => setBannerIdx(idx)}
                          className={`h-2 rounded-full transition-all ${
                            idx === bannerIdx
                              ? 'w-5 bg-white'
                              : 'w-2 bg-white/55 hover:bg-white/80'
                          }`}
                        />
                      ))}
                    </div>
                  </>
                )}
              </>
            ) : (
              <ProductImage
                src={HERO_BANNER_IMAGE}
                alt={`${BRAND_NAME} ক্যাটালগের প্রিমিয়াম পণ্যসমূহ`}
                className="w-full h-full object-cover lg:h-full"
              />
            )}
          </div>
        </div>

        {/* Full-width quiet 3-step summary strip */}
        <div className="mt-10 pt-8 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8">
          <div>
            <p className="font-mono text-xs text-slate-500 mb-1">01</p>
            <h2 className="text-[15px] font-semibold text-slate-900 mb-1">
              রিসেলার প্রাইস দেখুন
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              প্রতিটি পণ্যে প্রোডাক্ট প্রাইস, রিসেলার প্রাইস এবং প্রতি পিসে সম্ভাব্য লাভ স্পষ্টভাবে লেখা থাকে।
            </p>
          </div>
          <div>
            <p className="font-mono text-xs text-slate-500 mb-1">02</p>
            <h2 className="text-[15px] font-semibold text-slate-900 mb-1">
              কাস্টমারের নামে অর্ডার
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              নিজের পছন্দের বিক্রয় মূল্য বসিয়ে কাস্টমারের ঠিকানা ও ফোন নম্বর দিয়ে সরাসরি অর্ডার সাবমিট করুন।
            </p>
          </div>
          <div>
            <p className="font-mono text-xs text-slate-500 mb-1">03</p>
            <h2 className="text-[15px] font-semibold text-slate-900 mb-1">
              বিকাশ · নগদ · রকেট উইথড্র
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              অর্ডার সম্পন্ন হলে লাভ যুক্ত হবে আপনার রিসেলার কার্ডে; ৳৪০০ হলেই মোবাইল ব্যাংকিংয়ে টাকা তুলুন।
            </p>
          </div>
        </div>
      </section>

      {/* Catalog Section */}
      <section
        id="product-catalog"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              পণ্য ক্যাটালগ
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              {isPreviewMode
                ? 'ক্যাটালগে এখনো লাইভ পণ্য প্রকাশিত হয়নি — নিচে নমুনা প্রদর্শনী দেখানো হচ্ছে।'
                : `মোট ${filteredProducts.length} টি পণ্য পাওয়া গেছে`}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full md:w-auto">
            <div className="relative w-full sm:w-72">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="যেকোনো নামে খুঁজুন (বাংলা / English)..."
                className="w-full pl-9 pr-9 py-2.5 bg-white border border-slate-200 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#047857] focus:border-transparent"
              />
              {searchText && (
                <button
                  type="button"
                  onClick={() => setSearchText('')}
                  aria-label="সার্চ মুছুন"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              disabled={exportingPdf || filteredProducts.length === 0}
              onClick={() => void handleDownloadCatalog()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-slate-300 hover:border-slate-400 text-slate-800 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <Download className="w-4 h-4 text-[#047857]" aria-hidden="true" />
              <span>{exportingPdf ? 'PDF তৈরি হচ্ছে...' : 'ক্যাটালগ PDF'}</span>
            </button>
          </div>
        </div>

        {/* Admin quick-publish bar when DB catalog is empty */}
        {isPreviewMode && isAdmin && (
          <div className="mb-8 bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-[15px] font-semibold text-slate-900">
                আপনার ক্যাটালগ এখনো খালি আছে
              </h3>
              <p className="text-sm text-slate-600 mt-0.5">
                এক ক্লিকে এই ৫টি নমুনা পণ্য লাইভ ডাটাবেজে যোগ করুন অথবা অ্যাডমিন প্যানেল থেকে নতুন পণ্য তৈরি করুন।
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                onClick={() => void onSeedProducts()}
                disabled={seeding}
                className="px-4 py-2.5 bg-[#047857] hover:bg-[#065F46] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                {seeding ? 'যুক্ত হচ্ছে...' : 'নমুনা পণ্য যুক্ত করুন'}
              </button>
              <button
                onClick={onGoToAdmin}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                অ্যাডমিন প্যানেল
              </button>
            </div>
          </div>
        )}

        {/* Interactive Category Segmented Filter Bar */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-8 border-b border-slate-200">
          {ALL_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 text-sm font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                {cat === 'all' ? 'সকল পণ্য' : CATEGORY_LABELS[cat]}
              </button>
            );
          })}
        </div>

        {/* Loading skeleton */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/3] bg-slate-200" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-24 bg-slate-200 rounded" />
                  <div className="h-5 w-3/4 bg-slate-200 rounded" />
                  <div className="h-10 w-full bg-slate-100 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
            <ShoppingBag
              className="w-8 h-8 text-slate-300 mx-auto mb-3"
              aria-hidden="true"
            />
            <h3 className="text-base font-semibold text-slate-900 mb-1">
              কোনো পণ্য পাওয়া যায়নি
            </h3>
            <p className="text-sm text-slate-600">
              অন্য ক্যাটাগরি নির্বাচন করুন বা সার্চ টেক্সট পরিবর্তন করুন।
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
            {filteredProducts.map((product) => {
              const profitPerUnit = Math.max(
                0,
                product.productPrice - product.resellerPrice
              );
              const outOfStock = product.stock <= 0;

              const galleryCount =
                product.imageUrls && product.imageUrls.length > 0
                  ? product.imageUrls.length
                  : 1;

              return (
                <article
                  key={product.id}
                  className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
                >
                  <button
                    type="button"
                    onClick={() => setGalleryProduct(product)}
                    className="aspect-[4/3] bg-slate-100 overflow-hidden block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#047857]"
                    aria-label={`${product.name} এর ছবি ও বিস্তারিত দেখুন`}
                  >
                    <ProductImage
                      src={product.imageUrl}
                      alt={product.name}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </button>

                  <div className="p-5 flex flex-col flex-1">
                    {/* Clean unboxed metadata */}
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-1.5">
                      <span>{CATEGORY_LABELS[product.category]}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {outOfStock ? 'স্টক শেষ' : `স্টক ${product.stock}`}
                      </span>
                      {galleryCount > 1 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <button
                            type="button"
                            onClick={() => setGalleryProduct(product)}
                            className="text-[#047857] hover:underline font-medium tabular-nums"
                          >
                            {galleryCount}টি ছবি
                          </button>
                        </>
                      )}
                      {product.isPreview && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>নমুনা</span>
                        </>
                      )}
                    </div>

                    <h3 className="text-[17px] font-semibold text-slate-900 leading-snug mb-2">
                      {product.name}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed line-clamp-2 mb-4">
                      {product.description}
                    </p>

                    {/* Reseller quick copy & save tools */}
                    <div className="flex flex-wrap items-center gap-1.5 mb-4">
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await copyTextSafely(product.name);
                          if (ok) {
                            setCopiedCardKey(`name-${product.id}`);
                            window.setTimeout(() => setCopiedCardKey(null), 1600);
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-[11px] font-medium text-slate-700 whitespace-nowrap shrink-0"
                      >
                        {copiedCardKey === `name-${product.id}` ? (
                          <Check className="w-3 h-3 text-[#047857]" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3 h-3 text-slate-500" aria-hidden="true" />
                        )}
                        <span>
                          {copiedCardKey === `name-${product.id}`
                            ? 'নাম কপি হয়েছে'
                            : 'নাম কপি'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={async () => {
                          const details = [
                            product.name,
                            product.description,
                            `মূল্য: ${formatBDT(product.productPrice)}`,
                          ]
                            .filter(Boolean)
                            .join('\n');
                          const ok = await copyTextSafely(details);
                          if (ok) {
                            setCopiedCardKey(`desc-${product.id}`);
                            window.setTimeout(() => setCopiedCardKey(null), 1600);
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-[11px] font-medium text-slate-700 whitespace-nowrap shrink-0"
                      >
                        {copiedCardKey === `desc-${product.id}` ? (
                          <Check className="w-3 h-3 text-[#047857]" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3 h-3 text-slate-500" aria-hidden="true" />
                        )}
                        <span>
                          {copiedCardKey === `desc-${product.id}`
                            ? 'বিবরণ কপি হয়েছে'
                            : 'বিবরণ কপি'}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={savingCardId === product.id}
                        onClick={async () => {
                          setSavingCardId(product.id);
                          try {
                            await downloadImageFile(product.imageUrl, product.name, 0);
                          } finally {
                            setSavingCardId(null);
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-[11px] font-medium text-slate-700 whitespace-nowrap shrink-0 disabled:opacity-60"
                      >
                        <ImageDown className="w-3 h-3 text-[#047857]" aria-hidden="true" />
                        <span>
                          {savingCardId === product.id
                            ? 'সেভ হচ্ছে...'
                            : 'ছবি সেভ'}
                        </span>
                      </button>
                    </div>

                    {/* Structured price breakdown pinned to card bottom */}
                    <div className="mt-auto pt-4 border-t border-slate-100 space-y-3">
                      <div className="grid grid-cols-3 gap-2 text-sm">
                        <div>
                          <p className="text-xs text-slate-500">প্রোডাক্ট প্রাইস</p>
                          <p className="font-mono font-medium text-slate-600 tabular-nums mt-0.5">
                            {formatBDT(product.productPrice)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-slate-500">রিসেলার প্রাইস</p>
                          <p className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                            {formatBDT(product.resellerPrice)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-[#047857]">প্রতি পিস লাভ</p>
                          <p className="font-mono font-semibold text-[#047857] tabular-nums mt-0.5">
                            +{formatBDT(profitPerUnit)}
                          </p>
                        </div>
                      </div>

                      <button
                        disabled={outOfStock || Boolean(product.isPreview)}
                        onClick={() => onSelectProduct(product)}
                        className="w-full py-2.5 px-4 bg-[#047857] hover:bg-[#065F46] text-white text-sm font-semibold rounded-lg transition-colors disabled:bg-slate-200 disabled:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] focus-visible:ring-offset-2"
                      >
                        {product.isPreview
                          ? 'প্রকাশের অপেক্ষায়'
                          : outOfStock
                          ? 'স্টক শেষ'
                          : 'অর্ডার করুন'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {galleryProduct && (
        <ProductGalleryModal
          product={galleryProduct}
          onClose={() => setGalleryProduct(null)}
          onOrder={(p) => onSelectProduct(p)}
        />
      )}
    </div>
  );
}
