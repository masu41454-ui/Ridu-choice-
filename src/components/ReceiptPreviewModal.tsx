import { useState } from 'react';
import { Download, Printer, X } from 'lucide-react';
import {
  BRAND_LOGO_URL,
  BRAND_NAME,
  BRAND_TAGLINE,
  ORDER_STATUS_META,
  ResellerOrder,
  SUPPORT_NOTE,
  SUPPORT_WHATSAPP,
} from '../types/models';
import { formatBDT, formatDateTimeBn } from '../lib/format';
import { downloadOrderReceiptPdf } from '../lib/pdfGenerator';

interface ReceiptPreviewModalProps {
  order: ResellerOrder;
  onClose: () => void;
}

export function ReceiptPreviewModal({
  order,
  onClose,
}: ReceiptPreviewModalProps) {
  const [downloading, setDownloading] = useState(false);

  const statusMeta = ORDER_STATUS_META[order.status];
  const productSubtotal = order.sellingPrice * order.quantity;

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      await downloadOrderReceiptPdf(order);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4 overflow-y-auto print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-modal-title"
    >
      <div className="bg-white rounded-xl border border-slate-200 w-full max-w-2xl my-auto max-h-[92vh] flex flex-col overflow-hidden print:border-0 print:max-h-none">
        {/* Top Controls (hidden when printing) */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 print:hidden">
          <h2
            id="receipt-modal-title"
            className="text-base font-bold text-slate-900"
          >
            অর্ডার রিসিট প্রিভিউ
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span>প্রিন্ট</span>
            </button>
            <button
              type="button"
              disabled={downloading}
              onClick={() => void handleDownloadPdf()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#047857] hover:bg-[#065F46] rounded-lg transition-colors disabled:opacity-60"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {downloading ? 'তৈরি হচ্ছে...' : 'PDF ডাউনলোড করুন'}
              </span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="বন্ধ করুন"
              className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Branded Sheet */}
        <div className="p-6 sm:p-8 overflow-y-auto space-y-6">
          {/* Branded Header with Logo & Name */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b-2 border-slate-900">
            <div className="flex items-center gap-3.5">
              <img
                src={BRAND_LOGO_URL}
                alt={BRAND_NAME}
                className="w-14 h-14 rounded-full object-cover border-2 border-[#D4AF37] bg-black shrink-0"
              />
              <div>
                <p className="text-xl font-bold tracking-wide text-slate-900">
                  {BRAND_NAME}
                </p>
                <p className="text-xs text-slate-500">{BRAND_TAGLINE}</p>
              </div>
            </div>
            <div className="sm:text-right">
              <p className="text-sm font-bold text-[#047857]">
                অর্ডার রিসিট / ইনভয়েস
              </p>
              <p className="font-mono text-xs text-slate-700 tabular-nums mt-0.5">
                {order.orderCode}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {formatDateTimeBn(order.createdAt)}
              </p>
            </div>
          </div>

          {/* Customer & Reseller Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
              <p className="text-xs font-semibold text-slate-500 mb-1.5">
                কাস্টমারের তথ্য
              </p>
              <p className="font-bold text-slate-900">{order.customerName}</p>
              <p className="font-mono text-xs text-slate-700 tabular-nums mt-0.5">
                {order.customerPhone}
              </p>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                {order.customerAddress} (
                {order.customerArea === 'inside_dhaka'
                  ? 'ঢাকার ভেতরে'
                  : 'ঢাকার বাইরে'}
                )
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
              <p className="text-xs font-semibold text-slate-500 mb-1.5">
                রিসেলার তথ্য
              </p>
              <p className="font-bold text-slate-900">{order.resellerName}</p>
              <p className="font-mono text-xs text-slate-700 tabular-nums mt-0.5">
                রিসেলার আইডি: {order.resellerId}
              </p>
              <p className="text-xs text-slate-600 mt-1.5">
                অবস্থা:{' '}
                <span className={`font-semibold ${statusMeta.colorClass}`}>
                  {statusMeta.label}
                </span>
              </p>
            </div>
          </div>

          {/* Line Item */}
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-900 text-white text-xs">
                  <th className="py-2.5 px-4">পণ্য</th>
                  <th className="py-2.5 px-4 text-center">পরিমাণ</th>
                  <th className="py-2.5 px-4 text-right">দাম</th>
                  <th className="py-2.5 px-4 text-right">মোট</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-t border-slate-200">
                  <td className="py-3 px-4">
                    <p className="font-semibold text-slate-900">
                      {order.productName}
                    </p>
                    {order.note && (
                      <p className="text-xs text-slate-500 mt-0.5">
                        নোট: {order.note}
                      </p>
                    )}
                  </td>
                  <td className="py-3 px-4 text-center font-mono tabular-nums">
                    {order.quantity} পিস
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">
                    {formatBDT(order.sellingPrice)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">
                    {formatBDT(productSubtotal)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="flex justify-end">
            <div className="w-full sm:w-72 bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>পণ্যের মূল্য</span>
                <span className="font-mono tabular-nums">
                  {formatBDT(productSubtotal)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>ডেলিভারি চার্জ</span>
                <span className="font-mono tabular-nums">
                  {formatBDT(order.deliveryCharge)}
                </span>
              </div>
              <div className="flex justify-between font-bold text-slate-900 pt-2 border-t border-slate-200">
                <span>মোট বিল (COD)</span>
                <span className="font-mono tabular-nums">
                  {formatBDT(order.totalCustomerAmount)}
                </span>
              </div>
              <div className="flex justify-between font-semibold text-[#047857] pt-1 border-t border-dashed border-slate-300">
                <span>রিসেলার প্রফিট</span>
                <span className="font-mono tabular-nums">
                  +{formatBDT(order.expectedProfit)}
                </span>
              </div>
            </div>
          </div>

          {/* Branded Footer */}
          <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <img
                src={BRAND_LOGO_URL}
                alt={BRAND_NAME}
                className="w-5 h-5 rounded-full object-cover"
              />
              <span className="font-semibold text-slate-800">{BRAND_NAME}</span>
            </div>
            <span>
              {SUPPORT_NOTE} · WhatsApp:{' '}
              <strong className="font-mono text-slate-800 tabular-nums">
                {SUPPORT_WHATSAPP}
              </strong>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
