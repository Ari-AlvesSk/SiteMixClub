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
  },
  { timestamps: true }
);

const ticketSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    price: { type: Number, required: true },
    description: { type: String, required: true },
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

export const Post = mongoose.models.Post || mongoose.model("Post", postSchema);
export const Admin = mongoose.models.Admin || mongoose.model("Admin", adminSchema);
export const Ticket = mongoose.models.Ticket || mongoose.model("Ticket", ticketSchema);
export const EventConfig = mongoose.models.EventConfig || mongoose.model("EventConfig", eventConfigSchema);
export const GalleryImage = mongoose.models.GalleryImage || mongoose.model("GalleryImage", galleryImageSchema);
