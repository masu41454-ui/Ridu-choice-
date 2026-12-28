import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';
import {
  BRAND_LOGO_URL,
  BRAND_NAME,
  BRAND_TAGLINE,
  CATEGORY_LABELS,
  MFS_METHODS,
  ORDER_STATUS_META,
  Product,
  ResellerOrder,
  SUPPORT_NOTE,
  SUPPORT_WHATSAPP,
  UserProfile,
  WITHDRAW_STATUS_META,
  WithdrawalRequest,
} from '../types/models';
import { formatBDT, formatDateTimeBn } from './format';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getBrandHeaderHtml(docTitle: string, docCode: string): string {
  const nowLabel = new Date().toLocaleString('bn-BD', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return `
    <div style="display:flex;align-items:center;justify-content:space-between;padding-bottom:18px;border-bottom:2px solid #0F172A;margin-bottom:22px;">
      <div style="display:flex;align-items:center;gap:14px;">
        <img src="${BRAND_LOGO_URL}" alt="${escapeHtml(BRAND_NAME)}" style="width:62px;height:62px;border-radius:9999px;object-fit:cover;border:2px solid #D4AF37;background:#000000;" />
        <div>
          <div style="font-size:24px;font-weight:700;letter-spacing:0.04em;color:#0F172A;line-height:1.15;">${escapeHtml(BRAND_NAME)}</div>
          <div style="font-size:12px;color:#64748B;margin-top:3px;">${escapeHtml(BRAND_TAGLINE)}</div>
        </div>
      </div>
      <div style="text-align:right;">
        <div style="font-size:16px;font-weight:700;color:#047857;">${escapeHtml(docTitle)}</div>
        <div style="font-family:'IBM Plex Mono',monospace;font-size:12px;color:#334155;margin-top:3px;">${escapeHtml(docCode)}</div>
        <div style="font-size:11px;color:#64748B;margin-top:2px;">তারিখ: ${escapeHtml(nowLabel)}</div>
      </div>
    </div>
  `;
}

function getBrandFooterHtml(extraNote?: string): string {
  return `
    <div style="margin-top:28px;padding-top:14px;border-top:1px solid #E2E8F0;display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:11px;color:#64748B;">
      <div style="display:flex;align-items:center;gap:8px;">
        <img src="${BRAND_LOGO_URL}" alt="${escapeHtml(BRAND_NAME)}" style="width:20px;height:20px;border-radius:9999px;object-fit:cover;" />
        <span style="font-weight:600;color:#0F172A;">${escapeHtml(BRAND_NAME)}</span>
        <span>· ${escapeHtml(extraNote || 'অফিসিয়াল ডিজিটাল রিসিট')}</span>
      </div>
      <div>${escapeHtml(SUPPORT_NOTE)} · WhatsApp: <strong style="font-family:'IBM Plex Mono',monospace;color:#0F172A;">${escapeHtml(SUPPORT_WHATSAPP)}</strong></div>
    </div>
  `;
}

async function waitForImages(container: HTMLElement): Promise<void> {
  const images = Array.from(container.querySelectorAll('img'));
  await Promise.all(
    images.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete) {
            resolve();
            return;
          }
          const done = () => resolve();
          img.addEventListener('load', done, { once: true });
          img.addEventListener('error', done, { once: true });
          window.setTimeout(done, 4000);
        })
    )
  );
}

async function renderHtmlToPdf(innerHtml: string, filename: string): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const wrapper = document.createElement('div');
  wrapper.style.position = 'fixed';
  wrapper.style.left = '-10000px';
  wrapper.style.top = '0';
  wrapper.style.width = '794px';
  wrapper.style.backgroundColor = '#FFFFFF';
  wrapper.style.color = '#0F172A';
  wrapper.style.padding = '36px 40px';
  wrapper.style.fontFamily = '"Hind Siliguri", system-ui, -apple-system, sans-serif';
  wrapper.style.boxSizing = 'border-box';
  wrapper.innerHTML = innerHtml;

  document.body.appendChild(wrapper);

  try {
    await waitForImages(wrapper);

    const canvas = await html2canvas(wrapper, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#FFFFFF',
      logging: false,
    });

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const imgWidth = pageWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    const imgData = canvas.toDataURL('image/png');

    let heightLeft = imgHeight;
    let position = 0;

    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;

    while (heightLeft > 2) {
      position -= pageHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
    }

    pdf.save(filename);
  } finally {
    document.body.removeChild(wrapper);
  }
}

