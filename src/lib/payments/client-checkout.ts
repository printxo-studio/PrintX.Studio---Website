"use client";

declare global {
  interface Window {
    Razorpay?: any;
  }
}

let scriptPromise: Promise<boolean> | null = null;

export function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => {
      scriptPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });

  return scriptPromise;
}

export interface RazorpayModalConfig {
  keyId: string;
  orderId: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  preferredMethod?: "card" | "upi";
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
}

export interface RazorpayCheckoutResult {
  verified: boolean;
  cancelled?: boolean;
  pending?: boolean;
  error?: string;
  orderNumber?: string;
}

/**
 * Launches Razorpay Standard Checkout (Cards with 3DS/OTP, UPI Intent, UPI Collect, Dynamic QR)
 * and only reports `verified: true` after backend cryptographic + gateway API confirmation.
 */
export async function launchRazorpayCheckout(
  dbOrderId: string,
  dbOrderNumber: string,
  rzp: RazorpayModalConfig
): Promise<RazorpayCheckoutResult> {
  const loaded = await loadRazorpayScript();
  if (!loaded || !window.Razorpay) {
    return {
      verified: false,
      error: "Could not load Razorpay Checkout SDK. Please check your internet connection and retry.",
    };
  }

  return new Promise<RazorpayCheckoutResult>((resolve) => {
    let settled = false;
    const finish = (res: RazorpayCheckoutResult) => {
      if (settled) return;
      settled = true;
      resolve(res);
    };

    const options: Record<string, any> = {
      key: rzp.keyId,
      amount: rzp.amount,
      currency: rzp.currency || "INR",
      name: rzp.name || "Layers 3D",
      description: rzp.description || `Order #${dbOrderNumber}`,
      image: `${window.location.origin}/logo-icon.png?v=4`,
      order_id: rzp.orderId,
      prefill: rzp.prefill || {},
      notes: {
        orderId: dbOrderId,
        orderNumber: dbOrderNumber,
      },
      theme: {
        color: "#DC143C",
      },
      config: {
        display: {
          sequence:
            rzp.preferredMethod === "upi"
              ? ["block.upi", "block.cards", "block.netbanking", "block.wallet"]
              : ["block.cards", "block.upi", "block.netbanking", "block.wallet"],
          blocks: {
            upi: { name: "UPI Apps & QR Code", instruments: [{ method: "upi" }] },
            cards: { name: "Debit & Credit Cards", instruments: [{ method: "card" }] },
            netbanking: { name: "NetBanking", instruments: [{ method: "netbanking" }] },
            wallet: { name: "Wallets", instruments: [{ method: "wallet" }] },
          },
          preferences: { show_default_blocks: true },
        },
      },
      modal: {
        confirm_close: true,
        ondismiss: async () => {
          try {
            const res = await fetch("/api/payments/cancel-attempt", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                orderId: dbOrderId,
                gatewayOrderId: rzp.orderId,
                kind: "CANCELLED",
                reason: "Customer closed payment modal",
              }),
            });
            const data = await res.json().catch(() => ({}));
            if (data?.actuallyPaid) {
              finish({ verified: true, orderNumber: dbOrderNumber });
              return;
            }
          } catch {}
          finish({
            verified: false,
            cancelled: true,
            orderNumber: dbOrderNumber,
            error: "Payment window closed before completion. You can retry payment anytime without losing your order.",
          });
        },
      },
      handler: async (response: {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
      }) => {
        try {
          const verifyRes = await fetch("/api/payments/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              orderId: dbOrderId,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            }),
          });
          const data = await verifyRes.json();
          if (verifyRes.ok && data.success && data.verified) {
            finish({ verified: true, orderNumber: dbOrderNumber });
            return;
          }
          if (verifyRes.status === 202 && data.pending) {
            finish({
              verified: false,
              pending: true,
              orderNumber: dbOrderNumber,
              error: data.message || "Payment authorized and awaiting confirmation.",
            });
            return;
          }
          finish({
            verified: false,
            orderNumber: dbOrderNumber,
            error: data.error || "Server payment verification failed.",
          });
        } catch (err: any) {
          finish({
            verified: false,
            pending: true,
            orderNumber: dbOrderNumber,
            error:
              err?.message ||
              "Network interruption during verification. Checking payment status automatically.",
          });
        }
      },
    };

    const instance = new window.Razorpay(options);
    instance.on("payment.failed", async (failResp: any) => {
      const reason =
        failResp?.error?.description ||
        failResp?.error?.reason ||
        "Payment was declined by bank or UPI app.";
      try {
        await fetch("/api/payments/cancel-attempt", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId: dbOrderId,
            gatewayOrderId: failResp?.error?.metadata?.order_id || rzp.orderId,
            gatewayPaymentId: failResp?.error?.metadata?.payment_id || null,
            kind: "FAILED",
            reason,
          }),
        });
      } catch {}
      finish({
        verified: false,
        orderNumber: dbOrderNumber,
        error: `${reason} Please try another Card or UPI app.`,
      });
    });

    instance.open();
  });
}
