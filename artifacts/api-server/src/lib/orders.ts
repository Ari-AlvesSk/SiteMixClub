import crypto from "node:crypto";
import { Order, connectMongo } from "./mongo";
import { getSettings } from "./settings";
import {
  getPayment,
  searchPaymentsByReference,
  PAYMENT_METHOD_LABEL,
  type MpPayment,
} from "./mercadopago";
import { sendTicketEmail } from "./mailer";
import { logger } from "./logger";
import { ageOn, formatCpf } from "./validation";

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sem 0/O/1/I

export function newOrderCode() {
  const bytes = crypto.randomBytes(6);
  let out = "";
  for (const b of bytes) out += CODE_ALPHABET[b % CODE_ALPHABET.length];
  return `MIX-${out}`;
}

export function newSecret(bytes = 24) {
  return crypto.randomBytes(bytes).toString("base64url");
}

/** Extrai o token do QR (aceita a URL completa, “?t=...” ou só o token). */
export function extractTicketToken(raw: string): string {
  const v = String(raw ?? "").trim();
  const m = v.match(/[?&]t=([^&#\s]+)/);
  if (m) return decodeURIComponent(m[1]);
  return v.replace(/^MIX:/i, "");
}

// ─── Atualização a partir de um pagamento do Mercado Pago ───────────────────
export async function applyPayment(payment: MpPayment, siteUrlHint?: string) {
  await connectMongo();
  const ref = payment.external_reference;
  if (!ref || !/^[a-f0-9]{24}$/i.test(ref)) return null;
  const order: any = await Order.findById(ref);
  if (!order) return null;

  const fees = (payment.fee_details ?? []).reduce((acc, f) => acc + (f.amount || 0), 0);
  const paymentFields = {
    "payment.paymentId": String(payment.id),
    "payment.status": payment.status,
    "payment.statusDetail": payment.status_detail,
    "payment.method": PAYMENT_METHOD_LABEL[payment.payment_type_id] ?? payment.payment_method_id,
    "payment.type": payment.payment_type_id,
    "payment.installments": payment.installments ?? null,
    "payment.grossAmount": payment.transaction_amount,
    "payment.netAmount": payment.transaction_details?.net_received_amount ?? null,
    "payment.feeAmount": Math.round(fees * 100) / 100,
    "payment.lastSyncAt": new Date(),
  };

  if (payment.status === "approved") {
    // Confere valor e moeda antes de liberar
    if (payment.currency_id !== "BRL" || payment.transaction_amount + 0.009 < order.amount) {
      logger.warn({ orderId: ref, paymentId: payment.id }, "Pagamento aprovado com valor divergente");
      await Order.updateOne({ _id: order._id }, { $set: { ...paymentFields, "payment.statusDetail": "valor_divergente" } });
      return Order.findById(ref);
    }
    // Transição atômica pending → paid (só uma requisição “ganha” e envia o e-mail)
    const updated: any = await Order.findOneAndUpdate(
      { _id: order._id, status: "pending" },
      {
        $set: {
          ...paymentFields,
          status: "paid",
          "payment.paidAt": payment.date_approved ? new Date(payment.date_approved) : new Date(),
        },
      },
      { returnDocument: "after" }
    );
    if (updated) {
      logger.info({ orderId: ref, code: updated.code }, "Pedido pago");
      await deliverTicket(updated, siteUrlHint);
      return Order.findById(ref);
    }
    await Order.updateOne({ _id: order._id }, { $set: paymentFields });
    return Order.findById(ref);
  }

  if (payment.status === "refunded" || payment.status === "charged_back") {
    // Só invalida se este for o pagamento que liberou o ingresso
    if (!order.payment?.paymentId || order.payment.paymentId === String(payment.id)) {
      await Order.updateOne(
        { _id: order._id },
        { $set: { ...paymentFields, status: "refunded", cancelledAt: new Date(), cancelledBy: "mercadopago" } }
      );
    }
    return Order.findById(ref);
  }

  // pending / in_process / rejected / cancelled: só registra se o pedido ainda não foi pago
  if (order.status === "pending") {
    await Order.updateOne({ _id: order._id }, { $set: paymentFields });
  }
  return Order.findById(ref);
}

/** Envia o e-mail e registra o resultado (não lança erro). */
export async function deliverTicket(order: any, siteUrlHint?: string): Promise<boolean> {
  try {
    await sendTicketEmail(order, siteUrlHint);
    await Order.updateOne(
      { _id: order._id },
      { $set: { emailSentAt: new Date(), emailError: null }, $inc: { emailCount: 1 } }
    );
    return true;
  } catch (err: any) {
    logger.error({ orderId: String(order._id), err: err?.message }, "Falha ao enviar ingresso por e-mail");
    await Order.updateOne({ _id: order._id }, { $set: { emailError: String(err?.message ?? err).slice(0, 300) } });
    return false;
  }
}

/** Consulta o Mercado Pago pelos pagamentos deste pedido (caso o webhook atrase). */
export async function syncOrderWithMercadoPago(order: any, siteUrlHint?: string) {
  const s = await getSettings();
  if (!s.mpAccessToken) return order;
  const payments = await searchPaymentsByReference(s.mpAccessToken, String(order._id));
  if (!payments.length) {
    await Order.updateOne({ _id: order._id }, { $set: { "payment.lastSyncAt": new Date() } });
    return Order.findById(order._id);
  }
  // Prioriza um aprovado; senão o mais recente
  const chosen = payments.find((p) => p.status === "approved") ?? payments[0];
  return (await applyPayment(chosen, siteUrlHint)) ?? order;
}

export async function applyPaymentById(paymentId: string, siteUrlHint?: string) {
  const s = await getSettings();
  if (!s.mpAccessToken) return null;
  const payment = await getPayment(s.mpAccessToken, paymentId);
  return applyPayment(payment, siteUrlHint);
}

// ─── Formatação ─────────────────────────────────────────────────────────────
export function statusLabel(status: string) {
  return (
    { pending: "Aguardando pagamento", paid: "Pago", cancelled: "Cancelado", refunded: "Estornado" } as Record<
      string,
      string
    >
  )[status] ?? status;
}

/** Visão para o painel admin (dados completos). */
export function adminOrderView(o: any) {
  return {
    id: String(o._id),
    code: o.code,
    status: o.status,
    statusLabel: statusLabel(o.status),
    ticketName: o.ticketName,
    amount: o.amount,
    eventName: o.eventName,
    eventDate: o.eventDate,
    buyer: {
      name: o.buyer?.name,
      cpf: formatCpf(o.buyer?.cpf ?? ""),
      birthDate: o.buyer?.birthDate,
      email: o.buyer?.email,
      phone: o.buyer?.phone ?? null,
    },
    payment: {
      paymentId: o.payment?.paymentId ?? null,
      status: o.payment?.status ?? null,
      statusDetail: o.payment?.statusDetail ?? null,
      method: o.payment?.method ?? null,
      installments: o.payment?.installments ?? null,
      grossAmount: o.payment?.grossAmount ?? null,
      netAmount: o.payment?.netAmount ?? null,
      feeAmount: o.payment?.feeAmount ?? null,
      paidAt: o.payment?.paidAt ?? null,
      sandbox: !!o.payment?.sandbox,
    },
    emailSentAt: o.emailSentAt,
    emailCount: o.emailCount ?? 0,
    emailError: o.emailError,
    usedAt: o.usedAt,
    usedBy: o.usedBy,
    scanLog: (o.scanLog ?? []).slice(-10),
    cancelledAt: o.cancelledAt,
    createdAt: o.createdAt,
  };
}

/** Visão para a portaria: o necessário para conferir o documento. */
export function portariaOrderView(o: any) {
  const birth = o.buyer?.birthDate as string | undefined;
  return {
    id: String(o._id),
    code: o.code,
    status: o.status,
    ticketName: o.ticketName,
    eventName: o.eventName,
    eventDate: o.eventDate,
    name: o.buyer?.name,
    cpf: formatCpf(o.buyer?.cpf ?? ""),
    birthDate: birth,
    age: birth ? ageOn(birth) : null,
    usedAt: o.usedAt,
    usedBy: o.usedBy,
  };
}