export async function downloadOrderReceiptPdf(
  order: ResellerOrder
): Promise<void> {
  const statusLabel = ORDER_STATUS_META[order.status]?.label || order.status;
  const areaLabel =
    order.customerArea === 'inside_dhaka' ? 'ঢাকার ভেতরে' : 'ঢাকার বাইরে';
  const productSubtotal = order.sellingPrice * order.quantity;

  const html = `
    ${getBrandHeaderHtml('অর্ডার রিসিট / ইনভয়েস', order.orderCode)}

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:20px;">
      <div style="border:1px solid #E2E8F0;border-radius:10px;padding:14px 16px;background:#F8FAFC;">
        <div style="font-size:11px;font-weight:700;color:#64748B;margin-bottom:6px;">কাস্টমারের তথ্য</div>
        <div style="font-size:15px;font-weight:700;color:#0F172A;">${escapeHtml(order.customerName)}</div>
        <div style="font-family:'IBM Plex Mono',monospace;font-size:13px;color:#334155;margin-top:3px;">${escapeHtml(order.customerPhone)}</div>
        <div style="font-size:12px;color:#475569;margin-top:5px;line-height:1.5;">${escapeHtml(order.customerAddress)} (${escapeHtml(areaLabel)})</div>
      </div>

      <div style="border:1px solid #E2E8F0;border-radius:10px;padding:14px 16px;background:#F8FAFC;">
        <div style="font-size:11px;font-weight:700;color:#64748B;margin-bottom:6px;">রিসেলার ও অর্ডার তথ্য</div>
        <div style="font-size:14px;font-weight:600;color:#0F172A;">${escapeHtml(order.resellerName)}</div>
        <div style="font-family:'IBM Plex Mono',monospace;font-size:12px;color:#334155;margin-top:3px;">আইডি: ${escapeHtml(order.resellerId)}</div>
        <div style="font-size:12px;color:#475569;margin-top:5px;">অবস্থা: <strong style="color:#047857;">${escapeHtml(statusLabel)}</strong></div>
        <div style="font-size:11px;color:#64748B;margin-top:3px;">সময়: ${escapeHtml(formatDateTimeBn(order.createdAt))}</div>
      </div>
    </div>

    <table style="width:100%;border-collapse:collapse;margin-bottom:20px;font-size:13px;">
      <thead>
        <tr style="background:#0F172A;color:#FFFFFF;">
          <th style="padding:10px 12px;text-align:left;">পণ্যের বিবরণ</th>
          <th style="padding:10px 12px;text-align:center;">পরিমাণ</th>
          <th style="padding:10px 12px;text-align:right;">একক বিক্রয় মূল্য</th>
          <th style="padding:10px 12px;text-align:right;">মোট</th>
        </tr>
      </thead>
      <tbody>
        <tr style="border-bottom:1px solid #E2E8F0;">
          <td style="padding:12px;">
            <div style="font-weight:600;color:#0F172A;">${escapeHtml(order.productName)}</div>
            ${order.note ? `<div style="font-size:11px;color:#64748B;margin-top:3px;">নোট: ${escapeHtml(order.note)}</div>` : ''}
          </td>
          <td style="padding:12px;text-align:center;font-family:'IBM Plex Mono',monospace;">${order.quantity} পিস</td>
          <td style="padding:12px;text-align:right;font-family:'IBM Plex Mono',monospace;">${formatBDT(order.sellingPrice)}</td>
          <td style="padding:12px;text-align:right;font-family:'IBM Plex Mono',monospace;font-weight:600;">${formatBDT(productSubtotal)}</td>
        </tr>
      </tbody>
    </table>

    <div style="display:flex;justify-content:flex-end;margin-bottom:16px;">
      <div style="width:310px;border:1px solid #E2E8F0;border-radius:10px;padding:14px 16px;background:#F8FAFC;font-size:13px;">
        <div style="display:flex;justify-content:space-between;margin-bottom:6px;color:#475569;">
          <span>পণ্যের মূল্য</span>
          <span style="font-family:'IBM Plex Mono',monospace;">${formatBDT(productSubtotal)}</span>
        </div>
        <div style="display:flex;justify-content:space-between;margin-bottom:8px;color:#475569;">
          <span>ডেলিভারি চার্জ</span>
          <span style="font-family:'IBM Plex Mono',monospace;">${formatBDT(order.deliveryCharge)}</span>
        </div>
        <div style="display:flex;justify-content:space-between;padding-top:8px;border-top:1px solid #CBD5E1;font-size:15px;font-weight:700;color:#0F172A;">
          <span>কাস্টমার মোট বিল (COD)</span>
          <span style="font-family:'IBM Plex Mono',monospace;">${formatBDT(order.totalCustomerAmount)}</span>
        </div>
        <div style="display:flex;justify-content:space-between;margin-top:8px;padding-top:8px;border-top:1px dashed #CBD5E1;font-size:13px;font-weight:700;color:#047857;">
          <span>রিসেলার প্রফিট</span>
          <span style="font-family:'IBM Plex Mono',monospace;">+${formatBDT(order.expectedProfit)}</span>
        </div>
      </div>
    </div>

    ${getBrandFooterHtml(`অর্ডার কোড: ${order.orderCode}`)}
  `;

  await renderHtmlToPdf(html, `RIDU_CHOICE_${order.orderCode}.pdf`);
}

