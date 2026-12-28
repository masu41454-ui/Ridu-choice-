import { useState } from 'react';
import { Check, Copy, Headphones, MessageCircle, Phone } from 'lucide-react';
import {
  BRAND_LOGO_URL,
  BRAND_NAME,
  SUPPORT_NOTE,
  SUPPORT_WHATSAPP,
  SUPPORT_WHATSAPP_URL,
} from '../types/models';

export function CustomerCareView() {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_WHATSAPP);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors inside restricted iframes
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="bg-white border border-slate-200 rounded-xl p-8 sm:p-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-8 border-b border-slate-200">
          <div className="flex items-center gap-4">
            <img
              src={BRAND_LOGO_URL}
              alt={BRAND_NAME}
              className="w-16 h-16 rounded-full object-cover border-2 border-[#D4AF37] bg-black shrink-0"
            />
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#047857] mb-1">
                {BRAND_NAME} · কাস্টমার সার্ভিস
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
                কাস্টমার কেয়ার ও সাপোর্ট
              </h1>
              <p className="text-[15px] text-slate-600 mt-1">{SUPPORT_NOTE}</p>
            </div>
          </div>

          <Headphones
            className="w-10 h-10 text-slate-300 stroke-[1.5] hidden sm:block"
            aria-hidden="true"
          />
        </div>

        {/* Direct WhatsApp & Call Box */}
        <div className="py-8 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <p className="text-xs font-medium text-slate-500 mb-1.5">
              অফিসিয়াল WhatsApp ও হেল্পলাইন নম্বর
            </p>
            <div className="flex items-center gap-3">
              <span className="font-mono text-2xl sm:text-3xl font-bold tracking-wide text-slate-900 tabular-nums">
                {SUPPORT_WHATSAPP}
              </span>
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded-lg transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#047857]" />
                    <span>কপি হয়েছে</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>নম্বর কপি</span>
                  </>
                )}
              </button>
            </div>
            <p className="text-sm text-slate-600 mt-2">{SUPPORT_NOTE}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href={SUPPORT_WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 bg-[#047857] hover:bg-[#065F46] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span>WhatsApp-এ মেসেজ দিন</span>
            </a>

            <a
              href={`tel:+88${SUPPORT_WHATSAPP}`}
              className="inline-flex items-center gap-2 px-5 py-3 bg-white border border-slate-300 hover:border-slate-400 text-slate-800 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
            >
              <Phone className="w-4 h-4 text-slate-600" aria-hidden="true" />
              <span>সরাসরি কল করুন</span>
            </a>
          </div>
        </div>

        {/* Helpful Support Topics */}
        <div className="pt-8 grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div>
            <p className="font-mono text-xs text-slate-400 mb-1">01</p>
            <h2 className="text-[15px] font-semibold text-slate-900 mb-1">
              অর্ডার ও ডেলিভারি সহায়তা
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              অর্ডার কোড (ORD-...) উল্লেখ করে WhatsApp করলে পার্সেল ও ডেলিভারি আপডেট দ্রুত জানানো হবে।
            </p>
          </div>

          <div>
            <p className="font-mono text-xs text-slate-400 mb-1">02</p>
            <h2 className="text-[15px] font-semibold text-slate-900 mb-1">
              রিসেলার প্রফিট কার্ড
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              অর্ডার সম্পন্ন হওয়ার পর প্রফিট কার্ড ব্যালেন্স সংক্রান্ত যেকোনো প্রশ্নে আপনার রিসেলার আইডি (SWD-...) দিন।
            </p>
          </div>

          <div>
            <p className="font-mono text-xs text-slate-400 mb-1">03</p>
            <h2 className="text-[15px] font-semibold text-slate-900 mb-1">
              বিকাশ · নগদ · রকেট পেমেন্ট
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              উইথড্র রিকোয়েস্ট (WDR-...) বা পেমেন্ট ভেরিফিকেশনের জন্য সরাসরি WhatsApp নম্বরে যোগাযোগ করুন।
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
