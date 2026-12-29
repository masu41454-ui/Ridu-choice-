import { ChangeEvent, FormEvent, useState } from 'react';
import { ImagePlus, ShieldAlert, UserCheck } from 'lucide-react';
import {
  BD_PHONE_REGEX,
  BRAND_LOGO_URL,
  BRAND_NAME,
  FIELD_LIMITS,
  UserProfile,
} from '../types/models';
import { compressGalleryImage } from '../lib/imageCompressor';

interface ResellerProfileModalProps {
  profile: UserProfile;
  mandatory?: boolean;
  onSave: (payload: {
    displayName: string;
    phone: string;
    whatsapp: string;
    shopName: string;
    photoUrl: string;
  }) => Promise<void>;
  onClose?: () => void;
}

export function ResellerProfileModal({
  profile,
  mandatory = false,
  onSave,
  onClose,
}: ResellerProfileModalProps) {
  const [displayName, setDisplayName] = useState(profile.displayName || '');
  const [shopName, setShopName] = useState(profile.shopName || '');
  const [phone, setPhone] = useState(profile.phone || '');
  const [whatsapp, setWhatsapp] = useState(profile.whatsapp || '');
  const [photoUrl, setPhotoUrl] = useState(profile.photoUrl || '');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handlePhotoSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    setUploadingPhoto(true);
    try {
      const compressed = await compressGalleryImage(file, { maxDimension: 360 });
      setPhotoUrl(compressed);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'ছবি আপলোড করতে সমস্যা হয়েছে।'
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanPhone = phone.trim().replace(/\D/g, '');
    const cleanWa = whatsapp.trim().replace(/\D/g, '');

    if (displayName.trim().length < 2) {
      setError('আপনার পূর্ণ নাম লিখুন।');
      return;
    }
    if (!BD_PHONE_REGEX.test(cleanPhone)) {
      setError('সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।');
      return;
    }
    if (!BD_PHONE_REGEX.test(cleanWa)) {
      setError('সঠিক ১১ ডিজিটের WhatsApp নম্বর দিন (যেমন: 018XXXXXXXX)।');
      return;
    }
    if (!photoUrl.trim()) {
      setError('আপনার নিজের ছবি (প্রোফাইল পিকচার) আপলোড করা বাধ্যতামূলক।');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        displayName: displayName.trim(),
        phone: cleanPhone,
        whatsapp: cleanWa,
        shopName: shopName.trim(),
        photoUrl: photoUrl.trim(),
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'তথ্য সংরক্ষণ করতে সমস্যা হয়েছে।'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-[2px] p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-complete-title"
    >
      <div className="bg-white rounded-xl border border-slate-200 w-full max-w-lg my-auto overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src={BRAND_LOGO_URL}
              alt={BRAND_NAME}
              className="w-9 h-9 rounded-full object-cover border border-[#D4AF37] bg-black shrink-0"
            />
            <div>
              <h2
                id="profile-complete-title"
                className="text-base sm:text-lg font-bold text-slate-900"
              >
                রিসেলার তথ্য ও ছবি সম্পূর্ণ করুন
              </h2>
              <p className="text-xs text-slate-500">
                আইডি: <span className="font-mono">{profile.resellerId}</span>
              </p>
            </div>
          </div>
          {!mandatory && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="text-xs font-medium text-slate-500 hover:text-slate-900 px-2.5 py-1 rounded-lg hover:bg-slate-100"
            >
              বন্ধ করুন
            </button>
          )}
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="p-6 space-y-4">
          {mandatory && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-amber-900">
              <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                অর্ডার ও প্রফিট কার্ড চালু করতে আপনার <strong>ফোন নম্বর</strong>,{' '}
                <strong>WhatsApp নম্বর</strong> এবং <strong>প্রোফাইল ছবি</strong> যুক্ত করা বাধ্যতামূলক।
              </span>
            </div>
          )}

          {/* Profile Photo Upload */}
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-xl overflow-hidden border-2 border-[#D4AF37]/70 bg-slate-100 shrink-0 flex items-center justify-center">
              {photoUrl ? (
                <img
                  src={photoUrl}
                  alt={displayName || 'রিসেলার ছবি'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-xs text-slate-400 text-center px-1">
                  ছবি নেই
                </span>
              )}
            </div>
            <div className="flex-1 space-y-1.5">
              <p className="text-sm font-medium text-slate-800">
                রিসেলারের ছবি <span className="text-rose-600">*</span>
              </p>
              <label className="inline-flex items-center gap-2 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg cursor-pointer transition-colors">
                <ImagePlus className="w-4 h-4 text-[#047857]" aria-hidden="true" />
                <span>
                  {uploadingPhoto
                    ? 'ছবি প্রসেস হচ্ছে...'
                    : photoUrl
                    ? 'ছবি পরিবর্তন করুন'
                    : 'গ্যালারি থেকে ছবি দিন'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  disabled={uploadingPhoto}
                  onChange={(e) => void handlePhotoSelect(e)}
                  className="sr-only"
                />
              </label>
              <p className="text-[11px] text-slate-500">
                এই ছবিটি আপনার প্রফিট কার্ডে প্রদর্শিত হবে।
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                আপনার নাম <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.DISPLAY_NAME_MAX}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="আপনার পূর্ণ নাম"
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#047857]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                দোকান বা পেজের নাম
              </label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.SHOP_NAME_MAX}
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                placeholder="যেমন: আলিফ ফ্যাশন হাউজ"
                className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#047857]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              মোবাইল নম্বর (১১ ডিজিট) <span className="text-rose-600">*</span>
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
              className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#047857]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-slate-700">
                WhatsApp নম্বর (১১ ডিজিট) <span className="text-rose-600">*</span>
              </label>
              <button
                type="button"
                onClick={() => setWhatsapp(phone)}
                className="text-[11px] font-semibold text-[#047857] hover:underline"
              >
                ফোন নম্বরই WhatsApp
              </button>
            </div>
            <input
              type="tel"
              required
              maxLength={11}
              value={whatsapp}
              onChange={(e) =>
                setWhatsapp(e.target.value.replace(/\D/g, '').slice(0, 11))
              }
              placeholder="018XXXXXXXX"
              className="w-full px-3.5 py-2.5 border border-slate-200 rounded-lg text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#047857]"
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-rose-700" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={saving || uploadingPhoto}
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 bg-[#047857] hover:bg-[#065F46] text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60"
          >
            <UserCheck className="w-4 h-4" aria-hidden="true" />
            <span>
              {saving ? 'সংরক্ষণ হচ্ছে...' : 'তথ্য সংরক্ষণ করে এগিয়ে যান'}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}
