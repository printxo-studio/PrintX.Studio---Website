import { prisma } from "@/lib/prisma";

export interface BosSignatureConfig {
  enabled: boolean;
  imageUrl: string;
  signatoryName: string;
  designation: string;
  align: "left" | "center" | "right";
  scale: number;
  offsetX: number;
  offsetY: number;
}

export interface BosSystemSettings {
  gstEnabled: boolean;
  gstin: string;
  defaultGstRate: number;
  invoiceTypeWithGst: string;
  invoiceTypeWithoutGst: string;
  taxExemptionNote: string;
  companyName: string;
  legalName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  logoUrl: string;
  signatureEnabled: boolean;
  signatureImage: string;
  signatureSignatoryName: string;
  signatureDesignation: string;
  signatureAlign: "left" | "center" | "right";
  signatureScale: number;
  signatureOffsetX: number;
  signatureOffsetY: number;
}

const DEFAULT_BOS_SETTINGS: BosSystemSettings = {
  gstEnabled: false,
  gstin: "",
  defaultGstRate: 18,
  invoiceTypeWithGst: "TAX INVOICE",
  invoiceTypeWithoutGst: "BILL OF SUPPLY / COMMERCIAL INVOICE",
  taxExemptionNote:
    "Declaration: Composition / Unregistered Supplier under GST Law — Not eligible to collect tax on supplies.",
  companyName: "Layers3D",
  legalName: "Layers3D",
  email: "printxo.studio@gmail.com",
  phone: "+91 8778441324",
  address: "Coimbatore North, Coimbatore, Tamilnadu",
  city: "Coimbatore",
  state: "Tamilnadu",
  pincode: "641027",
  logoUrl: "/logo.png",
  signatureEnabled: true,
  signatureImage: "",
  signatureSignatoryName: "Authorized Signatory",
  signatureDesignation: "Studio Director",
  signatureAlign: "right",
  signatureScale: 1,
  signatureOffsetX: 0,
  signatureOffsetY: 0,
};

