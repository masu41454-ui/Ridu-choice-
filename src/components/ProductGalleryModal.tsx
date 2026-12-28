import { useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { CATEGORY_LABELS, Product } from '../types/models';
import { formatBDT } from '../lib/format';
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
  const currentImg = gallery[activeIdx] || product.imageUrl;
  const profitPerUnit = Math.max(
    0,
    product.productPrice - product.resellerPrice
  );
  const outOfStock = product.stock <= 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-[2px] p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gallery-modal-title"
    >
      <div className="bg-white rounded-xl border border-slate-200 w-full max-w-3xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div>
            <p className="text-xs text-slate-500">
              {CATEGORY_LABELS[product.category]} · SKU:{' '}
              <span className="font-mono">{product.sku}</span>
            </p>
            <h2
              id="gallery-modal-title"
              className="text-lg font-bold text-slate-900"
            >
              {product.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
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
          </div>

          {/* Info & Order CTA */}
          <div className="md:col-span-5 space-y-5">
            <p className="text-sm text-slate-600 leading-relaxed">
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
