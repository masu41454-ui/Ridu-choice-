const DEFAULT_MAX_DIMENSION = 560;
const MAX_DATA_URL_LENGTH = 135000;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('ছবি পড়া যায়নি।'));
      }
    };
    reader.onerror = () => reject(new Error('ছবি লোড করতে সমস্যা হয়েছে।'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('সঠিক ছবি ফরম্যাট নয়।'));
    img.src = src;
  });
}

export async function compressGalleryImage(
  file: File,
  options?: { maxDimension?: number }
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('শুধুমাত্র ছবি ফাইল (JPG, PNG, WebP) নির্বাচন করুন।');
  }

  const maxDimension = options?.maxDimension ?? DEFAULT_MAX_DIMENSION;
  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawDataUrl);

  const scale = Math.min(
    1,
    maxDimension / Math.max(img.width || 1, img.height || 1)
  );
  const targetWidth = Math.max(1, Math.round(img.width * scale));
  const targetHeight = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('ব্রাউজার ছবি প্রসেস করতে পারেনি।');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const qualities = [0.74, 0.62, 0.5, 0.38];
  for (const q of qualities) {
    const compressed = canvas.toDataURL('image/jpeg', q);
    if (compressed.length <= MAX_DATA_URL_LENGTH) {
      return compressed;
    }
  }

  // Final smaller resize if still unusually dense
  canvas.width = Math.max(1, Math.round(targetWidth * 0.7));
  canvas.height = Math.max(1, Math.round(targetHeight * 0.7));
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  return canvas.toDataURL('image/jpeg', 0.5);
}