export async function downloadWithdrawalReceiptPdf(
  w: WithdrawalRequest
): Promise<void> {
  const m = MFS_METHODS[w.method];
  const statusLabel = WITHDRAW_STATUS_META[w.status]?.label || w.status;
  const acctType = w.accountType === 'personal' ? 'পার্সোনাল' : 'এজেন্ট';

  const html = `
    ${getBrandHeaderHtml('উইথড্র পেমেন্ট রিসিট', w.withdrawalCode)}

    <div style="border:1px solid #E2E8F0;border-radius:12px;padding:20px;background:#F8FAFC;margin-bottom:20px;">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;font-size:13px;">
        <div>
          <div style="color:#64748B;font-size:11px;margin-bottom:3px;">রিসেলার নাম ও আইডি</div>
          <div style="font-weight:700;color:#0F172A;font-size:15px;">${escapeHtml(w.resellerName)}</div>
          <div style="font-family:'IBM Plex Mono',monospace;color:#334155;margin-top:2px;">${escapeHtml(w.resellerId)}</div>
        </div>
        <div style="text-align:right;">
          <div style="color:#64748B;font-size:11px;margin-bottom:3px;">পেমেন্ট অবস্থা</div>
          <div style="font-weight:700;font-size:15px;color:#047857;">${escapeHtml(statusLabel)}</div>
          <div style="color:#64748B;font-size:11px;margin-top:2px;">${escapeHtml(formatDateTimeBn(w.createdAt))}</div>
        </div>
      </div>
    </div>

    <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:18px;">
      <tbody>
        <tr style="border-bottom:1px solid #E2E8F0;">
          <td style="padding:10px 4px;color:#64748B;">উইথড্র মাধ্যম</td>
          <td style="padding:10px 4px;text-align:right;font-weight:700;color:${m.brandHex};">${escapeHtml(m.label)} (${escapeHtml(acctType)})</td>
        </tr>
        <tr style="border-bottom:1px solid #E2E8F0;">
          <td style="padding:10px 4px;color:#64748B;">অ্যাকাউন্ট নম্বর</td>
          <td style="padding:10px 4px;text-align:right;font-family:'IBM Plex Mono',monospace;font-weight:600;">${escapeHtml(w.accountNumber)}</td>
        </tr>
        <tr style="border-bottom:1px solid #E2E8F0;">
          <td style="padding:10px 4px;color:#64748B;">উইথড্র পরিমাণ</td>
          <td style="padding:10px 4px;text-align:right;font-family:'IBM Plex Mono',monospace;font-size:16px;font-weight:700;color:#0F172A;">${formatBDT(w.amount)}</td>
        </tr>
        <tr style="border-bottom:1px solid #E2E8F0;">
          <td style="padding:10px 4px;color:#64748B;">TrxID / রেফারেন্স</td>
          <td style="padding:10px 4px;text-align:right;font-family:'IBM Plex Mono',monospace;">${escapeHtml(w.trxId || 'অপেক্ষমাণ')}</td>
        </tr>
        ${
          w.adminNote
            ? `<tr style="border-bottom:1px solid #E2E8F0;">
                <td style="padding:10px 4px;color:#64748B;">অ্যাডমিন নোট</td>
                <td style="padding:10px 4px;text-align:right;">${escapeHtml(w.adminNote)}</td>
              </tr>`
            : ''
        }
      </tbody>
    </table>

    ${getBrandFooterHtml(`উইথড্র কোড: ${w.withdrawalCode}`)}
  `;

  await renderHtmlToPdf(html, `RIDU_CHOICE_${w.withdrawalCode}.pdf`);
}

