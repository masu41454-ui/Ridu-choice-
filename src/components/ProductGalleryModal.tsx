import { useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  X,
} from 'lucide-react';
import { CATEGORY_LABELS, Product } from '../types/models';
import { formatBDT } from '../lib/format';
import {
  copyTextSafely,
  downloadAllProductImages,
  downloadImageFile,
} from '../lib/imageDownload';
import { ProductImage } from './ProductImage';

interface ProductGalleryModalProps {
  product: Product & { isPreview?: boolean };
  onClose: () => void;
  onOrder: (product: Product) => void;
}

export function ProductGalleryModal({
  product,
  onClose,
  onOrder,
}: ProductGalleryModalProps) {
  const gallery =
    product.imageUrls && product.imageUrls.length > 0
      ? product.imageUrls
      : [product.imageUrl];

  const [activeIdx, setActiveIdx] = useState(0);
  const [copiedField, setCopiedField] = useState<'name' | 'details' | null>(null);
  const [savingPhoto, setSavingPhoto] = useState<'single' | 'all' | null>(null);
  const [savedNotice, setSavedNotice] = useState('');

  const currentImg = gallery[activeIdx] || product.imageUrl;
  const profitPerUnit = Math.max(
    0,
    product.productPrice - product.resellerPrice
  );
  const outOfStock = product.stock <= 0;

  const handleCopyName = async () => {
    const ok = await copyTextSafely(product.name);
    if (ok) {
      setCopiedField('name');
      window.setTimeout(() => setCopiedField(null), 1800);
    }
  };

  const handleCopyDetails = async () => {
    const detailsText = [
      product.name,
      product.description,
      `মূল্য: ${formatBDT(product.productPrice)}`,
      `কোড: ${product.sku}`,
    ]
      .filter(Boolean)
      .join('\n\n');

    const ok = await copyTextSafely(detailsText);
    if (ok) {
      setCopiedField('details');
      window.setTimeout(() => setCopiedField(null), 1800);
    }
  };

  const handleSaveCurrent = async () => {
    setSavingPhoto('single');
    setSavedNotice('');
    try {
      const ok = await downloadImageFile(currentImg, product.name, activeIdx);
      if (ok) setSavedNotice('ছবি সেভ হয়েছে।');
    } finally {
      setSavingPhoto(null);
      window.setTimeout(() => setSavedNotice(''), 2200);
    }
  };

  const handleSaveAll = async () => {
    setSavingPhoto('all');
    setSavedNotice('');
    try {
      const count = await downloadAllProductImages(gallery, product.name);
      if (count > 0) setSavedNotice(`${count}টি ছবি সেভ হয়েছে।`);
    } finally {
      setSavingPhoto(null);
      window.setTimeout(() => setSavedNotice(''), 2500);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-[2px] p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gallery-modal-title"
    >
      <div className="bg-white rounded-xl border border-slate-200 w-full max-w-3xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <p className="text-xs text-slate-500">
              {CATEGORY_LABELS[product.category]} · SKU:{' '}
              <span className="font-mono">{product.sku}</span>
            </p>
            <h2
              id="gallery-modal-title"
              className="text-base sm:text-lg font-bold text-slate-900 truncate"
            >
              {product.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-6 items-start">
          {/* Gallery */}
          <div className="md:col-span-7 space-y-3">
            <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
              <ProductImage src={currentImg} alt={product.name} />

              {gallery.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="আগের ছবি"
                    onClick={() =>
                      setActiveIdx(
                        (idx) => (idx - 1 + gallery.length) % gallery.length
                      )
                    }
                    className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-white/90 hover:bg-white text-slate-800 shadow-sm"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="পরের ছবি"
                    onClick={() =>
                      setActiveIdx((idx) => (idx + 1) % gallery.length)
                    }
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-white/90 hover:bg-white text-slate-800 shadow-sm"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}
            </div>

            {gallery.length > 1 && (
              <div className="grid grid-cols-6 gap-2">
                {gallery.map((img, i) => (
                  <button
                    key={`${img.slice(0, 32)}-${i}`}
                    type="button"
                    onClick={() => setActiveIdx(i)}
                    className={`aspect-square rounded-lg overflow-hidden border-2 transition-colors ${
                      i === activeIdx
                        ? 'border-[#047857]'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <ProductImage src={img} alt={`${product.name} ${i + 1}`} />
                  </button>
                ))}
              </div>
            )}

            {/* Reseller quick save photo controls */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                disabled={savingPhoto !== null}
                onClick={() => void handleSaveCurrent()}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                <Download className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
                <span>
                  {savingPhoto === 'single' ? 'সেভ হচ্ছে...' : 'এই ছবি সেভ করুন'}
                </span>
              </button>
              {gallery.length > 1 && (
                <button
                  type="button"
                  disabled={savingPhoto !== null}
                  onClick={() => void handleSaveAll()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
                >
                  <Download className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
                  <span>
                    {savingPhoto === 'all'
                      ? 'সব সেভ হচ্ছে...'
                      : `সব ছবি সেভ (${gallery.length}টি)`}
                  </span>
                </button>
              )}
              {savedNotice && (
                <span className="text-xs font-medium text-[#047857]">
                  {savedNotice}
                </span>
              )}
            </div>
          </div>

          {/* Info, Copy Actions & Order CTA */}
          <div className="md:col-span-5 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopyName()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:border-slate-300 text-slate-800 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                {copiedField === 'name' ? (
                  <Check className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                )}
                <span>
                  {copiedField === 'name' ? 'নাম কপি হয়েছে' : 'পণ্যের নাম কপি'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => void handleCopyDetails()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:border-slate-300 text-slate-800 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                {copiedField === 'details' ? (
                  <Check className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                )}
                <span>
                  {copiedField === 'details'
                    ? 'বিস্তারিত কপি হয়েছে'
                    : 'বিবরণ কপি করুন'}
                </span>
              </button>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
              {product.description}
            </p>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>প্রোডাক্ট প্রাইস</span>
                <span className="font-mono font-semibold text-slate-800 tabular-nums">
                  {formatBDT(product.productPrice)}
                </span>
              </div>
              <div className="flex justify-between text-slate-800 font-semibold">
                <span>রিসেলার প্রাইস</span>
                <span className="font-mono tabular-nums">
                  {formatBDT(product.resellerPrice)}
                </span>
              </div>
              <div className="flex justify-between text-[#047857] font-bold pt-2 border-t border-slate-200">
                <span>প্রতি পিস লাভ</span>
                <span className="font-mono tabular-nums">
                  +{formatBDT(profitPerUnit)}
                </span>
              </div>
              <div className="flex justify-between text-xs text-slate-500 pt-1">
                <span>বর্তমান স্টক</span>
                <span className="font-mono tabular-nums">
                  {outOfStock ? 'স্টক শেষ' : `${product.stock} পিস`}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={outOfStock || Boolean(product.isPreview)}
              onClick={() => {
                onClose();
                onOrder(product);
              }}
              className="w-full py-3 px-4 bg-[#047857] hover:bg-[#065F46] text-white text-sm font-semibold rounded-lg transition-colors disabled:bg-slate-200 disabled:text-slate-500"
            >
              {product.isPreview
                ? 'প্রকাশের অপেক্ষায়'
                : outOfStock
                ? 'স্টক শেষ'
                : 'এই পণ্যটি অর্ডার করুন'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
