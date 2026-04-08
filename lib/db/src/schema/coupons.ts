import { pgTable, serial, text, integer, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const couponsTable = pgTable("coupons", {
  id: serial("id").primaryKey(),
  brand: text("brand").notNull(),
  code: text("code").notNull(),
  description: text("description").notNull().default(""),
  expiryDate: timestamp("expiry_date"),
  noExpiry: boolean("no_expiry").notNull().default(false),
  isExpired: boolean("is_expired").notNull().default(false),
  source: text("source").notNull(),
  usageCount: integer("usage_count").notNull().default(0),
  uploadedBy: integer("uploaded_by").notNull().references(() => usersTable.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const savedCouponsTable = pgTable("saved_coupons", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  couponId: integer("coupon_id").notNull().references(() => couponsTable.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const couponUsageTable = pgTable("coupon_usage", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  couponId: integer("coupon_id").notNull().references(() => couponsTable.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertCouponSchema = createInsertSchema(couponsTable).omit({ id: true, usageCount: true, isExpired: true, createdAt: true });
export type InsertCoupon = z.infer<typeof insertCouponSchema>;
export type Coupon = typeof couponsTable.$inferSelect;
export type SavedCoupon = typeof savedCouponsTable.$inferSelect;