export async function downloadWalletStatementPdf(
  profile: UserProfile,
  orders: ResellerOrder[],
  withdrawals: WithdrawalRequest[]
): Promise<void> {
  const orderRows = orders
    .slice(0, 20)
    .map(
      (o) => `
      <tr style="border-bottom:1px solid #E2E8F0;">
        <td style="padding:8px 6px;font-family:'IBM Plex Mono',monospace;font-size:11px;">${escapeHtml(o.orderCode)}</td>
        <td style="padding:8px 6px;">${escapeHtml(o.productName)} (×${o.quantity})</td>
        <td style="padding:8px 6px;text-align:right;font-family:'IBM Plex Mono',monospace;">${formatBDT(o.totalCustomerAmount)}</td>
        <td style="padding:8px 6px;text-align:right;font-family:'IBM Plex Mono',monospace;color:#047857;font-weight:600;">+${formatBDT(o.expectedProfit)}</td>
        <td style="padding:8px 6px;">${escapeHtml(ORDER_STATUS_META[o.status]?.label || o.status)}</td>
      </tr>
    `
    )
    .join('');

  const withdrawRows = withdrawals
    .slice(0, 20)
    .map(
      (w) => `
      <tr style="border-bottom:1px solid #E2E8F0;">
        <td style="padding:8px 6px;font-family:'IBM Plex Mono',monospace;font-size:11px;">${escapeHtml(w.withdrawalCode)}</td>
        <td style="padding:8px 6px;">${escapeHtml(MFS_METHODS[w.method].label)}</td>
        <td style="padding:8px 6px;font-family:'IBM Plex Mono',monospace;">${escapeHtml(w.accountNumber)}</td>
        <td style="padding:8px 6px;text-align:right;font-family:'IBM Plex Mono',monospace;font-weight:600;">${formatBDT(w.amount)}</td>
        <td style="padding:8px 6px;">${escapeHtml(WITHDRAW_STATUS_META[w.status]?.label || w.status)}</td>
      </tr>
    `
    )
    .join('');

  const html = `
    ${getBrandHeaderHtml('রিসেলার প্রফিট স্টেটমেন্ট', profile.resellerId)}

    <div style="border:1px solid #E2E8F0;border-radius:10px;padding:14px 16px;background:#0F172A;color:#FFFFFF;margin-bottom:18px;display:flex;justify-content:space-between;align-items:center;">
      <div>
        <div style="font-size:11px;color:#94A3B8;">রিসেলার প্রোফাইল</div>
        <div style="font-size:16px;font-weight:700;margin-top:2px;">${escapeHtml(profile.shopName || profile.displayName)}</div>
        <div style="font-family:'IBM Plex Mono',monospace;font-size:12px;color:#CBD5E1;margin-top:2px;">আইডি: ${escapeHtml(profile.resellerId)}</div>
      </div>
      <div style="text-align:right;">
        <div style="font-size:11px;color:#94A3B8;">বর্তমান কার্ড ব্যালেন্স</div>
        <div style="font-family:'IBM Plex Mono',monospace;font-size:22px;font-weight:700;color:#34D399;">${formatBDT(profile.profitBalance)}</div>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-bottom:22px;font-size:12px;">
      <div style="border:1px solid #E2E8F0;border-radius:8px;padding:10px 12px;">
        <div style="color:#64748B;">মোট অর্ডার</div>
        <div style="font-family:'IBM Plex Mono',monospace;font-size:16px;font-weight:700;margin-top:2px;">${profile.ordersCount}</div>
      </div>
      <div style="border:1px solid #E2E8F0;border-radius:8px;padding:10px 12px;">
        <div style="color:#64748B;">মোট অর্জিত লাভ</div>
        <div style="font-family:'IBM Plex Mono',monospace;font-size:16px;font-weight:700;margin-top:2px;">${formatBDT(profile.totalEarned)}</div>
      </div>
      <div style="border:1px solid #E2E8F0;border-radius:8px;padding:10px 12px;">
        <div style="color:#64748B;">মোট উত্তোলন</div>
        <div style="font-family:'IBM Plex Mono',monospace;font-size:16px;font-weight:700;color:#047857;margin-top:2px;">${formatBDT(profile.totalWithdrawn)}</div>
      </div>
    </div>

    <div style="font-size:14px;font-weight:700;color:#0F172A;margin-bottom:8px;">সাম্প্রতিক অর্ডারসমূহ</div>
    <table style="width:100%;border-collapse:collapse;font-size:12px;margin-bottom:22px;">
      <thead>
        <tr style="background:#F1F5F9;color:#475569;">
          <th style="padding:8px 6px;text-align:left;">কোড</th>
          <th style="padding:8px 6px;text-align:left;">পণ্য</th>
          <th style="padding:8px 6px;text-align:right;">মোট বিল</th>
          <th style="padding:8px 6px;text-align:right;">প্রফিট</th>
          <th style="padding:8px 6px;text-align:left;">অবস্থা</th>
        </tr>
      </thead>
      <tbody>
        ${orderRows || '<tr><td colspan="5" style="padding:12px;text-align:center;color:#64748B;">কোনো অর্ডার নেই</td></tr>'}
      </tbody>
    </table>

    <div style="font-size:14px;font-weight:700;color:#0F172A;margin-bottom:8px;">উইথড্র লেনদেন (বিকাশ · নগদ · রকেট)</div>
    <table style="width:100%;border-collapse:collapse;font-size:12px;">
      <thead>
        <tr style="background:#F1F5F9;color:#475569;">
          <th style="padding:8px 6px;text-align:left;">কোড</th>
          <th style="padding:8px 6px;text-align:left;">মাধ্যম</th>
          <th style="padding:8px 6px;text-align:left;">নম্বর</th>
          <th style="padding:8px 6px;text-align:right;">পরিমাণ</th>
          <th style="padding:8px 6px;text-align:left;">অবস্থা</th>
        </tr>
      </thead>
      <tbody>
        ${withdrawRows || '<tr><td colspan="5" style="padding:12px;text-align:center;color:#64748B;">কোনো উইথড্র নেই</td></tr>'}
      </tbody>
    </table>

    ${getBrandFooterHtml(`রিসেলার আইডি: ${profile.resellerId}`)}
  `;

  await renderHtmlToPdf(html, `RIDU_CHOICE_Statement_${profile.resellerId}.pdf`);
}

