import { Bell, LogOut } from 'lucide-react';
import { BRAND_LOGO_URL, BRAND_NAME, UserProfile } from '../types/models';

export type AppView = 'storefront' | 'orders' | 'wallet' | 'support' | 'admin';

interface HeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  userProfile: UserProfile | null;
  isAdmin: boolean;
  isSignedIn: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  authLoading: boolean;
  unreadNoticesCount: number;
  onOpenNotices: () => void;
}

export function Header({
  activeView,
  onNavigate,
  userProfile,
  isAdmin,
  isSignedIn,
  onSignIn,
  onSignOut,
  authLoading,
  unreadNoticesCount,
  onOpenNotices,
}: HeaderProps) {
  const navItems: Array<{ id: AppView; label: string }> = [
    { id: 'storefront', label: 'পণ্যসমূহ' },
    { id: 'orders', label: 'অর্ডার' },
    { id: 'wallet', label: 'প্রফিট কার্ড' },
    { id: 'support', label: 'কাস্টমার কেয়ার' },
    ...(isAdmin ? [{ id: 'admin' as AppView, label: 'অ্যাডমিন প্যানেল' }] : []),
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200 print:hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand lockup (logo + single-line wordmark) */}
        <button
          onClick={() => onNavigate('storefront')}
          className="inline-flex items-center gap-2.5 text-lg sm:text-xl font-bold tracking-wider text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] rounded"
        >
          <img
            src={BRAND_LOGO_URL}
            alt={BRAND_NAME}
            className="w-9 h-9 rounded-full object-cover border border-[#D4AF37] bg-black shrink-0"
          />
          <span style={{ fontFamily: '"Cinzel", "Hind Siliguri", serif' }}>
            {BRAND_NAME}
          </span>
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="প্রধান নেভিগেশন"
          className="hidden md:flex items-center gap-7 text-[15px] font-medium"
        >
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] rounded ${
                  isActive
                    ? 'text-[#047857] font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-[21px] h-[2px] bg-[#047857]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Notice inbox + Primary auth action */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenNotices}
            aria-label="অফার ও নোটিশ দেখুন"
            title="নোটিশ বোর্ড"
            className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857]"
          >
            <Bell className="w-5 h-5" aria-hidden="true" />
            {unreadNoticesCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#D12053] text-white text-[10px] font-mono font-bold flex items-center justify-center tabular-nums">
                {unreadNoticesCount}
              </span>
            )}
          </button>

          {authLoading ? (
            <div className="w-24 h-9 bg-slate-100 rounded-lg animate-pulse" />
          ) : isSignedIn && userProfile ? (
            <button
              onClick={onSignOut}
              title="লগআউট করুন"
              className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 text-sm font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857]"
            >
              <span className="font-mono text-xs tabular-nums hidden sm:inline">
                {userProfile.resellerId}
              </span>
              <span className="sm:hidden">লগআউট</span>
              <LogOut className="w-4 h-4 text-slate-600" aria-hidden="true" />
            </button>
          ) : (
            <button
              onClick={onSignIn}
              className="px-4 sm:px-5 py-2 text-sm font-semibold text-white bg-[#047857] hover:bg-[#065F46] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] focus-visible:ring-offset-2"
            >
              লগইন করুন
            </button>
          )}
        </div>
      </div>

      {/* Compact mobile navigation strip (<= 44px height) */}
      <nav
        aria-label="মোবাইল নেভিগেশন"
        className="md:hidden flex items-center justify-around border-t border-slate-100 bg-white px-2 overflow-x-auto"
      >
        {navItems.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`py-2.5 px-2 text-xs font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                isActive
                  ? 'border-[#047857] text-[#047857] font-semibold'
                  : 'border-transparent text-slate-600'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
