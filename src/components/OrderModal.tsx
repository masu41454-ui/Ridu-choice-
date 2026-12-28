import { FormEvent, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import {
  BD_PHONE_REGEX,
  CustomerArea,
  DELIVERY_CHARGES,
  FIELD_LIMITS,
  Product,
  UserProfile,
} from '../types/models';
import { formatBDT } from '../lib/format';
import { ProductImage } from './ProductImage';

interface OrderModalProps {
  product: Product;
  reseller: UserProfile;
  onClose: () => void;
  onSubmitOrder: (payload: {
    productId: string;
    quantity: number;
    sellingPrice: number;
    customerName: string;
    customerPhone: string;
    customerAddress: string;
    customerArea: CustomerArea;
    note: string;
  }) => Promise<void>;
}

export function OrderModal({
  product,
  reseller,
  onClose,
  onSubmitOrder,
}: OrderModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [sellingPrice, setSellingPrice] = useState(product.productPrice);
  const [customerArea, setCustomerArea] =
    useState<CustomerArea>('inside_dhaka');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const deliveryCharge = DELIVERY_CHARGES[customerArea];
  const safeSelling = Number.isFinite(sellingPrice) ? Math.round(sellingPrice) : 0;
  const expectedProfit = Math.max(
    0,
    (safeSelling - product.resellerPrice) * quantity
  );
  const totalCustomerBill = safeSelling * quantity + deliveryCharge;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (customerName.trim().length < 2) {
      setError('কাস্টমারের পূর্ণ নাম লিখুন (কমপক্ষে ২ অক্ষর)।');
      return;
    }
    if (!BD_PHONE_REGEX.test(customerPhone.trim())) {
      setError('সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।');
      return;
    }
    if (customerAddress.trim().length < FIELD_LIMITS.ADDRESS_MIN) {
      setError('ডেলিভারির সম্পূর্ণ ঠিকানা লিখুন।');
      return;
    }
    if (safeSelling < product.resellerPrice) {
      setError(
        `বিক্রয় মূল্য রিসেলার প্রাইস (${formatBDT(product.resellerPrice)}) এর কম হতে পারবে না।`
      );
      return;
    }
    if (quantity < 1 || quantity > Math.min(FIELD_LIMITS.MAX_QTY, Math.max(1, product.stock))) {
      setError('সঠিক পরিমাণ নির্বাচন করুন।');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitOrder({
        productId: product.id,
        quantity,
        sellingPrice: safeSelling,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerAddress: customerAddress.trim(),
        customerArea,
        note: note.trim(),
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'অর্ডার জমা দিতে সমস্যা হয়েছে। আবার চেষ্টা করুন।'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-modal-title"
    >
      <div className="bg-white rounded-xl border border-slate-200 w-full max-w-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2
              id="order-modal-title"
              className="text-lg font-bold text-slate-900"
            >
              নতুন রিসেলার অর্ডার
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
              রিসেলার আইডি: {reseller.resellerId}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="p-6 space-y-6 overflow-y-auto"
        >
          {/* Product Summary Row */}
          <div className="flex items-center gap-4 pb-5 border-b border-slate-100">
            <div className="w-20 h-16 rounded-lg overflow-hidden bg-slate-100 shrink-0">
              <ProductImage src={product.imageUrl} alt={product.name} />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="text-[15px] font-semibold text-slate-900 truncate">
                {product.name}
              </h3>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-1">
                <span className="font-mono tabular-nums">
                  প্রোডাক্ট প্রাইস: {formatBDT(product.productPrice)}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums font-medium text-slate-800">
                  রিসেলার প্রাইস: {formatBDT(product.resellerPrice)}
                </span>
              </div>
            </div>
          </div>

          {/* Quantity & Selling Price */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                পরিমাণ (পিস)
              </label>
              <div className="inline-flex items-center border border-slate-200 rounded-lg overflow-hidden">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-2.5 text-slate-600 hover:bg-slate-100 transition-colors"
                  aria-label="পরিমাণ কমান"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-5 font-mono text-sm font-semibold tabular-nums text-slate-900">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) =>
                      Math.min(
                        Math.min(FIELD_LIMITS.MAX_QTY, Math.max(1, product.stock)),
                        q + 1
                      )
                    )
                  }
                  className="p-2.5 text-slate-600 hover:bg-slate-100 transition-colors"
                  aria-label="পরিমাণ বাড়ান"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="selling-price"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                কাস্টমার বিক্রয় মূল্য (প্রতি পিস ৳)
              </label>
              <input
                id="selling-price"
                type="number"
                min={product.resellerPrice}
                max={1000000}
                value={sellingPrice}
                onChange={(e) => setSellingPrice(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#047857]"
              />
            </div>
          </div>

          {/* Delivery Zone */}
          <div>
            <p className="text-sm font-medium text-slate-700 mb-1.5">
              ডেলিভারি এলাকা
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setCustomerArea('inside_dhaka')}
                className={`py-2.5 px-4 text-sm font-medium rounded-lg border transition-colors ${
                  customerArea === 'inside_dhaka'
                    ? 'border-[#047857] bg-[#ECFDF5] text-[#047857]'
                    : 'border-slate-200 text-slate-700 hover:border-slate-300'
                }`}
              >
                ঢাকার ভেতরে · {formatBDT(DELIVERY_CHARGES.inside_dhaka)}
              </button>
              <button
                type="button"
                onClick={() => setCustomerArea('outside_dhaka')}
                className={`py-2.5 px-4 text-sm font-medium rounded-lg border transition-colors ${
                  customerArea === 'outside_dhaka'
                    ? 'border-[#047857] bg-[#ECFDF5] text-[#047857]'
                    : 'border-slate-200 text-slate-700 hover:border-slate-300'
                }`}
              >
                ঢাকার বাইরে · {formatBDT(DELIVERY_CHARGES.outside_dhaka)}
              </button>
            </div>
          </div>

          {/* Customer Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="cust-name"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                কাস্টমারের নাম
              </label>
              <input
                id="cust-name"
                type="text"
                required
                maxLength={FIELD_LIMITS.DISPLAY_NAME_MAX}
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="যেমন: তানভীর আহমেদ"
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#047857]"
              />
            </div>

            <div>
              <label
                htmlFor="cust-phone"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                কাস্টমারের মোবাইল নম্বর
              </label>
              <input
                id="cust-phone"
                type="tel"
                required
                maxLength={11}
                value={customerPhone}
                onChange={(e) =>
                  setCustomerPhone(e.target.value.replace(/\D/g, '').slice(0, 11))
                }
                placeholder="017XXXXXXXX"
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm font-mono tabular-nums text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#047857]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="cust-address"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              ডেলিভারির সম্পূর্ণ ঠিকানা
            </label>
            <textarea
              id="cust-address"
              required
              rows={2}
              maxLength={FIELD_LIMITS.ADDRESS_MAX}
              value={customerAddress}
              onChange={(e) => setCustomerAddress(e.target.value)}
              placeholder="বাসা নং, রোড, এলাকা ও জেলার নাম লিখুন"
              className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#047857]"
            />
          </div>

          <div>
            <label
              htmlFor="order-note"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              অতিরিক্ত নোট (ঐচ্ছিক — সাইজ বা রঙ)
            </label>
            <input
              id="order-note"
              type="text"
              maxLength={FIELD_LIMITS.NOTE_MAX}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="যেমন: সাইজ L, রঙ অলিভ"
              className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#047857]"
            />
          </div>

          {/* Calculation Summary */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-sm">
            <div className="flex items-center justify-between text-slate-600">
              <span>রিসেলার খরচ ({quantity} পিস)</span>
              <span className="font-mono tabular-nums">
                {formatBDT(product.resellerPrice * quantity)}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-600">
              <span>ডেলিভারি চার্জ</span>
              <span className="font-mono tabular-nums">
                {formatBDT(deliveryCharge)}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-900 font-semibold pt-2 border-t border-slate-200">
              <span>কাস্টমার মোট বিল (COD)</span>
              <span className="font-mono tabular-nums">
                {formatBDT(totalCustomerBill)}
              </span>
            </div>
            <div className="flex items-center justify-between text-[#047857] font-bold pt-1">
              <span>অর্ডার সম্পন্ন হলে আপনার প্রফিট</span>
              <span className="font-mono tabular-nums">
                +{formatBDT(expectedProfit)}
              </span>
            </div>
          </div>

          {error && (
            <p className="text-sm text-rose-700 font-medium" role="alert">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            >
              বাতিল
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 bg-[#047857] hover:bg-[#065F46] text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60"
            >
              {submitting ? 'অর্ডার জমা হচ্ছে...' : 'অর্ডার কনফার্ম করুন'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
