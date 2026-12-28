import { ArrowRight } from 'lucide-react';
import { BRAND_LOGO_URL, BRAND_NAME } from '../types/models';

interface AuthGateCardProps {
  title: string;
  description: string;
  onSignIn: () => void;
  signingIn?: boolean;
}

export function AuthGateCard({
  title,
  description,
  onSignIn,
  signingIn = false,
}: AuthGateCardProps) {
  return (
    <div className="max-w-lg mx-auto my-16 bg-white border border-slate-200 rounded-xl p-8 sm:p-10 text-center">
      <img
        src={BRAND_LOGO_URL}
        alt={BRAND_NAME}
        className="w-16 h-16 rounded-full object-cover border-2 border-[#D4AF37] bg-black mx-auto mb-4"
      />
      <p className="text-xs font-semibold tracking-wider text-[#047857] mb-2">
        {BRAND_NAME}
      </p>
      <h2 className="text-2xl font-bold text-slate-900 mb-3 text-balance">
        {title}
      </h2>
      <p className="text-[15px] text-slate-600 leading-relaxed mb-8">
        {description}
      </p>
      <button
        onClick={onSignIn}
        disabled={signingIn}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3 bg-[#047857] hover:bg-[#065F46] text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] focus-visible:ring-offset-2"
      >
        <span>{signingIn ? 'লগইন হচ্ছে...' : 'Google দিয়ে লগইন করুন'}</span>
        <ArrowRight className="w-4 h-4" aria-hidden="true" />
      </button>
      <p className="text-xs text-slate-500 mt-5">
        প্রথমবার লগইন করলেই আপনার জন্য আলাদা একটি রিসেলার আইডি (SWD-...) তৈরি হবে।
      </p>
    </div>
  );
}
