import { Router, type IRouter } from "express";
import { getSettings } from "../lib/settings";
import { getMerchantOrder, verifyWebhookSignature } from "../lib/mercadopago";
import { applyPaymentById } from "../lib/orders";

const router: IRouter = Router();

/**
 * Notificações do Mercado Pago (Webhooks e IPN).
 * O conteúdo recebido nunca é confiado: o pagamento é sempre reconsultado na API do MP.
 */
router.post("/webhooks/mercadopago", async (req, res): Promise<void> => {
  const q = req.query as Record<string, string | undefined>;
  const body = req.body ?? {};
  const type = String(body.type ?? q.type ?? q.topic ?? "");
  const dataId = String(body?.data?.id ?? q["data.id"] ?? q.id ?? "");

  const s = await getSettings();
  if (!s.mpAccessToken) {
    res.sendStatus(200);
    return;
  }

  if (s.mpWebhookSecret && req.headers["x-signature"]) {
    const valid = verifyWebhookSignature({
      secret: s.mpWebhookSecret,
      signatureHeader: String(req.headers["x-signature"]),
      requestId: req.headers["x-request-id"] ? String(req.headers["x-request-id"]) : undefined,
      dataId: q["data.id"] ?? dataId,
    });
    if (!valid) {
      req.log.warn({ type, dataId }, "Webhook MP com assinatura inválida");
      res.sendStatus(401);
      return;
    }
  }

  try {
    if (type === "payment" && /^\d+$/.test(dataId)) {
      await applyPaymentById(dataId);
    } else if (type === "merchant_order" && /^\d+$/.test(dataId)) {
      const mo = await getMerchantOrder(s.mpAccessToken, dataId);
      for (const p of mo.payments ?? []) await applyPaymentById(String(p.id));
    }
    res.sendStatus(200);
  } catch (err: any) {
    req.log.error({ err: err?.message, type, dataId }, "Erro ao processar webhook MP");
    // 500 faz o Mercado Pago tentar de novo mais tarde
    res.sendStatus(500);
  }
});

// Alguns painéis testam a URL com GET
router.get("/webhooks/mercadopago", (_req, res) => {
  res.json({ ok: true });
});

export default router;
