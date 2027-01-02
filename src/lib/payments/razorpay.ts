import crypto from "node:crypto";
import type {
  GatewayOrderCreateInput,
  GatewayOrderCreateResult,
  GatewayPaymentEntity,
  GatewayRefundResult,
  PaymentGatewayProvider,
} from "./types";

const RAZORPAY_API_BASE = "https://api.razorpay.com/v1";

function getGatewayEnvConfig() {
  const keyId = (
    process.env.PAYMENT_KEY_ID ||
    process.env.RAZORPAY_KEY_ID ||
    process.env.NEXT_PUBLIC_PAYMENT_KEY_ID ||
    ""
  ).trim();
  const keySecret = (
    process.env.PAYMENT_KEY_SECRET ||
    process.env.RAZORPAY_KEY_SECRET ||
    ""
  ).trim();
  const webhookSecret = (
    process.env.PAYMENT_WEBHOOK_SECRET ||
    process.env.RAZORPAY_WEBHOOK_SECRET ||
    ""
  ).trim();
  const envMode: "test" | "live" =
    (process.env.PAYMENT_ENVIRONMENT || "").toLowerCase() === "live" ||
    keyId.startsWith("rzp_live_")
      ? "live"
      : "test";

  return { keyId, keySecret, webhookSecret, envMode };
}

function isPlaceholder(val: string): boolean {
  if (!val) return true;
  const lower = val.toLowerCase();
  return (
    lower.includes("placeholder") ||
    lower.includes("your_") ||
    lower.includes("changeme") ||
    lower === "test"
  );
}

function buildAuthHeader(keyId: string, keySecret: string): string {
  const encoded = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
  return `Basic ${encoded}`;
}

export function formatNormalizedPaymentMethod(rawMethod?: string): string {
  const m = (rawMethod || "").toLowerCase();
  if (m === "upi") return "UPI";
  if (m === "card") return "CARD";
  if (m === "netbanking") return "NETBANKING";
  if (m === "wallet") return "WALLET";
  if (m === "emi") return "EMI";
  return m ? m.toUpperCase() : "RAZORPAY";
}

export function formatRazorpayMethodDetail(raw: any): string {
  const method = (raw?.method || "").toLowerCase();
  if (method === "upi") {
    const vpa = raw?.vpa ? String(raw.vpa) : "";
    const handle = vpa.includes("@") ? `@${vpa.split("@")[1]}` : "UPI";
    return raw?.upi?.flow ? `UPI (${String(raw.upi.flow).toUpperCase()}) • ${handle}` : `UPI • ${handle}`;
  }
  if (method === "card" && raw?.card) {
    const net = raw.card.network ? String(raw.card.network).toUpperCase() : "CARD";
    const cardType = raw.card.type ? String(raw.card.type).toUpperCase() : "";
    const last4 = raw.card.last4 ? `•••• ${raw.card.last4}` : "";
    return [cardType || "CARD", net, last4].filter(Boolean).join(" • ");
  }
  if (method === "netbanking" && raw?.bank) {
    return `NetBanking • ${String(raw.bank)}`;
  }
  if (method === "wallet" && raw?.wallet) {
    return `Wallet • ${String(raw.wallet).toUpperCase()}`;
  }
  return method ? method.toUpperCase() : "Online Payment";
}

export function extractRazorpayReference(raw: any): string | null {
  const acq = raw?.acquirer_data || {};
  return (
    acq.rrn ||
    acq.upi_transaction_id ||
    acq.bank_transaction_id ||
    acq.auth_code ||
    raw?.id ||
    null
  );
}

export function mapRazorpayEntity(raw: any): GatewayPaymentEntity {
  return {
    gatewayPaymentId: String(raw.id),
    gatewayOrderId: String(raw.order_id || ""),
    amountPaise: Number(raw.amount || 0),
    currency: String(raw.currency || "INR").toUpperCase(),
    status: String(raw.status || "created").toLowerCase(),
    method: formatNormalizedPaymentMethod(raw.method),
    methodDetail: formatRazorpayMethodDetail(raw),
    referenceNumber: extractRazorpayReference(raw),
    feeInr: Number(raw.fee || 0) / 100,
    taxInr: Number(raw.tax || 0) / 100,
    email: raw.email ? String(raw.email) : null,
    contact: raw.contact ? String(raw.contact) : null,
    errorCode: raw.error_code ? String(raw.error_code) : null,
    errorDescription: raw.error_description ? String(raw.error_description) : null,
    captured: Boolean(raw.captured) || String(raw.status || "").toLowerCase() === "captured",
    refundStatus: raw.refund_status ? String(raw.refund_status) : null,
    amountRefundedPaise: Number(raw.amount_refunded || 0),
    createdAtUnix: Number(raw.created_at || Math.floor(Date.now() / 1000)),
  };
}

