import { ChangeEvent, FormEvent, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  ImagePlus,
  UserCheck,
  Wallet,
} from 'lucide-react';
import {
  BD_PHONE_REGEX,
  BRAND_LOGO_URL,
  BRAND_NAME,
  FIELD_LIMITS,
  MFS_ACCOUNT_REGEX,
  MFS_METHODS,
  ResellerOrder,
  UserProfile,
  WITHDRAW_STATUS_META,
  WithdrawAccountType,
  WithdrawMethod,
  WithdrawalRequest,
} from '../types/models';
import { formatBDT, formatDateTimeBn } from '../lib/format';
import { compressGalleryImage } from '../lib/imageCompressor';
import {
  downloadWalletStatementPdf,
  downloadWithdrawalReceiptPdf,
} from '../lib/pdfGenerator';

interface WalletViewProps {
  profile: UserProfile;
  orders: ResellerOrder[];
  withdrawals: WithdrawalRequest[];
  loading: boolean;
  onWithdraw: (payload: {
    method: WithdrawMethod;
    accountNumber: string;
    accountType: WithdrawAccountType;
    amount: number;
  }) => Promise<void>;
  onUpdateProfile: (payload: {
    displayName: string;
    phone: string;
    whatsapp: string;
    shopName: string;
    photoUrl: string;
  }) => Promise<void>;
}

const METHOD_ORDER: WithdrawMethod[] = ['bkash', 'nagad', 'rocket'];

