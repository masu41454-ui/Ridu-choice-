export async function copyTextSafely(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below for restricted webviews
  }

  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

function sanitizeFilename(base: string): string {
  const cleaned = base
    .trim()
    .replace(/[^a-zA-Z0-9\u0980-\u09FF\-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || 'ridu-choice-product';
}

export async function downloadImageFile(
  url: string,
  baseName: string,
  index = 0
): Promise<boolean> {
  if (!url) return false;
  const safeBase = sanitizeFilename(baseName);
  const suffix = index > 0 ? `-${index + 1}` : '';
  const filename = `${safeBase}${suffix}.jpg`;

  try {
    let href = url;
    let revokeLater = false;

    if (!url.startsWith('data:')) {
      const response = await fetch(url, { mode: 'cors' });
      if (response.ok) {
        const blob = await response.blob();
        href = URL.createObjectURL(blob);
        revokeLater = true;
      }
    }

    const link = document.createElement('a');
    link.href = href;
    link.download = filename;
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    if (revokeLater) {
      window.setTimeout(() => URL.revokeObjectURL(href), 2000);
    }
    return true;
  } catch {
    // Last-resort direct download link
    try {
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return true;
    } catch {
      return false;
    }
  }
}

export async function downloadAllProductImages(
  urls: string[],
  productName: string
): Promise<number> {
  let saved = 0;
  for (let i = 0; i < urls.length; i += 1) {
    const ok = await downloadImageFile(urls[i], productName, i);
    if (ok) saved += 1;
    if (i < urls.length - 1) {
      await new Promise((resolve) => window.setTimeout(resolve, 260));
    }
  }
  return saved;
}