async function razorpayFetch<T = any>(path: string, init: RequestInit = {}): Promise<T> {
  const { keyId, keySecret } = getGatewayEnvConfig();
  if (isPlaceholder(keyId) || isPlaceholder(keySecret)) {
    throw new Error("Razorpay API credentials (PAYMENT_KEY_ID / PAYMENT_KEY_SECRET) are not configured.");
  }

  const res = await fetch(`${RAZORPAY_API_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: buildAuthHeader(keyId, keySecret),
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
    signal: AbortSignal.timeout(12_000),
    cache: "no-store",
  });

  const json = await res.json().catch(() => null);
  if (!res.ok) {
    const desc =
      json?.error?.description ||
      json?.error?.reason ||
      json?.message ||
      `Razorpay API HTTP ${res.status}`;
    throw new Error(desc);
  }
  return json as T;
}

export class RazorpayProvider implements PaymentGatewayProvider {
  readonly name = "RAZORPAY" as const;

  isConfigured(): boolean {
    const { keyId, keySecret } = getGatewayEnvConfig();
    return !isPlaceholder(keyId) && !isPlaceholder(keySecret);
  }

  getPublicKeyId(): string | null {
    const { keyId } = getGatewayEnvConfig();
    return isPlaceholder(keyId) ? null : keyId;
  }

  getEnvironment(): "test" | "live" {
    return getGatewayEnvConfig().envMode;
  }

  async createOrder(input: GatewayOrderCreateInput): Promise<GatewayOrderCreateResult> {
    const data = await razorpayFetch<any>("/orders", {
      method: "POST",
      body: JSON.stringify({
        amount: Math.round(input.amountPaise),
        currency: input.currency,
        receipt: input.receipt.slice(0, 40),
        payment_capture: 1,
        notes: input.notes || {},
      }),
    });

    return {
      gateway: "RAZORPAY",
      gatewayOrderId: String(data.id),
      amountPaise: Number(data.amount),
      currency: String(data.currency || "INR").toUpperCase(),
      status: String(data.status || "created"),
      receipt: String(data.receipt || input.receipt),
    };
  }

  async fetchPayment(gatewayPaymentId: string): Promise<GatewayPaymentEntity> {
    const raw = await razorpayFetch<any>(`/payments/${encodeURIComponent(gatewayPaymentId)}`);
    return mapRazorpayEntity(raw);
  }

  async fetchOrderPayments(gatewayOrderId: string): Promise<GatewayPaymentEntity[]> {
    const data = await razorpayFetch<any>(`/orders/${encodeURIComponent(gatewayOrderId)}/payments`);
    const items = Array.isArray(data?.items) ? data.items : [];
    return items.map(mapRazorpayEntity);
  }

  async captureAuthorizedPayment(
    gatewayPaymentId: string,
    amountPaise: number,
    currency = "INR"
  ): Promise<GatewayPaymentEntity> {
    const raw = await razorpayFetch<any>(
      `/payments/${encodeURIComponent(gatewayPaymentId)}/capture`,
      {
        method: "POST",
        body: JSON.stringify({ amount: Math.round(amountPaise), currency }),
      }
    );
    return mapRazorpayEntity(raw);
  }

  verifyCheckoutSignature({
    gatewayOrderId,
    gatewayPaymentId,
    signature,
  }: {
    gatewayOrderId: string;
    gatewayPaymentId: string;
    signature: string;
  }): boolean {
    const { keySecret } = getGatewayEnvConfig();
    if (isPlaceholder(keySecret) || !gatewayOrderId || !gatewayPaymentId || !signature) {
      return false;
    }
    const expected = crypto
      .createHmac("sha256", keySecret)
      .update(`${gatewayOrderId}|${gatewayPaymentId}`)
      .digest("hex");

    const sigBuf = Buffer.from(signature.trim(), "utf8");
    const expBuf = Buffer.from(expected, "utf8");
    if (sigBuf.length !== expBuf.length) return false;
    return crypto.timingSafeEqual(sigBuf, expBuf);
  }

  verifyWebhookSignature(rawBody: string, signatureHeader: string): boolean {
    const { webhookSecret } = getGatewayEnvConfig();
    if (isPlaceholder(webhookSecret) || !rawBody || !signatureHeader) {
      return false;
    }
    const expected = crypto
      .createHmac("sha256", webhookSecret)
      .update(rawBody)
      .digest("hex");

    const sigBuf = Buffer.from(signatureHeader.trim(), "utf8");
    const expBuf = Buffer.from(expected, "utf8");
    if (sigBuf.length !== expBuf.length) return false;
    return crypto.timingSafeEqual(sigBuf, expBuf);
  }

  async createRefund({
    gatewayPaymentId,
    amountPaise,
    receipt,
    notes,
  }: {
    gatewayPaymentId: string;
    amountPaise: number;
    receipt?: string;
    notes?: Record<string, string>;
  }): Promise<GatewayRefundResult> {
    const data = await razorpayFetch<any>(
      `/payments/${encodeURIComponent(gatewayPaymentId)}/refund`,
      {
        method: "POST",
        body: JSON.stringify({
          amount: Math.round(amountPaise),
          speed: "normal",
          receipt: receipt?.slice(0, 40),
          notes: notes || {},
        }),
      }
    );

    const statusNorm =
      data.status === "processed" ? "processed" : data.status === "failed" ? "failed" : "pending";
    return {
      gatewayRefundId: String(data.id),
      gatewayPaymentId: String(data.payment_id || gatewayPaymentId),
      amountPaise: Number(data.amount || amountPaise),
      currency: String(data.currency || "INR").toUpperCase(),
      status: statusNorm,
    };
  }
}

export const razorpayProvider = new RazorpayProvider();

export function getPaymentGateway(): RazorpayProvider {
  return razorpayProvider;
}