export async function downloadCatalogPdf(products: Product[]): Promise<void> {
  const rows = products
    .map((p) => {
      const profit = Math.max(0, p.productPrice - p.resellerPrice);
      return `
        <tr style="border-bottom:1px solid #E2E8F0;">
          <td style="padding:9px 8px;">
            <div style="font-weight:600;color:#0F172A;">${escapeHtml(p.name)}</div>
            <div style="font-size:11px;color:#64748B;">${escapeHtml(CATEGORY_LABELS[p.category])} · SKU: ${escapeHtml(p.sku)}</div>
          </td>
          <td style="padding:9px 8px;text-align:right;font-family:'IBM Plex Mono',monospace;">${formatBDT(p.productPrice)}</td>
          <td style="padding:9px 8px;text-align:right;font-family:'IBM Plex Mono',monospace;font-weight:700;">${formatBDT(p.resellerPrice)}</td>
          <td style="padding:9px 8px;text-align:right;font-family:'IBM Plex Mono',monospace;color:#047857;font-weight:700;">+${formatBDT(profit)}</td>
          <td style="padding:9px 8px;text-align:right;font-family:'IBM Plex Mono',monospace;">${p.stock}</td>
        </tr>
      `;
    })
    .join('');

  const html = `
    ${getBrandHeaderHtml('পণ্য ক্যাটালগ ও রিসেলার প্রাইস তালিকা', `মোট ${products.length} টি পণ্য`)}

    <table style="width:100%;border-collapse:collapse;font-size:12px;">
      <thead>
        <tr style="background:#0F172A;color:#FFFFFF;">
          <th style="padding:10px 8px;text-align:left;">পণ্যের নাম ও কোড</th>
          <th style="padding:10px 8px;text-align:right;">প্রোডাক্ট প্রাইস</th>
          <th style="padding:10px 8px;text-align:right;">রিসেলার প্রাইস</th>
          <th style="padding:10px 8px;text-align:right;">প্রতি পিস লাভ</th>
          <th style="padding:10px 8px;text-align:right;">স্টক</th>
        </tr>
      </thead>
      <tbody>
        ${rows}
      </tbody>
    </table>

    ${getBrandFooterHtml('রিসেলার অর্ডার ও প্রাইস লিস্ট')}
  `;

  await renderHtmlToPdf(html, 'RIDU_CHOICE_Product_Catalog.pdf');
}
