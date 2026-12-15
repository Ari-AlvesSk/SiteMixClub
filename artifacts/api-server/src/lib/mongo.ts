import mongoose from "mongoose";
import { logger } from "./logger";

const MONGODB_URL = process.env.MONGODB_URL;

if (!MONGODB_URL) {
  throw new Error("MONGODB_URL must be set. Please configure your MongoDB connection string.");
}

let connected = false;

export async function connectMongo() {
  if (connected) return;
  let url = MONGODB_URL!;
  if (!url.includes("?") && !url.endsWith("/")) {
    if (!url.match(/\/[^/]+$/)) {
      url = url + "/mixclub";
    }
  } else if (url.includes("?") && !url.split("?")[0].match(/\/[^/]+$/)) {
    url = url.replace("?", "/mixclub?");
  }
  await mongoose.connect(url, { dbName: "mixclub" });
  connected = true;
  logger.info("Connected to MongoDB");
}

const postSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String, required: true },
    imageUrl: { type: String, default: null },
    eventDate: { type: String, default: null },
  },
  { timestamps: true }
);

const adminSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true },
    // admin = painel completo | portaria = só valida ingressos
    role: { type: String, enum: ["admin", "portaria"], default: "admin" },
    displayName: { type: String, default: null },
    active: { type: Boolean, default: true },
    mustChangePassword: { type: Boolean, default: false },
    // ─ proteção dos admins (a portaria não usa) ─
    tokenVersion: { type: Number, default: 0 }, // aumenta para derrubar todas as sessões
    mfaEnabled: { type: Boolean, default: false },
    mfaSecret: { type: String, default: null }, // criptografado
    mfaPendingSecret: { type: String, default: null },
    mfaLastStep: { type: Number, default: 0 }, // impede reuso do mesmo código
    mfaRecovery: { type: [String], default: [] }, // só os hashes
    mfaFailCount: { type: Number, default: 0 },
    mfaLockedUntil: { type: Date, default: null },
    lastLoginAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const ticketSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    price: { type: Number, required: true },
    description: { type: String, required: true },
    // vendas online
    onlineSale: { type: Boolean, default: true },
    capacity: { type: Number, default: null }, // null = sem limite
  },
  { timestamps: true }
);

const eventConfigSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    eventName: { type: String, required: true },
    eventDate: { type: String, default: null },
    eventLocation: { type: String, required: true },
  },
  { timestamps: true }
);

const galleryImageSchema = new mongoose.Schema(
  {
    imageUrl: { type: String, required: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// ─── Configurações (Mercado Pago, e-mail, URLs) ─────────────────────────────
const settingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    value: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);

// ─── Pedidos / ingressos vendidos ───────────────────────────────────────────
const scanLogSchema = new mongoose.Schema(
  {
    at: { type: Date, default: () => new Date() },
    by: { type: String, default: null },
    result: { type: String, required: true },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true }, // MIX-XXXXXX
    accessKey: { type: String, required: true }, // permite ao comprador ver o pedido
    ticketToken: { type: String, required: true, unique: true }, // conteúdo secreto do QR

    ticketTypeId: { type: String, default: null },
    ticketName: { type: String, required: true },
    unitPrice: { type: Number, required: true },
    quantity: { type: Number, default: 1 },
    amount: { type: Number, required: true },

    eventName: { type: String, default: null },
    eventDate: { type: String, default: null },
    eventLocation: { type: String, default: null },

    buyer: {
      name: { type: String, required: true },
      cpf: { type: String, required: true },
      birthDate: { type: String, required: true }, // AAAA-MM-DD
      email: { type: String, required: true },
      phone: { type: String, default: null },
    },

    status: {
      type: String,
      enum: ["pending", "paid", "cancelled", "refunded"],
      default: "pending",
      index: true,
    },

    payment: {
      provider: { type: String, default: "mercadopago" },
      preferenceId: { type: String, default: null },
      initPoint: { type: String, default: null },
      paymentId: { type: String, default: null },
      status: { type: String, default: null },
      statusDetail: { type: String, default: null },
      method: { type: String, default: null },
      type: { type: String, default: null },
      installments: { type: Number, default: null },
      grossAmount: { type: Number, default: null },
      netAmount: { type: Number, default: null },
      feeAmount: { type: Number, default: null },
      paidAt: { type: Date, default: null },
      lastSyncAt: { type: Date, default: null },
      sandbox: { type: Boolean, default: false },
    },

    emailSentAt: { type: Date, default: null },
    emailCount: { type: Number, default: 0 },
    emailError: { type: String, default: null },

    usedAt: { type: Date, default: null },
    usedBy: { type: String, default: null },
    scanLog: { type: [scanLogSchema], default: [] },

    cancelledAt: { type: Date, default: null },
    cancelledBy: { type: String, default: null },
    ip: { type: String, default: null },
    siteUrl: { type: String, default: null }, // endereço do site no momento da compra (QR e links)
    apiUrl: { type: String, default: null }, // endereço desta API no momento da compra (imagem do QR no e-mail)
  },
  { timestamps: true }
);
orderSchema.index({ createdAt: -1 });
orderSchema.index({ "buyer.cpf": 1 });

export const Post = mongoose.models.Post || mongoose.model("Post", postSchema);
export const Admin = mongoose.models.Admin || mongoose.model("Admin", adminSchema);
export const Ticket = mongoose.models.Ticket || mongoose.model("Ticket", ticketSchema);
export const EventConfig = mongoose.models.EventConfig || mongoose.model("EventConfig", eventConfigSchema);
export const GalleryImage = mongoose.models.GalleryImage || mongoose.model("GalleryImage", galleryImageSchema);
// ─── Imagens enviadas pelo painel (no banco: o disco do Render é apagado a cada reinício) ──
const uploadSchema = new mongoose.Schema(
  {
    data: { type: Buffer, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
  },
  { timestamps: true }
);

// ─── Registro de segurança do painel (apagado sozinho após 180 dias) ────────
const auditSchema = new mongoose.Schema({
  at: { type: Date, default: () => new Date(), expires: 180 * 24 * 60 * 60 },
  action: { type: String, required: true },
  detail: { type: String, default: null },
  user: { type: String, default: null },
  ip: { type: String, default: null },
  userAgent: { type: String, default: null },
});

export const AuditLog = mongoose.models.AuditLog || mongoose.model("AuditLog", auditSchema);
export const Upload = mongoose.models.Upload || mongoose.model("Upload", uploadSchema);
export const Setting = mongoose.models.Setting || mongoose.model("Setting", settingSchema);
export const Order = mongoose.models.Order || mongoose.model("Order", orderSchema);
