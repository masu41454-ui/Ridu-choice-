import { Bell, BellRing, Check, X } from 'lucide-react';
import { BRAND_LOGO_URL, BRAND_NAME, ResellerNotice } from '../types/models';
import { formatDateTimeBn } from '../lib/format';
import { ProductImage } from './ProductImage';

interface NoticeCenterModalProps {
  notices: ResellerNotice[];
  seenIds: string[];
  notificationPermission: NotificationPermission | 'unsupported';
  onRequestNotificationPermission: () => Promise<void>;
  onMarkAllSeen: () => void;
  onClose: () => void;
}

export function NoticeCenterModal({
  notices,
  seenIds,
  notificationPermission,
  onRequestNotificationPermission,
  onMarkAllSeen,
  onClose,
}: NoticeCenterModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-[2px] p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notice-modal-title"
    >
      <div className="bg-white rounded-xl border border-slate-200 w-full max-w-2xl my-auto max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={BRAND_LOGO_URL}
              alt={BRAND_NAME}
              className="w-8 h-8 rounded-full object-cover border border-[#D4AF37] bg-black shrink-0"
            />
            <div>
              <h2
                id="notice-modal-title"
                className="text-lg font-bold text-slate-900"
              >
                অফার ও জরুরি নোটিশ বোর্ড
              </h2>
              <p className="text-xs text-slate-500">
                অ্যাডমিন থেকে পাঠানো সর্বশেষ অফার ও আপডেট
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onMarkAllSeen();
              onClose();
            }}
            aria-label="বন্ধ করুন"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Phone push alert toggle strip */}
        {notificationPermission !== 'unsupported' && (
          <div className="px-6 py-3 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2 text-xs text-slate-700">
              <BellRing className="w-4 h-4 text-[#047857] shrink-0" aria-hidden="true" />
              <span>
                {notificationPermission === 'granted'
                  ? 'আপনার ফোনে নতুন নোটিশের অ্যালার্ট চালু আছে।'
                  : notificationPermission === 'denied'
                  ? 'ব্রাউজার সেটিংস থেকে নোটিফিকেশন বন্ধ করা আছে।'
                  : 'নতুন অফার আসামাত্র ফোনে নোটিফিকেশন পেতে চালু করুন।'}
              </span>
            </div>
            {notificationPermission === 'default' && (
              <button
                type="button"
                onClick={() => void onRequestNotificationPermission()}
                className="px-3.5 py-1.5 bg-[#047857] hover:bg-[#065F46] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                ফোনে নোটিফিকেশন চালু করুন
              </button>
            )}
          </div>
        )}

        <div className="p-6 overflow-y-auto space-y-5">
          {notices.length === 0 ? (
            <div className="py-12 text-center">
              <Bell className="w-8 h-8 text-slate-300 mx-auto mb-2.5" aria-hidden="true" />
              <p className="text-sm font-semibold text-slate-900">
                বর্তমানে কোনো নোটিশ নেই
              </p>
              <p className="text-xs text-slate-500 mt-1">
                নতুন অফার বা ঘোষণা দেওয়া হলে এখানে সাথে সাথে দেখতে পাবেন।
              </p>
            </div>
          ) : (
            notices.map((notice) => {
              const isNew = !seenIds.includes(notice.id);
              return (
                <article
                  key={notice.id}
                  className="bg-white border border-slate-200 rounded-xl overflow-hidden"
                >
                  {notice.imageUrl && (
                    <div className="aspect-[16/9] max-h-64 w-full bg-slate-100 overflow-hidden border-b border-slate-100">
                      <ProductImage src={notice.imageUrl} alt={notice.title} />
                    </div>
                  )}
                  <div className="p-5 space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span>{formatDateTimeBn(notice.createdAt)}</span>
                      {isNew && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#047857]">
                            নতুন নোটিশ
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-slate-900">
                      {notice.title}
                    </h3>
                    <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                      {notice.message}
                    </p>
                  </div>
                </article>
              );
            })
          )}
        </div>

        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end shrink-0">
          <button
            type="button"
            onClick={() => {
              onMarkAllSeen();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
          >
            <Check className="w-4 h-4" aria-hidden="true" />
            <span>বুঝেছি</span>
          </button>
        </div>
      </div>
    </div>
  );
}
