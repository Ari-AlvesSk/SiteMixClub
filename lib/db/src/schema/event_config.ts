import { pgTable, text, serial } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const eventConfigTable = pgTable("event_config", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  eventName: text("event_name").notNull(),
  eventDate: text("event_date"),
  eventLocation: text("event_location").notNull(),
});

export const insertEventConfigSchema = createInsertSchema(eventConfigTable).omit({ id: true });
export type InsertEventConfig = z.infer<typeof insertEventConfigSchema>;
export type EventConfig = typeof eventConfigTable.$inferSelect;
