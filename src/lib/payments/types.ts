export type PaymentGatewayName = "RAZORPAY" | "COD" | "MANUAL";

export type PaymentLifecycleStatus =
  | "CREATED"
  | "INITIATED"
  | "PENDING"
  | "AUTHORIZED"
  | "CAPTURED"
  | "SUCCESSFUL"
  | "FAILED"
  | "CANCELLED"
  | "EXPIRED"
  | "PARTIALLY_REFUNDED"
  | "REFUNDED";

export interface GatewayOrderCreateInput {
  amountPaise: number;
  currency: "INR";
  receipt: string;
  notes?: Record<string, string>;
}

export interface GatewayOrderCreateResult {
  gateway: PaymentGatewayName;
  gatewayOrderId: string;
  amountPaise: number;
  currency: string;
  status: string;
  receipt: string;
}

export interface GatewayPaymentEntity {
  gatewayPaymentId: string;
  gatewayOrderId: string;
  amountPaise: number;
  currency: string;
  status: string; // e.g. created | authorized | captured | refunded | failed
  method: string; // e.g. card | upi | netbanking | wallet | emi
  methodDetail: string; // Masked method description only (never CVV / raw PAN / UPI PIN)
  referenceNumber: string | null; // Bank RRN / UPI UTR / Acquirer ref
  feeInr: number;
  taxInr: number;
  email: string | null;
  contact: string | null;
  errorCode: string | null;
  errorDescription: string | null;
  captured: boolean;
  refundStatus: string | null;
  amountRefundedPaise: number;
  createdAtUnix: number;
}

export interface GatewayRefundResult {
  gatewayRefundId: string;
  gatewayPaymentId: string;
  amountPaise: number;
  currency: string;
  status: "pending" | "processed" | "failed";
}

export interface PaymentGatewayProvider {
  readonly name: PaymentGatewayName;
  isConfigured(): boolean;
  getPublicKeyId(): string | null;
  getEnvironment(): "test" | "live";
  createOrder(input: GatewayOrderCreateInput): Promise<GatewayOrderCreateResult>;
  fetchPayment(gatewayPaymentId: string): Promise<GatewayPaymentEntity>;
  fetchOrderPayments(gatewayOrderId: string): Promise<GatewayPaymentEntity[]>;
  verifyCheckoutSignature(params: {
    gatewayOrderId: string;
    gatewayPaymentId: string;
    signature: string;
  }): boolean;
  verifyWebhookSignature(rawBody: string, signatureHeader: string): boolean;
  createRefund(params: {
    gatewayPaymentId: string;
    amountPaise: number;
    receipt?: string;
    notes?: Record<string, string>;
  }): Promise<GatewayRefundResult>;
}