export function escapeHtml(input: unknown): string {
  return String(input ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function resolveLogoSrc(logoUrl?: string | null): string {
  const val = String(logoUrl || "").trim();
  if (!val) return "/logo.png";
  if (val.startsWith("data:image/") || val.startsWith("http://") || val.startsWith("https://")) {
    return val;
  }
  // If BOS saved a local /uploads/... logo that does not exist on Website, fallback safely via onerror
  return val;
}

export async function getBosDocSettingsAndSignature(
  docType: "INVOICE" | "QUOTE",
  docId: string
): Promise<{ settings: BosSystemSettings; sigConfig: BosSignatureConfig }> {
  const cleanId = docId.replace(/[^a-zA-Z0-9_-]/g, "");
  const sigKey = `DOC_SIG_${docType}_${cleanId}`;

  const [sysRow, sigRow] = await Promise.all([
    prisma.setting.findUnique({ where: { key: "PRINTXO_SYSTEM_CONFIG" } }),
    prisma.setting.findUnique({ where: { key: sigKey } }),
  ]);

  let parsedSys: Partial<BosSystemSettings> = {};
  if (sysRow?.value) {
    try {
      parsedSys = JSON.parse(sysRow.value);
    } catch {}
  }

  const settings: BosSystemSettings = { ...DEFAULT_BOS_SETTINGS, ...parsedSys };

  let sigConfig: BosSignatureConfig = {
    enabled: settings.signatureEnabled ?? true,
    imageUrl: settings.signatureImage || "",
    signatoryName: settings.signatureSignatoryName || "Authorized Signatory",
    designation: settings.signatureDesignation || "Studio Director",
    align: settings.signatureAlign || "right",
    scale: typeof settings.signatureScale === "number" ? settings.signatureScale : 1,
    offsetX: typeof settings.signatureOffsetX === "number" ? settings.signatureOffsetX : 0,
    offsetY: typeof settings.signatureOffsetY === "number" ? settings.signatureOffsetY : 0,
  };

  if (sigRow?.value) {
    try {
      const override = JSON.parse(sigRow.value);
      sigConfig = { ...sigConfig, ...override };
    } catch {}
  }

  return { settings, sigConfig };
}

function renderSignatureBlockHtml(sigConfig: BosSignatureConfig, companyName: string): string {
  const justify =
    sigConfig.align === "left"
      ? "flex-start"
      : sigConfig.align === "center"
      ? "center"
      : "flex-end";
  const textAlign = sigConfig.align || "right";
  const imgWidth = Math.round(145 * (sigConfig.scale || 1));
  const imgMaxHeight = Math.round(68 * (sigConfig.scale || 1));

  if (!sigConfig.enabled) {
    return `
      <div class="print-signature-col" style="text-align: right; display: flex; flex-direction: column; justify-content: flex-end; align-items: flex-end;">
        <div style="font-size: 12px; font-weight: 700; color: #171617;">For ${escapeHtml(companyName)}</div>
        <div style="height: 34px;"></div>
        <div style="width: 170px; border-top: 1px solid #94a3b8; padding-top: 4px; font-size: 10.5px; color: #64748b;">
          Authorized Signatory
        </div>
      </div>
    `;
  }

  const sigVisual = sigConfig.imageUrl
    ? `<img src="${escapeHtml(sigConfig.imageUrl)}" alt="Authorized Signature / Company Stamp" style="width: ${imgWidth}px; max-width: 100%; max-height: ${imgMaxHeight}px; object-fit: contain; display: block; transform: translate(${sigConfig.offsetX || 0}px, ${sigConfig.offsetY || 0}px); -webkit-print-color-adjust: exact; print-color-adjust: exact;" />`
    : `<div style="font-family: Georgia, serif; font-style: italic; font-size: ${Math.round(18 * (sigConfig.scale || 1))}px; font-weight: 600; color: #0f172a; transform: translate(${sigConfig.offsetX || 0}px, ${sigConfig.offsetY || 0}px); padding: 6px 4px;">${escapeHtml(sigConfig.signatoryName || "Authorized Signatory")}</div>`;

  return `
    <div class="print-signature-col" style="display: flex; flex-direction: column; justify-content: flex-end; align-items: ${justify}; text-align: ${textAlign};">
      <div style="font-size: 11.5px; font-weight: 700; color: #171617; margin-bottom: 4px;">For ${escapeHtml(companyName)}</div>
      <div style="min-height: 62px; min-width: 185px; display: flex; align-items: flex-end; justify-content: ${justify}; padding: 4px 0; position: relative;">
        ${sigVisual}
      </div>
      <div style="width: 195px; border-top: 1px solid #64748b; padding-top: 5px; display: flex; flex-direction: column; gap: 1px;">
        <div style="font-size: 11.5px; font-weight: 800; color: #0f172a;">${escapeHtml(sigConfig.signatoryName || "Authorized Signatory")}</div>
        ${sigConfig.designation ? `<div style="font-size: 10.5px; font-weight: 600; color: #475569;">${escapeHtml(sigConfig.designation)}</div>` : ""}
        <div style="font-size: 9.5px; color: #94a3b8; margin-top: 2px;">Electronic Signature &bull; Commercial Issue</div>
      </div>
    </div>
  `;
}

const SHARED_PRINT_CSS = `
  body {
    margin: 0;
    padding: 24px 12px;
    background-color: #f1f5f9;
    color: #0f172a;
    font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  }
  .print-sheet {
    max-width: 820px;
    margin: 0 auto;
    padding: 36px 40px;
    background-color: #ffffff;
    color: #0f172a;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
    box-sizing: border-box;
  }
  .print-toolbar {
    max-width: 820px;
    margin: 0 auto 14px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
  }
  .print-btn {
    background-color: #0f172a;
    color: #ffffff;
    border: none;
    padding: 9px 18px;
    border-radius: 8px;
    font-size: 12.5px;
    font-weight: 700;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .print-btn:hover { background-color: #1e293b; }
  .back-link {
    color: #334155;
    text-decoration: none;
    font-size: 12.5px;
    font-weight: 600;
  }
  @media screen and (max-width: 768px) {
    body { padding: 10px; }
    .print-sheet {
      padding: 18px 14px !important;
      border-radius: 14px;
      max-width: 100% !important;
      width: 100% !important;
      overflow-x: hidden;
    }
    .print-doc-header {
      flex-direction: column !important;
      gap: 14px !important;
      margin-bottom: 20px !important;
      padding-bottom: 14px;
      border-bottom: 1px solid #f1f5f9;
    }
    .print-logo-box {
      width: auto !important;
      max-width: 165px;
      height: 42px !important;
      margin-bottom: 4px !important;
    }
    .print-logo-box img { height: 40px !important; }
    .print-doc-meta {
      text-align: left !important;
      max-width: 100% !important;
      width: 100%;
    }
    .print-doc-title { font-size: 17px !important; line-height: 1.25; }
    .print-info-grid {
      grid-template-columns: 1fr !important;
      gap: 12px !important;
      padding: 14px !important;
      margin-bottom: 18px !important;
    }
    .print-table-wrap {
      width: 100%;
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
      margin-bottom: 18px;
    }
    .print-items-table { min-width: 480px; font-size: 11.5px !important; margin-bottom: 0 !important; }
    .print-items-table th, .print-items-table td { padding: 8px 8px !important; }
    .print-totals-row {
      flex-direction: column !important;
      gap: 16px !important;
      margin-bottom: 22px !important;
      align-items: stretch !important;
    }
    .print-bank-box, .print-totals-box {
      width: 100% !important;
      max-width: none !important;
      box-sizing: border-box;
    }
    .print-footer-grid { grid-template-columns: 1fr !important; gap: 18px !important; }
    .print-signature-col { text-align: left !important; align-items: flex-start !important; }
  }
  @media print {
    body {
      padding: 0 !important;
      background-color: #ffffff !important;
      color: #000000 !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .print-sheet {
      padding: 20px 24px !important;
      box-shadow: none !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .print-table-head-row, .print-table-head-row th {
      background-color: #0f172a !important;
      color: #ffffff !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .no-print { display: none !important; }
  }
`;

export function renderBosInvoiceHtml(
  invoice: any,
  settings: BosSystemSettings,
  sigConfig: BosSignatureConfig
): string {
  const totalTax = (invoice.cgstAmount || 0) + (invoice.sgstAmount || 0) + (invoice.igstAmount || 0);
  const isGst = Boolean(settings.gstEnabled) || totalTax > 0;
  const companyGstin = settings.gstin || "";
  const companyLabel = settings.legalName || settings.companyName || "Layers3D";
  const invoiceTitle = isGst
    ? settings.invoiceTypeWithGst || "TAX INVOICE"
    : settings.invoiceTypeWithoutGst || "BILL OF SUPPLY / COMMERCIAL INVOICE";

  const logoSrc = resolveLogoSrc(settings.logoUrl);

  const itemsRows = (invoice.items || [])
    .map(
      (item: any, idx: number) => `
      <tr style="border-bottom: 1px solid #e2e8f0;">
        <td style="padding: 12px; color: #64748b;">${idx + 1}</td>
        <td style="padding: 12px; font-weight: 600;">${escapeHtml(item.description)}</td>
        <td style="padding: 12px; text-align: center; font-family: monospace; color: #64748b;">${escapeHtml(item.hsnSacCode || "8477")}</td>
        <td style="padding: 12px; text-align: center; font-weight: 600;">${Number(item.quantity || 1)}</td>
        <td style="padding: 12px; text-align: right; font-family: monospace;">₹${Number(item.rate || 0)}</td>
        <td style="padding: 12px; text-align: right; font-weight: 700; font-family: monospace;">₹${Number(item.amount || 0)}</td>
      </tr>`
    )
    .join("");

  const taxRowsHtml =
    isGst && (invoice.cgstAmount > 0 || invoice.sgstAmount > 0 || invoice.igstAmount > 0)
      ? `
      ${
        invoice.cgstAmount > 0
          ? `<div style="display: flex; justify-content: space-between; border-top: 1px solid #e2e8f0; padding-top: 6px;">
              <span style="color: #64748b;">CGST (${((settings.defaultGstRate ?? 18) / 2).toFixed(1)}%):</span>
              <span style="font-family: monospace;">₹${invoice.cgstAmount}</span>
            </div>`
          : ""
      }
      ${
        invoice.sgstAmount > 0
          ? `<div style="display: flex; justify-content: space-between;">
              <span style="color: #64748b;">SGST (${((settings.defaultGstRate ?? 18) / 2).toFixed(1)}%):</span>
              <span style="font-family: monospace;">₹${invoice.sgstAmount}</span>
            </div>`
          : ""
      }
      ${
        invoice.igstAmount > 0
          ? `<div style="display: flex; justify-content: space-between; border-top: 1px solid #e2e8f0; padding-top: 6px;">
              <span style="color: #64748b;">IGST (${(settings.defaultGstRate ?? 18).toFixed(1)}%):</span>
              <span style="font-family: monospace;">₹${invoice.igstAmount}</span>
            </div>`
          : ""
      }`
      : "";

  const isPaid = invoice.status === "PAID";
  const invDateStr = new Date(invoice.invoiceDate).toLocaleDateString("en-IN");
  const dueDateStr = new Date(invoice.dueDate).toLocaleDateString("en-IN");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(invoiceTitle)} ${escapeHtml(invoice.invoiceNumber)} - ${escapeHtml(companyLabel)}</title>
  <style>${SHARED_PRINT_CSS}</style>
</head>
<body>
  <div class="no-print print-toolbar">
    <a href="/account" class="back-link">&larr; Back to My Account</a>
    <button onclick="window.print()" class="print-btn">Print / Save PDF</button>
  </div>

  <div class="print-sheet">
    <div class="print-doc-header" style="display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 28px;">
      <div class="print-company-col" style="min-width: 0;">
        <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 8px;">
          <div class="print-logo-box" style="width: 200px; height: 54px; display: flex; align-items: center; justify-content: flex-start; margin-bottom: 6px;">
            <img src="${escapeHtml(logoSrc)}" alt="${escapeHtml(companyLabel)}" onerror="this.onerror=null;this.src='/logo.png';" style="height: 54px; width: auto; max-width: 100%; object-fit: contain;" />
          </div>
        </div>
        <div style="font-size: 11.5px; color: #64748b; line-height: 1.45;">
          ${escapeHtml(settings.address)}, ${escapeHtml(settings.city)} - ${escapeHtml(settings.pincode)}
          <br />
          ${isGst && companyGstin ? `<span>GSTIN: <strong style="font-family: monospace; color: #0f172a;">${escapeHtml(companyGstin)}</strong> &bull; </span>` : ""}
          Email: ${escapeHtml(settings.email)}
        </div>
      </div>

      <div class="print-doc-meta" style="text-align: right; max-width: 340px;">
        <div class="print-doc-title" style="font-size: 20px; font-weight: 900; color: #090a0c; letter-spacing: 0.04em; overflow-wrap: break-word;">
          ${escapeHtml(invoiceTitle)}
        </div>
        <div style="font-size: 14px; font-weight: 800; color: #e11d48; font-family: monospace; margin-top: 2px;">
          ${escapeHtml(invoice.invoiceNumber)}
        </div>
        <div style="font-size: 11.5px; color: #64748b; margin-top: 4px;">
          Invoice Date: <strong>${escapeHtml(invDateStr)}</strong>
          <br />
          Due Date: <strong>${escapeHtml(dueDateStr)}</strong>
        </div>
        <div style="margin-top: 6px;">
          <span style="padding: 3px 8px; border-radius: 4px; font-size: 11px; font-weight: 700; background-color: ${isPaid ? "#dcfce7" : "#fef3c7"}; color: ${isPaid ? "#15803d" : "#b45309"}; border: 1px solid currentColor;">
            ${escapeHtml(invoice.status)}
          </span>
        </div>
      </div>
    </div>

    <div class="print-info-grid" style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; background-color: #f8fafc; padding: 16px 20px; border-radius: 6px; border: 1px solid #e2e8f0; margin-bottom: 28px; font-size: 12.5px;">
      <div>
        <div style="font-size: 10.5px; font-weight: 700; text-transform: uppercase; color: #94a3b8; margin-bottom: 4px;">BILLED TO:</div>
        <div style="font-size: 14px; font-weight: 800; color: #0f172a;">${escapeHtml(invoice.customer?.name || "Customer")}</div>
        ${invoice.customer?.company ? `<div style="font-weight: 600; color: #334155;">${escapeHtml(invoice.customer.company)}</div>` : ""}
        <div style="color: #64748b; margin-top: 2px;">${escapeHtml(invoice.billingAddress || invoice.shippingAddress || "Standard Address")}</div>
        ${invoice.gstin && isGst ? `<div style="margin-top: 4px;">Customer GSTIN: <strong style="font-family: monospace;">${escapeHtml(invoice.gstin)}</strong></div>` : ""}
      </div>

      <div>
        <div style="font-size: 10.5px; font-weight: 700; text-transform: uppercase; color: #94a3b8; margin-bottom: 4px;">SHIPPED TO:</div>
        <div style="color: #334155;">${escapeHtml(invoice.shippingAddress || invoice.billingAddress || "Same as billing")}</div>
        <div style="margin-top: 8px; font-size: 12px;">
          <span style="color: #64748b;">Terms of Payment:</span>
          <strong>${escapeHtml(invoice.paymentTerms || "Due on Receipt")}</strong>
        </div>
      </div>
    </div>

    <div class="print-table-wrap">
      <table class="print-items-table" style="width: 100%; border-collapse: collapse; font-size: 12.5px; margin-bottom: 24px;">
        <thead>
          <tr class="print-table-head-row" style="background-color: #0f172a; color: #ffffff;">
            <th style="padding: 10px 12px; text-align: left;">#</th>
            <th style="padding: 10px 12px; text-align: left;">Description of Goods / Services</th>
            <th style="padding: 10px 12px; text-align: center;">HSN/SAC</th>
            <th style="padding: 10px 12px; text-align: center;">Qty</th>
            <th style="padding: 10px 12px; text-align: right;">Rate</th>
            <th style="padding: 10px 12px; text-align: right;">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${itemsRows}
        </tbody>
      </table>
    </div>

    <div class="print-totals-row" style="display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 32px;">
      <div class="print-bank-box" style="max-width: 340px; padding: 12px 16px; background-color: #f8fafc; border-radius: 6px; border: 1px solid #e2e8f0; font-size: 11.5px; line-height: 1.6;">
        <div style="font-weight: 800; color: #0f172a; margin-bottom: 4px;">Payment &amp; Billing Contact:</div>
        <div>Account Name: <strong>${escapeHtml(companyLabel)}</strong></div>
        <div>Email: <strong>${escapeHtml(settings.email || "—")}</strong></div>
        <div>Phone: <strong>${escapeHtml(settings.phone || "—")}</strong></div>
        <div style="color: #64748b; margin-top: 4px; font-size: 10.5px;">
          Please reference invoice number <strong>${escapeHtml(invoice.invoiceNumber)}</strong> with your transfer.
        </div>
      </div>

      <div class="print-totals-box" style="width: 320px; font-size: 12.5px; display: flex; flex-direction: column; gap: 6px;">
        <div style="display: flex; justify-content: space-between;">
          <span style="color: #64748b;">Subtotal:</span>
          <span style="font-family: monospace; font-weight: 600;">₹${Number(invoice.subtotal || 0)}</span>
        </div>
        ${
          Number(invoice.shippingAmount || 0) > 0
            ? `<div style="display: flex; justify-content: space-between;">
                <span style="color: #64748b;">Shipping / Freight:</span>
                <span style="font-family: monospace;">₹${Number(invoice.shippingAmount || 0)}</span>
              </div>`
            : ""
        }
        ${taxRowsHtml}
        <div style="display: flex; justify-content: space-between; border-top: 2px solid #0f172a; padding-top: 8px; font-size: 16px; font-weight: 900; color: #0f172a;">
          <span>Grand Total:</span>
          <span style="color: #e11d48;">₹${Number(invoice.grandTotal || 0)}</span>
        </div>
        <div style="display: flex; justify-content: space-between; color: #15803d; font-weight: 600;">
          <span>Amount Paid:</span>
          <span style="font-family: monospace;">₹${Number(invoice.amountPaid || 0)}</span>
        </div>
        <div style="display: flex; justify-content: space-between; border-top: 1px solid #e2e8f0; padding-top: 6px; font-weight: 800; color: ${Number(invoice.balanceDue || 0) > 0 ? "#b45309" : "#15803d"};">
          <span>Balance Due:</span>
          <span style="font-family: monospace;">₹${Number(invoice.balanceDue || 0)}</span>
        </div>
      </div>
    </div>

    <div class="print-footer-grid" style="border-top: 1px solid #e2e8f0; padding-top: 18px; font-size: 11px; color: #64748b; line-height: 1.6; display: grid; grid-template-columns: 1.4fr 1fr; gap: 24px;">
      <div>
        <div style="font-weight: 700; color: #334155; margin-bottom: 2px;">Terms &amp; Conditions:</div>
        <div>1. Goods once manufactured as per custom CAD specification cannot be returned or replaced.</div>
        <div>2. Order cancellation is permitted only before printing begins. Payment is due as per agreed terms from invoice date.</div>
        ${
          !isGst
            ? `<div style="color: #0f172a; font-weight: 600; margin-top: 4px;">* ${escapeHtml(settings.taxExemptionNote || "Declaration: Issued by unregistered supplier under GST Law. No tax is charged.")}</div>`
            : ""
        }
      </div>
      ${renderSignatureBlockHtml(sigConfig, companyLabel)}
    </div>
  </div>
</body>
</html>`;
}

export function renderBosQuoteHtml(
  quote: any,
  settings: BosSystemSettings,
  sigConfig: BosSignatureConfig
): string {
  const isGst = Boolean(settings.gstEnabled) && Number(quote.taxAmount || 0) > 0;
  const companyLabel = settings.companyName || settings.legalName || "LAYERS 3D";
  const cgst = isGst ? Math.round(Number(quote.taxAmount || 0) / 2) : 0;
  const sgst = isGst ? Number(quote.taxAmount || 0) - cgst : 0;
  const nonGstTotal = Math.max(
    0,
    Number(quote.subtotal || 0) -
      Number(quote.discountTotal || 0) +
      Number(quote.packagingCost || 0) +
      Number(quote.shippingCost || 0)
  );
  const grandTotal = isGst ? Number(quote.grandTotal || 0) : nonGstTotal;
  const logoSrc = resolveLogoSrc(settings.logoUrl);

  const itemsRows = (quote.items || [])
    .map(
      (item: any, idx: number) => `
      <tr style="border-bottom: 1px solid #e2e8f0;">
        <td style="padding: 12px; color: #64748b;">${idx + 1}</td>
        <td style="padding: 12px;">
          <div style="font-weight: 700; color: #0f172a;">${escapeHtml(item.name)}</div>
          ${item.description ? `<div style="font-size: 11px; color: #64748b; margin-top: 2px;">${escapeHtml(item.description)}</div>` : ""}
        </td>
        <td style="padding: 12px;">
          <span style="background-color: #e2e8f0; padding: 2px 6px; border-radius: 3px; font-size: 11px; font-weight: 600;">
            ${escapeHtml(item.material || "PLA")}
          </span>
          ${
            item.printTimeHours
              ? `<div style="font-size: 11px; color: #64748b; margin-top: 2px;">${Number(item.printTimeHours)}h print &bull; ${Number(item.filamentGrams || 0)}g</div>`
              : ""
          }
        </td>
        <td style="padding: 12px; text-align: center; font-weight: 600;">${Number(item.quantity || 1)}</td>
        <td style="padding: 12px; text-align: right; font-family: monospace;">₹${Number(item.unitPrice || 0)}</td>
        <td style="padding: 12px; text-align: right; font-weight: 700; font-family: monospace;">₹${Number(item.lineTotal || 0)}</td>
      </tr>`
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>QUOTATION ${escapeHtml(quote.quoteNumber)} - ${escapeHtml(companyLabel)}</title>
  <style>${SHARED_PRINT_CSS}</style>
</head>
<body>
  <div class="no-print print-toolbar">
    <a href="/account?tab=quotes" class="back-link">&larr; Back to My Quotes</a>
    <button onclick="window.print()" class="print-btn">Print / Save PDF</button>
  </div>

  <div class="print-sheet">
    <div class="print-doc-header" style="display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 32px;">
      <div class="print-company-col" style="min-width: 0;">
        <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 8px;">
          <div class="print-logo-box" style="width: 200px; height: 52px; display: flex; align-items: center; justify-content: flex-start; margin-bottom: 8px;">
            <img src="${escapeHtml(logoSrc)}" alt="${escapeHtml(companyLabel)}" onerror="this.onerror=null;this.src='/logo.png';" style="height: 52px; width: auto; max-width: 100%; object-fit: contain;" />
          </div>
        </div>
        <div style="font-size: 11.5px; color: #64748b; line-height: 1.45;">
          ${escapeHtml(settings.address)}, ${escapeHtml(settings.city)} - ${escapeHtml(settings.pincode)}
          <br />
          ${isGst && settings.gstin ? `<span>GSTIN: <strong style="font-family: monospace; color: #0f172a;">${escapeHtml(settings.gstin)}</strong> &bull; </span>` : ""}
          Email: ${escapeHtml(settings.email)}
        </div>
      </div>

      <div class="print-doc-meta" style="text-align: right; flex-shrink: 0;">
        <div class="print-doc-title" style="font-size: 24px; font-weight: 900; color: #e11d48; letter-spacing: 0.05em;">QUOTATION</div>
        <div style="font-size: 14px; font-weight: 800; color: #0f172a; font-family: monospace;">${escapeHtml(quote.quoteNumber)}</div>
        <div style="font-size: 11.5px; color: #64748b; margin-top: 4px;">
          Date: <strong>${escapeHtml(new Date(quote.date).toLocaleDateString("en-IN"))}</strong>
          <br />
          Valid Until: <strong>${escapeHtml(new Date(quote.validUntil).toLocaleDateString("en-IN"))}</strong>
        </div>
      </div>
    </div>

    <div class="print-info-grid" style="display: grid; grid-template-columns: 1.2fr 1fr; gap: 20px; background-color: #f8fafc; padding: 16px 20px; border-radius: 6px; border: 1px solid #e2e8f0; margin-bottom: 28px; font-size: 12.5px;">
      <div>
        <div style="font-size: 10.5px; font-weight: 700; text-transform: uppercase; color: #94a3b8; margin-bottom: 4px;">Quotation Prepared For:</div>
        <div style="font-size: 14px; font-weight: 800; color: #0f172a;">${escapeHtml(quote.customer?.name || "Customer")}</div>
        ${quote.customer?.company ? `<div style="font-weight: 600; color: #334155;">${escapeHtml(quote.customer.company)}</div>` : ""}
        <div style="color: #64748b; margin-top: 2px;">${escapeHtml(quote.customer?.address || "Bangalore, Karnataka")}</div>
        ${isGst && quote.customer?.gstin ? `<div style="margin-top: 4px;">GSTIN: <strong style="font-family: monospace;">${escapeHtml(quote.customer.gstin)}</strong></div>` : ""}
      </div>

      <div style="font-size: 12px; line-height: 1.6;">
        <div><span style="color: #64748b;">Delivery Estimate:</span> <strong>${escapeHtml(quote.deliveryEstimate || "3-5 Working Days")}</strong></div>
        <div><span style="color: #64748b;">Payment Terms:</span> <strong>${escapeHtml(quote.paymentTerms || "50% Advance")}</strong></div>
        <div><span style="color: #64748b;">Prepared By:</span> <strong>${escapeHtml(quote.preparedBy || companyLabel)}</strong></div>
      </div>
    </div>

    <div class="print-table-wrap">
      <table class="print-items-table" style="width: 100%; border-collapse: collapse; font-size: 12.5px; margin-bottom: 24px;">
        <thead>
          <tr class="print-table-head-row" style="background-color: #0f172a; color: #ffffff;">
            <th style="padding: 10px 12px; text-align: left;">#</th>
            <th style="padding: 10px 12px; text-align: left;">Description</th>
            <th style="padding: 10px 12px; text-align: left;">Material &amp; Specs</th>
            <th style="padding: 10px 12px; text-align: center;">Qty</th>
            <th style="padding: 10px 12px; text-align: right;">Unit Price</th>
            <th style="padding: 10px 12px; text-align: right;">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${itemsRows}
        </tbody>
      </table>
    </div>

    <div class="print-totals-row" style="display: flex; justify-content: flex-end; margin-bottom: 32px;">
      <div class="print-totals-box" style="width: 320px; font-size: 12.5px; display: flex; flex-direction: column; gap: 6px;">
        <div style="display: flex; justify-content: space-between;">
          <span style="color: #64748b;">Subtotal:</span>
          <span style="font-family: monospace; font-weight: 600;">₹${Number(quote.subtotal || 0)}</span>
        </div>
        ${
          Number(quote.packagingCost || 0) > 0
            ? `<div style="display: flex; justify-content: space-between;">
                <span style="color: #64748b;">Packaging:</span>
                <span style="font-family: monospace;">₹${Number(quote.packagingCost || 0)}</span>
              </div>`
            : ""
        }
        ${
          Number(quote.shippingCost || 0) > 0
            ? `<div style="display: flex; justify-content: space-between;">
                <span style="color: #64748b;">Shipping / Logistics:</span>
                <span style="font-family: monospace;">₹${Number(quote.shippingCost || 0)}</span>
              </div>`
            : ""
        }
        ${
          isGst && Number(quote.taxAmount || 0) > 0
            ? `<div style="display: flex; justify-content: space-between; border-top: 1px solid #e2e8f0; padding-top: 6px;">
                <span style="color: #64748b;">CGST (9.0%):</span>
                <span style="font-family: monospace;">₹${cgst}</span>
              </div>
              <div style="display: flex; justify-content: space-between;">
                <span style="color: #64748b;">SGST (9.0%):</span>
                <span style="font-family: monospace;">₹${sgst}</span>
              </div>`
            : ""
        }
        <div style="display: flex; justify-content: space-between; border-top: 2px solid #0f172a; padding-top: 8px; font-size: 16px; font-weight: 900; color: #0f172a;">
          <span>Grand Total:</span>
          <span style="color: #e11d48;">₹${grandTotal}</span>
        </div>
      </div>
    </div>

    <div class="print-footer-grid" style="border-top: 1px solid #e2e8f0; padding-top: 18px; font-size: 11px; color: #64748b; line-height: 1.6; display: grid; grid-template-columns: 1.4fr 1fr; gap: 24px;">
      <div>
        <div style="font-weight: 700; color: #334155; margin-bottom: 4px;">Standard Additive Terms:</div>
        <div>1. 50% advance required prior to production scheduling. No returns / replacements once printed.</div>
        <div>2. Slicer dimensional tolerance standard: ISO/ASTM 52920 (&plusmn;0.15mm typical FDM/FFF).</div>
        <div>3. Final parts undergo 100% first-pass QC inspection prior to dispatch.</div>
      </div>
      ${renderSignatureBlockHtml(sigConfig, companyLabel)}
    </div>
  </div>
</body>
</html>`;
}
