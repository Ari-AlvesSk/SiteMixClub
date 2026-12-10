import crypto from "node:crypto";

/**
 * Cliente mínimo da API REST do Mercado Pago (Checkout Pro).
 * Docs: https://www.mercadopago.com.br/developers/pt/reference
 */
// MP_API_BASE só serve para testes locais com um servidor simulado
const MP_API = process.env.MP_API_BASE || "https://api.mercadopago.com";

export class MercadoPagoError extends Error {
  constructor(message: string, public status: number, public body?: unknown) {
    super(message);
  }
}

async function mpFetch<T>(token: string, path: string, init: RequestInit = {}): Promise<T> {
  if (!token) throw new MercadoPagoError("Token do Mercado Pago não configurado", 0);
  const res = await fetch(`${MP_API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
    signal: AbortSignal.timeout(20_000),
  });
  const text = await res.text();
  let body: any = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  if (!res.ok) {
    const msg = body?.message || body?.error || `Erro ${res.status} no Mercado Pago`;
    throw new MercadoPagoError(String(msg), res.status, body);
  }
  return body as T;
}

export interface MpPreference {
  id: string;
  init_point: string;
  sandbox_init_point: string;
}

export interface MpPayment {
  id: number;
  status: string; // approved | pending | in_process | rejected | cancelled | refunded | charged_back
  status_detail: string;
  external_reference: string | null;
  transaction_amount: number;
  currency_id: string;
  payment_method_id: string;
  payment_type_id: string;
  installments: number;
  date_approved: string | null;
  date_created: string;
  live_mode: boolean;
  transaction_details?: { net_received_amount?: number; total_paid_amount?: number };
  fee_details?: { amount: number; type: string }[];
}

export function isSandboxToken(token: string) {
  return token.startsWith("TEST-");
}

export function createPreference(token: string, body: Record<string, unknown>, idempotencyKey: string) {
  return mpFetch<MpPreference>(token, "/checkout/preferences", {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "X-Idempotency-Key": idempotencyKey },
  });
}

export function getPayment(token: string, id: string | number) {
  return mpFetch<MpPayment>(token, `/v1/payments/${encodeURIComponent(String(id))}`);
}

export async function searchPaymentsByReference(token: string, ref: string) {
  const data = await mpFetch<{ results: MpPayment[] }>(
    token,
    `/v1/payments/search?external_reference=${encodeURIComponent(ref)}&sort=date_created&criteria=desc&limit=20`
  );
  return data.results ?? [];
}

export function getMerchantOrder(token: string, id: string | number) {
  return mpFetch<{ id: number; external_reference: string; payments: { id: number; status: string }[] }>(
    token,
    `/merchant_orders/${encodeURIComponent(String(id))}`
  );
}

export function getAccount(token: string) {
  return mpFetch<{ id: number; nickname: string; email?: string; site_id: string; first_name?: string; last_name?: string }>(
    token,
    "/users/me"
  );
}

/**
 * Confere a assinatura x-signature dos webhooks (só quando a “Assinatura secreta”
 * estiver configurada no painel). Mesmo sem ela, o pagamento é sempre reconsultado
 * na API do Mercado Pago antes de liberar o ingresso.
 */
export function verifyWebhookSignature(opts: {
  secret: string;
  signatureHeader: string | undefined;
  requestId: string | undefined;
  dataId: string | undefined;
}): boolean {
  const { secret, signatureHeader, requestId, dataId } = opts;
  if (!signatureHeader) return false;
  const parts = Object.fromEntries(
    signatureHeader.split(",").map((p) => {
      const [k, ...v] = p.trim().split("=");
      return [k, v.join("=")];
    })
  );
  const ts = parts["ts"];
  const v1 = parts["v1"];
  if (!ts || !v1) return false;
  let manifest = "";
  if (dataId) manifest += `id:${/^[a-z0-9]+$/i.test(dataId) ? dataId.toLowerCase() : dataId};`;
  if (requestId) manifest += `request-id:${requestId};`;
  manifest += `ts:${ts};`;
  const expected = crypto.createHmac("sha256", secret).update(manifest).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(v1);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export const PAYMENT_METHOD_LABEL: Record<string, string> = {
  pix: "Pix",
  credit_card: "Cartão de crédito",
  debit_card: "Cartão de débito",
  account_money: "Saldo Mercado Pago",
  bank_transfer: "Pix / transferência",
  ticket: "Boleto",
  prepaid_card: "Cartão pré-pago",
};
