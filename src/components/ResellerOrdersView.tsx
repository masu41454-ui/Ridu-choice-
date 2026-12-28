import { useMemo, useState } from 'react';
import { FileText, Package } from 'lucide-react';
import {
  ORDER_STATUS_META,
  OrderStatus,
  ResellerOrder,
} from '../types/models';
import { formatBDT, formatDateTimeBn } from '../lib/format';
import { ProductImage } from './ProductImage';

interface ResellerOrdersViewProps {
  orders: ResellerOrder[];
  loading: boolean;
  onCancelOrder: (orderId: string) => Promise<void>;
  onGoToStorefront: () => void;
  onPreviewReceipt: (order: ResellerOrder) => void;
}

const FILTER_OPTIONS: Array<'all' | OrderStatus> = [
  'all',
  'pending',
  'confirmed',
  'shipped',
  'completed',
  'cancelled',
];

export function ResellerOrdersView({
  orders,
  loading,
  onCancelOrder,
  onGoToStorefront,
  onPreviewReceipt,
}: ResellerOrdersViewProps) {
  const [filter, setFilter] = useState<'all' | OrderStatus>('all');
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (filter === 'all') return orders;
    return orders.filter((o) => o.status === filter);
  }, [orders, filter]);

  const handleCancel = async (orderId: string) => {
    setCancellingId(orderId);
    try {
      await onCancelOrder(orderId);
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            আমার অর্ডারসমূহ
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            অর্ডার সম্পন্ন হলে আপনার প্রফিট স্বয়ংক্রিয়ভাবে প্রফিট কার্ডে যোগ হয়ে যাবে। প্রতিটি অর্ডারের রিসিট PDF ডাউনলোড করতে পারবেন।
          </p>
        </div>
        <button
          onClick={onGoToStorefront}
          className="px-4 py-2.5 bg-[#047857] hover:bg-[#065F46] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          নতুন অর্ডার দিন
        </button>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-slate-200">
        {FILTER_OPTIONS.map((st) => {
          const active = filter === st;
          return (
            <button
              key={st}
              onClick={() => setFilter(st)}
              className={`px-3.5 py-2 text-sm font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {st === 'all' ? 'সকল অর্ডার' : ORDER_STATUS_META[st].label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 bg-white border border-slate-200 rounded-xl animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <Package
            className="w-9 h-9 text-slate-300 mx-auto mb-3"
            aria-hidden="true"
          />
          <h2 className="text-base font-semibold text-slate-900 mb-1">
            এখনো কোনো অর্ডার নেই
          </h2>
          <p className="text-sm text-slate-600 mb-5">
            পণ্য ক্যাটালগ থেকে আপনার প্রথম কাস্টমার অর্ডারটি সাবমিট করুন।
          </p>
          <button
            onClick={onGoToStorefront}
            className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-medium rounded-lg transition-colors"
          >
            পণ্য ক্যাটালগে যান
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3.5 px-4">অর্ডার ও পণ্য</th>
                  <th className="py-3.5 px-4">কাস্টমার</th>
                  <th className="py-3.5 px-4 text-right">মোট বিল</th>
                  <th className="py-3.5 px-4 text-right">আপনার প্রফিট</th>
                  <th className="py-3.5 px-4">অবস্থা</th>
                  <th className="py-3.5 px-4 text-right">রিসিট ও পদক্ষেপ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((order) => {
                  const statusMeta = ORDER_STATUS_META[order.status];
                  return (
                    <tr
                      key={order.id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-10 rounded-md overflow-hidden bg-slate-100 shrink-0">
                            <ProductImage
                              src={order.productImageUrl}
                              alt={order.productName}
                            />
                          </div>
                          <div>
                            <p className="font-mono text-xs text-slate-500 tabular-nums">
                              {order.orderCode} · {order.quantity} পিস
                            </p>
                            <p className="font-semibold text-slate-900">
                              {order.productName}
                            </p>
                            <p className="text-xs text-slate-500">
                              {formatDateTimeBn(order.createdAt)}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <p className="font-medium text-slate-900">
                          {order.customerName}
                        </p>
                        <p className="font-mono text-xs text-slate-600 tabular-nums">
                          {order.customerPhone}
                        </p>
                        <p className="text-xs text-slate-500 max-w-[200px] truncate">
                          {order.customerAddress}
                        </p>
                      </td>

                      <td className="py-4 px-4 text-right">
                        <p className="font-mono font-semibold text-slate-900 tabular-nums">
                          {formatBDT(order.totalCustomerAmount)}
                        </p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          বিক্রয় {formatBDT(order.sellingPrice)} × {order.quantity}
                        </p>
                      </td>

                      <td className="py-4 px-4 text-right">
                        <p className="font-mono font-bold text-[#047857] tabular-nums">
                          +{formatBDT(order.expectedProfit)}
                        </p>
                        <p className="text-xs text-slate-500">
                          {order.profitCredited
                            ? 'কার্ডে যুক্ত হয়েছে'
                            : order.status === 'cancelled'
                            ? 'বাতিল হয়েছে'
                            : 'সম্পন্ন হলে যুক্ত হবে'}
                        </p>
                      </td>

                      <td className="py-4 px-4">
                        <span
                          className={`text-sm font-semibold ${statusMeta.colorClass}`}
                        >
                          {statusMeta.label}
                        </span>
                        {order.adminNote && (
                          <p className="text-xs text-slate-500 mt-0.5 max-w-[160px] truncate">
                            {order.adminNote}
                          </p>
                        )}
                      </td>

                      <td className="py-4 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-3">
                          <button
                            type="button"
                            onClick={() => onPreviewReceipt(order)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857] hover:text-[#065F46] whitespace-nowrap"
                          >
                            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>রিসিট PDF</span>
                          </button>
                          {order.status === 'pending' && (
                            <button
                              disabled={cancellingId === order.id}
                              onClick={() => void handleCancel(order.id)}
                              className="text-xs font-semibold text-rose-700 hover:text-rose-800 underline underline-offset-2 disabled:opacity-50 whitespace-nowrap"
                            >
                              {cancellingId === order.id
                                ? 'বাতিল হচ্ছে...'
                                : 'বাতিল'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