export function WalletView({
  profile,
  orders,
  withdrawals,
  loading,
  onWithdraw,
  onUpdateProfile,
}: WalletViewProps) {
  const [method, setMethod] = useState<WithdrawMethod>('bkash');
  const [accountType, setAccountType] =
    useState<WithdrawAccountType>('personal');
  const [accountNumber, setAccountNumber] = useState(profile.phone || '');
  const [amountInput, setAmountInput] = useState('');
  const [withdrawError, setWithdrawError] = useState('');
  const [submittingWithdraw, setSubmittingWithdraw] = useState(false);

  const [copiedId, setCopiedId] = useState(false);
  const [exportingStatement, setExportingStatement] = useState(false);
  const [downloadingWdrId, setDownloadingWdrId] = useState<string | null>(null);

  // Profile editor state
  const [editingProfile, setEditingProfile] = useState(false);
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [shopName, setShopName] = useState(profile.shopName);
  const [phone, setPhone] = useState(profile.phone);
  const [whatsapp, setWhatsapp] = useState(profile.whatsapp || '');
  const [photoUrl, setPhotoUrl] = useState(profile.photoUrl || '');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const handleDownloadStatement = async () => {
    setExportingStatement(true);
    try {
      await downloadWalletStatementPdf(profile, orders, withdrawals);
    } finally {
      setExportingStatement(false);
    }
  };

  const handleDownloadWithdrawalReceipt = async (w: WithdrawalRequest) => {
    setDownloadingWdrId(w.id);
    try {
      await downloadWithdrawalReceiptPdf(w);
    } finally {
      setDownloadingWdrId(null);
    }
  };

  const pendingProfit = useMemo(() => {
    return orders
      .filter(
        (o) =>
          !o.profitCredited &&
          o.status !== 'cancelled' &&
          o.status !== 'completed'
      )
      .reduce((sum, o) => sum + (o.expectedProfit || 0), 0);
  }, [orders]);

  const activeMethodMeta = MFS_METHODS[method];

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(profile.resellerId);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1800);
    } catch {
      // ignore clipboard errors inside restricted iframes
    }
  };

  const handleWithdrawSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setWithdrawError('');

    const cleanNum = accountNumber.trim().replace(/\D/g, '');
    const numericAmount = Math.round(Number(amountInput));

    if (!MFS_ACCOUNT_REGEX.test(cleanNum)) {
      setWithdrawError(
        `সঠিক ${activeMethodMeta.label} নম্বর দিন (${activeMethodMeta.hint})।`
      );
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount < FIELD_LIMITS.MIN_WITHDRAW) {
      setWithdrawError(
        `সর্বনিম্ন উইথড্র পরিমাণ ${formatBDT(FIELD_LIMITS.MIN_WITHDRAW)}।`
      );
      return;
    }
    if (numericAmount > FIELD_LIMITS.MAX_WITHDRAW) {
      setWithdrawError(
        `একবারে সর্বোচ্চ ${formatBDT(FIELD_LIMITS.MAX_WITHDRAW)} উইথড্র করা যাবে।`
      );
      return;
    }
    if (numericAmount > profile.profitBalance) {
      setWithdrawError('আপনার প্রফিট কার্ডে পর্যাপ্ত ব্যালেন্স নেই।');
      return;
    }

    setSubmittingWithdraw(true);
    try {
      await onWithdraw({
        method,
        accountNumber: cleanNum,
        accountType,
        amount: numericAmount,
      });
      setAmountInput('');
    } catch (err) {
      setWithdrawError(
        err instanceof Error
          ? err.message
          : 'উইথড্র রিকোয়েস্ট পাঠাতে সমস্যা হয়েছে।'
      );
    } finally {
      setSubmittingWithdraw(false);
    }
  };

  const handleProfilePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setProfileError('');
    setUploadingPhoto(true);
    try {
      const compressed = await compressGalleryImage(file, { maxDimension: 360 });
      setPhotoUrl(compressed);
    } catch (err) {
      setProfileError(
        err instanceof Error ? err.message : 'ছবি আপলোড করতে সমস্যা হয়েছে।'
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileError('');
    const cleanPhone = phone.trim().replace(/\D/g, '');
    const cleanWa = whatsapp.trim().replace(/\D/g, '');

    if (displayName.trim().length < 2) {
      setProfileError('আপনার পূর্ণ নাম লিখুন।');
      return;
    }
    if (!BD_PHONE_REGEX.test(cleanPhone)) {
      setProfileError('সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন।');
      return;
    }
    if (!BD_PHONE_REGEX.test(cleanWa)) {
      setProfileError('সঠিক ১১ ডিজিটের WhatsApp নম্বর দিন।');
      return;
    }
    if (!photoUrl.trim()) {
      setProfileError('আপনার প্রোফাইল ছবি যুক্ত করা বাধ্যতামূলক।');
      return;
    }

    setSavingProfile(true);
    try {
      await onUpdateProfile({
        displayName: displayName.trim(),
        shopName: shopName.trim(),
        phone: cleanPhone,
        whatsapp: cleanWa,
        photoUrl: photoUrl.trim(),
      });
      setEditingProfile(false);
    } finally {
      setSavingProfile(false);
    }
  };

  const presetAmounts = [400, 1000, 2000];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            রিসেলার প্রফিট কার্ড ও উইথড্র
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            আপনার সকল অর্ডারের লাভ এই কার্ডে জমা থাকে এবং সরাসরি বিকাশ, নগদ বা রকেটে তোলা যায়।
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            disabled={exportingStatement}
            onClick={() => void handleDownloadStatement()}
            className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 hover:border-slate-400 text-slate-800 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <Download className="w-4 h-4 text-[#047857]" aria-hidden="true" />
            <span>
              {exportingStatement ? 'PDF তৈরি হচ্ছে...' : 'স্টেটমেন্ট PDF'}
            </span>
          </button>
          <button
            onClick={() => {
              setDisplayName(profile.displayName);
              setShopName(profile.shopName);
              setPhone(profile.phone);
              setWhatsapp(profile.whatsapp || '');
              setPhotoUrl(profile.photoUrl || '');
              setProfileError('');
              setEditingProfile((v) => !v);
            }}
            className="px-4 py-2 bg-white border border-slate-300 hover:border-slate-400 text-slate-800 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {editingProfile ? 'সম্পাদনা বন্ধ করুন' : 'প্রোফাইল তথ্য সম্পাদনা'}
          </button>
        </div>
      </div>

      {/* Inline Profile Editor */}
      {editingProfile && (
        <form
          onSubmit={(e) => void handleSaveProfile(e)}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center gap-4">
            <div className="w-16 h-16 rounded-xl overflow-hidden border-2 border-[#D4AF37]/70 bg-slate-100 shrink-0 flex items-center justify-center">
              {photoUrl ? (
                <img
                  src={photoUrl}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-[11px] text-slate-400">ছবি নেই</span>
              )}
            </div>
            <div>
              <label className="inline-flex items-center gap-2 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg cursor-pointer transition-colors">
                <ImagePlus className="w-4 h-4 text-[#047857]" aria-hidden="true" />
                <span>
                  {uploadingPhoto ? 'প্রসেস হচ্ছে...' : 'গ্যালারি থেকে ছবি পরিবর্তন করুন'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingPhoto}
                  onChange={(e) => void handleProfilePhotoUpload(e)}
                  className="sr-only"
                />
              </label>
              <p className="text-[11px] text-slate-500 mt-1">
                প্রফিট কার্ডে দেখানোর জন্য ছবি, মোবাইল ও WhatsApp নম্বর বাধ্যতামূলক।
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                আপনার নাম *
              </label>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.DISPLAY_NAME_MAX}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#047857]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                দোকান বা পেজের নাম
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.SHOP_NAME_MAX}
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                placeholder="যেমন: আলিফ শপ"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#047857]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                মোবাইল নম্বর *
              </label>
              <input
                type="tel"
                required
                maxLength={11}
                value={phone}
                onChange={(e) =>
                  setPhone(e.target.value.replace(/\D/g, '').slice(0, 11))
                }
                placeholder="017XXXXXXXX"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#047857]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                WhatsApp নম্বর *
              </label>
              <input
                type="tel"
                required
                maxLength={11}
                value={whatsapp}
                onChange={(e) =>
                  setWhatsapp(e.target.value.replace(/\D/g, '').slice(0, 11))
                }
                placeholder="018XXXXXXXX"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#047857]"
              />
            </div>
            <button
              type="submit"
              disabled={savingProfile || uploadingPhoto}
              className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60"
            >
              {savingProfile ? 'সংরক্ষণ হচ্ছে...' : 'সংরক্ষণ করুন'}
            </button>
          </div>

          {profileError && (
            <p className="text-xs font-medium text-rose-700" role="alert">
              {profileError}
            </p>
          )}
        </form>
      )}

      {/* Main Split: Digital Reseller Card + Withdraw Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Premium Digital Profit Card + Metrics */}
        <div className="lg:col-span-6 space-y-6">
          <div className="relative overflow-hidden rounded-2xl border border-[#D4AF37]/45 bg-gradient-to-br from-[#090F1D] via-[#111827] to-[#0B1726] text-white p-6 sm:p-7 shadow-lg">
            {/* Refined gold & emerald atmospheric sheen */}
            <div
              aria-hidden="true"
              className="absolute -right-16 -top-20 w-72 h-72 rounded-full bg-[#D4AF37]/15 blur-3xl pointer-events-none"
            />
            <div
              aria-hidden="true"
              className="absolute -left-20 -bottom-24 w-72 h-72 rounded-full bg-[#047857]/20 blur-3xl pointer-events-none"
            />
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#D4AF37]/70 to-transparent"
            />

            {/* Top Row: Left Brand Logo + Name, Right Reseller Photo */}
            <div className="relative flex items-center justify-between gap-4 mb-7">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={BRAND_LOGO_URL}
                  alt={BRAND_NAME}
                  className="w-12 h-12 rounded-full object-cover border-2 border-[#D4AF37] bg-black shrink-0 shadow-sm"
                />
                <div className="min-w-0">
                  <p
                    className="text-base sm:text-lg font-bold tracking-wider text-[#F5E1A4] truncate"
                    style={{ fontFamily: '"Cinzel", "Hind Siliguri", serif' }}
                  >
                    {BRAND_NAME}
                  </p>
                  <p className="text-[11px] text-slate-300 tracking-wide">
                    রিসেলার প্রফিট কার্ড
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <div className="w-14 h-14 rounded-xl overflow-hidden border-2 border-[#D4AF37]/80 bg-slate-800 flex items-center justify-center shadow-sm">
                  {profile.photoUrl ? (
                    <img
                      src={profile.photoUrl}
                      alt={profile.displayName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <UserCheck
                      className="w-6 h-6 text-[#F5E1A4]"
                      aria-hidden="true"
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Balance & Metallic EMV Chip */}
            <div className="relative flex items-end justify-between gap-4 mb-7 pb-6 border-b border-white/10">
              <div>
                <p className="text-xs text-slate-300 mb-1">
                  উত্তোলনযোগ্য প্রফিট ব্যালেন্স
                </p>
                <p className="font-mono text-3xl sm:text-[40px] leading-none font-semibold tracking-tight tabular-nums text-white">
                  {formatBDT(profile.profitBalance)}
                </p>
              </div>

              {/* Custom gold card chip SVG */}
              <svg
                width="42"
                height="30"
                viewBox="0 0 42 30"
                fill="none"
                aria-hidden="true"
                className="shrink-0 opacity-90"
              >
                <rect
                  x="0.75"
                  y="0.75"
                  width="40.5"
                  height="28.5"
                  rx="5.25"
                  fill="url(#chipGrad)"
                  stroke="#F5E1A4"
                  strokeOpacity="0.6"
                  strokeWidth="1.5"
                />
                <path
                  d="M14 1V29M28 1V29M1 10.5H14M1 19.5H14M28 10.5H41M28 19.5H41"
                  stroke="#785A18"
                  strokeOpacity="0.55"
                  strokeWidth="1.1"
                />
                <defs>
                  <linearGradient
                    id="chipGrad"
                    x1="0"
                    y1="0"
                    x2="42"
                    y2="30"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop stopColor="#F5E1A4" />
                    <stop offset="0.5" stopColor="#D4AF37" />
                    <stop offset="1" stopColor="#A67C1E" />
                  </linearGradient>
                </defs>
              </svg>
            </div>

            {/* Reseller Identity Details Grid */}
            <div className="relative grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-3.5 text-xs">
              <div>
                <p className="text-[11px] text-slate-400">রিসেলার আইডি</p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="font-mono text-sm font-semibold tracking-wider tabular-nums text-[#F5E1A4]">
                    {profile.resellerId}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyId()}
                    className="p-1 text-slate-300 hover:text-white rounded transition-colors"
                    aria-label="রিসেলার আইডি কপি করুন"
                    title="কপি করুন"
                  >
                    {copiedId ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <p className="text-[11px] text-slate-400">রিসেলার নাম</p>
                <p className="text-sm font-semibold text-white mt-0.5 truncate">
                  {profile.displayName}
                </p>
              </div>

              <div>
                <p className="text-[11px] text-slate-400">দোকান / পেজ নাম</p>
                <p className="text-sm font-medium text-slate-100 mt-0.5 truncate">
                  {profile.shopName || 'নির্ধারিত নয়'}
                </p>
              </div>

              <div>
                <p className="text-[11px] text-slate-400">মোবাইল নম্বর</p>
                <p className="font-mono text-sm text-slate-100 tabular-nums mt-0.5">
                  {profile.phone || '—'}
                </p>
              </div>

              <div>
                <p className="text-[11px] text-slate-400">WhatsApp নম্বর</p>
                <p className="font-mono text-sm text-emerald-300 tabular-nums mt-0.5">
                  {profile.whatsapp || '—'}
                </p>
              </div>

              <div>
                <p className="text-[11px] text-slate-400">মোট অর্ডার</p>
                <p className="font-mono text-sm font-semibold text-white tabular-nums mt-0.5">
                  {profile.ordersCount} টি
                </p>
              </div>
            </div>
          </div>

          {/* Flat 3-column summary row */}
          <div className="grid grid-cols-3 gap-4 bg-white border border-slate-200 rounded-xl p-5">
            <div>
              <p className="text-xs text-slate-500 mb-1">মোট অর্জিত লাভ</p>
              <p className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                {formatBDT(profile.totalEarned)}
              </p>
            </div>
            <div className="border-l border-slate-100 pl-4">
              <p className="text-xs text-slate-500 mb-1">অপেক্ষমাণ লাভ</p>
              <p className="font-mono text-lg font-semibold text-amber-700 tabular-nums">
                {formatBDT(pendingProfit)}
              </p>
            </div>
            <div className="border-l border-slate-100 pl-4">
              <p className="text-xs text-slate-500 mb-1">মোট উত্তোলন</p>
              <p className="font-mono text-lg font-semibold text-[#047857] tabular-nums">
                {formatBDT(profile.totalWithdrawn)}
              </p>
            </div>
          </div>
        </div>

        {/* Right: Withdraw Request Form (bKash, Nagad, Rocket) */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 sm:p-7">
          <div className="mb-5">
            <h2 className="text-lg font-bold text-slate-900">
              টাকা উইথড্র করুন
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              সর্বনিম্ন উইথড্র {formatBDT(FIELD_LIMITS.MIN_WITHDRAW)} · সর্বোচ্চ{' '}
              {formatBDT(FIELD_LIMITS.MAX_WITHDRAW)}
            </p>
          </div>

          <form onSubmit={(e) => void handleWithdrawSubmit(e)} className="space-y-5">
            {/* MFS Method Selection */}
            <div>
              <p className="text-sm font-medium text-slate-700 mb-2">
                উইথড্র মাধ্যম নির্বাচন করুন
              </p>
              <div className="grid grid-cols-3 gap-3">
                {METHOD_ORDER.map((id) => {
                  const meta = MFS_METHODS[id];
                  const selected = method === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setMethod(id);
                        setWithdrawError('');
                      }}
                      className={`flex flex-col items-center justify-center py-3.5 px-2 rounded-xl border-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#047857] ${
                        selected
                          ? `${meta.borderActiveClass} ${meta.bgActiveClass}`
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <span
                        className="font-mono text-sm font-bold mb-1"
                        style={{ color: meta.brandHex }}
                      >
                        {meta.shortCode}
                      </span>
                      <span
                        className={`text-sm font-semibold ${
                          selected ? meta.textHexClass : 'text-slate-800'
                        }`}
                      >
                        {meta.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Account Type */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAccountType('personal')}
                className={`flex-1 py-2 text-sm font-medium rounded-lg border transition-colors ${
                  accountType === 'personal'
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                পার্সোনাল
              </button>
              <button
                type="button"
                onClick={() => setAccountType('agent')}
                className={`flex-1 py-2 text-sm font-medium rounded-lg border transition-colors ${
                  accountType === 'agent'
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                এজেন্ট
              </button>
            </div>

            {/* Account Number */}
            <div>
              <label
                htmlFor="mfs-number"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                {activeMethodMeta.label} নম্বর ({activeMethodMeta.hint})
              </label>
              <input
                id="mfs-number"
                type="tel"
                required
                maxLength={12}
                value={accountNumber}
                onChange={(e) =>
                  setAccountNumber(
                    e.target.value.replace(/\D/g, '').slice(0, 12)
                  )
                }
                placeholder={method === 'rocket' ? '017XXXXXXXXX' : '017XXXXXXXX'}
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm font-mono tabular-nums text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#047857]"
              />
            </div>

            {/* Amount */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="withdraw-amount"
                  className="text-sm font-medium text-slate-700"
                >
                  উইথড্র পরিমাণ (৳)
                </label>
                <div className="flex items-center gap-1.5">
                  {presetAmounts.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      disabled={amt > profile.profitBalance}
                      onClick={() => setAmountInput(String(amt))}
                      className="text-xs font-mono tabular-nums px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-40 transition-colors"
                    >
                      {amt}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={profile.profitBalance < FIELD_LIMITS.MIN_WITHDRAW}
                    onClick={() =>
                      setAmountInput(
                        String(
                          Math.min(
                            Math.floor(profile.profitBalance),
                            FIELD_LIMITS.MAX_WITHDRAW
                          )
                        )
                      )
                    }
                    className="text-xs font-medium px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-40 transition-colors"
                  >
                    সব
                  </button>
                </div>
              </div>
              <input
                id="withdraw-amount"
                type="number"
                required
                min={FIELD_LIMITS.MIN_WITHDRAW}
                max={FIELD_LIMITS.MAX_WITHDRAW}
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="যেমন: 400"
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm font-mono tabular-nums text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#047857]"
              />
            </div>

            {withdrawError && (
              <p className="text-sm text-rose-700 font-medium" role="alert">
                {withdrawError}
              </p>
            )}

            <button
              type="submit"
              disabled={
                submittingWithdraw ||
                profile.profitBalance < FIELD_LIMITS.MIN_WITHDRAW
              }
              className="w-full py-3 px-5 bg-[#047857] hover:bg-[#065F46] text-white text-sm font-semibold rounded-lg transition-colors disabled:bg-slate-200 disabled:text-slate-500"
            >
              {submittingWithdraw
                ? 'রিকোয়েস্ট পাঠানো হচ্ছে...'
                : `${activeMethodMeta.label}-এ উইথড্র রিকোয়েস্ট পাঠান`}
            </button>
          </form>
        </div>
      </div>

      {/* Withdrawal History */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900">উইথড্র ইতিহাস</h2>

        {loading ? (
          <div className="h-32 bg-white border border-slate-200 rounded-xl animate-pulse" />
        ) : withdrawals.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
            <Wallet
              className="w-8 h-8 text-slate-300 mx-auto mb-2.5"
              aria-hidden="true"
            />
            <p className="text-sm font-semibold text-slate-900 mb-1">
              এখনো কোনো উইথড্র রিকোয়েস্ট নেই
            </p>
            <p className="text-xs text-slate-500">
              অর্ডার সম্পন্ন হয়ে প্রফিট কার্ডে ন্যূনতম ৳৪০০ জমলে বিকাশ, নগদ বা রকেটে টাকা তুলতে পারবেন।
            </p>
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[680px]">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3.5 px-4">কোড ও তারিখ</th>
                    <th className="py-3.5 px-4">মাধ্যম</th>
                    <th className="py-3.5 px-4">নম্বর</th>
                    <th className="py-3.5 px-4 text-right">পরিমাণ</th>
                    <th className="py-3.5 px-4">অবস্থা</th>
                    <th className="py-3.5 px-4">TrxID / নোট</th>
                    <th className="py-3.5 px-4 text-right">রিসিট</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {withdrawals.map((w) => {
                    const mMeta = MFS_METHODS[w.method];
                    const sMeta = WITHDRAW_STATUS_META[w.status];
                    return (
                      <tr key={w.id} className="hover:bg-slate-50/70">
                        <td className="py-3.5 px-4">
                          <p className="font-mono text-xs text-slate-800 tabular-nums">
                            {w.withdrawalCode}
                          </p>
                          <p className="text-xs text-slate-500">
                            {formatDateTimeBn(w.createdAt)}
                          </p>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className="font-semibold"
                            style={{ color: mMeta.brandHex }}
                          >
                            {mMeta.label}
                          </span>
                          <span className="text-xs text-slate-500 ml-1.5">
                            · {w.accountType === 'personal' ? 'পার্সোনাল' : 'এজেন্ট'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-mono tabular-nums text-slate-800">
                          {w.accountNumber}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-nums text-slate-900">
                          {formatBDT(w.amount)}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`font-semibold ${sMeta.colorClass}`}>
                            {sMeta.label}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          {w.trxId ? (
                            <span className="font-mono text-xs text-slate-800">
                              {w.trxId}
                            </span>
                          ) : w.adminNote ? (
                            <span className="text-xs text-slate-600">
                              {w.adminNote}
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            disabled={downloadingWdrId === w.id}
                            onClick={() => void handleDownloadWithdrawalReceipt(w)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857] hover:text-[#065F46] disabled:opacity-50 whitespace-nowrap"
                          >
                            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {downloadingWdrId === w.id
                                ? 'তৈরি হচ্ছে...'
                                : 'রিসিট PDF'}
                            </span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
