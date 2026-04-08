import { Router } from "express";
import { db } from "@workspace/db";
import { couponsTable, usersTable, savedCouponsTable, couponUsageTable } from "@workspace/db";
import { eq, desc, asc, and, ilike, sql, lt, gte } from "drizzle-orm";
import { requireAuth, optionalAuth } from "../middlewares/requireAuth.js";
import type { AuthenticatedRequest } from "../middlewares/requireAuth.js";
import { CreateCouponBody, UpdateCouponBody } from "@workspace/api-zod";

const router = Router();

function isExpiredNow(expiryDate: Date | null, noExpiry: boolean): boolean {
  if (noExpiry) return false;
  if (!expiryDate) return false;
  return expiryDate < new Date();
}

async function formatCoupon(coupon: typeof couponsTable.$inferSelect, userId?: number) {
  const [uploader] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, coupon.uploadedBy)).limit(1);

  let isSaved = false;
  if (userId) {
    const saved = await db.select().from(savedCouponsTable)
      .where(and(eq(savedCouponsTable.userId, userId), eq(savedCouponsTable.couponId, coupon.id)))
      .limit(1);
    isSaved = saved.length > 0;
  }

  const expired = isExpiredNow(coupon.expiryDate, coupon.noExpiry);

  return {
    id: coupon.id,
    brand: coupon.brand,
    code: coupon.code,
    description: coupon.description,
    expiryDate: coupon.expiryDate?.toISOString() ?? null,
    noExpiry: coupon.noExpiry,
    isExpired: coupon.isExpired || expired,
    source: coupon.source,
    usageCount: coupon.usageCount,
    uploadedBy: coupon.uploadedBy,
    uploaderName: uploader?.name ?? "Unknown",
    isSaved,
    createdAt: coupon.createdAt.toISOString(),
  };
}

router.get("/", optionalAuth, async (req: AuthenticatedRequest, res) => {
  const { search, filter, source, page = "1", limit = "20" } = req.query as Record<string, string>;
  const pageNum = Math.max(1, parseInt(page) || 1);
  const limitNum = Math.min(100, parseInt(limit) || 20);
  const offset = (pageNum - 1) * limitNum;

  // Auto-expire coupons
  await db.update(couponsTable)
    .set({ isExpired: true })
    .where(and(eq(couponsTable.noExpiry, false), lt(couponsTable.expiryDate, new Date())));

  let query = db.select().from(couponsTable);
  const conditions = [];

  if (search) {
    conditions.push(ilike(couponsTable.brand, `%${search}%`));
  }
  if (source && source !== "all") {
    conditions.push(eq(couponsTable.source, source));
  }
  if (filter === "expiring_soon") {
    const threeDaysFromNow = new Date();
    threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);
    conditions.push(eq(couponsTable.noExpiry, false));
    conditions.push(eq(couponsTable.isExpired, false));
    conditions.push(lt(couponsTable.expiryDate, threeDaysFromNow));
    conditions.push(gte(couponsTable.expiryDate, new Date()));
  } else if (filter !== "all" || !filter) {
    // no additional filter by default
  }

  const allCoupons = conditions.length > 0
    ? await db.select().from(couponsTable).where(and(...conditions)).orderBy(
        filter === "popular" ? desc(couponsTable.usageCount) :
        filter === "new" ? desc(couponsTable.createdAt) :
        desc(couponsTable.createdAt)
      ).limit(limitNum).offset(offset)
    : await db.select().from(couponsTable).orderBy(
        filter === "popular" ? desc(couponsTable.usageCount) :
        desc(couponsTable.createdAt)
      ).limit(limitNum).offset(offset);

  const [{ count }] = await db.select({ count: sql<number>`count(*)` }).from(couponsTable);

  const formatted = await Promise.all(allCoupons.map(c => formatCoupon(c, req.userId)));

  res.json({
    coupons: formatted,
    total: Number(count),
    page: pageNum,
    limit: limitNum,
  });
});

router.post("/", requireAuth, async (req: AuthenticatedRequest, res) => {
  const parsed = CreateCouponBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error", message: parsed.error.message });
    return;
  }
  const data = parsed.data;

  const [coupon] = await db.insert(couponsTable).values({
    brand: data.brand,
    code: data.code,
    description: data.description,
    expiryDate: data.expiryDate ? new Date(data.expiryDate) : null,
    noExpiry: data.noExpiry,
    source: data.source,
    uploadedBy: req.userId!,
  }).returning();

  // Award points for uploading
  await db.update(usersTable)
    .set({ points: sql`${usersTable.points} + 10` })
    .where(eq(usersTable.id, req.userId!));

  // Check and award badges
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!)).limit(1);
  const uploadCount = await db.select({ count: sql<number>`count(*)` }).from(couponsTable).where(eq(couponsTable.uploadedBy, req.userId!));
  const count = Number(uploadCount[0]?.count ?? 0);

  const newBadges = [...(user?.badges ?? [])];
  if (count >= 1 && !newBadges.includes("First Share")) newBadges.push("First Share");
  if (count >= 5 && !newBadges.includes("Deal Hunter")) newBadges.push("Deal Hunter");
  if (count >= 10 && !newBadges.includes("Coupon King")) newBadges.push("Coupon King");
  if (count >= 25 && !newBadges.includes("Master Saver")) newBadges.push("Master Saver");

  if (newBadges.length !== (user?.badges ?? []).length) {
    await db.update(usersTable).set({ badges: newBadges }).where(eq(usersTable.id, req.userId!));
  }

  res.status(201).json(await formatCoupon(coupon, req.userId));
});

router.get("/my/uploaded", requireAuth, async (req: AuthenticatedRequest, res) => {
  const coupons = await db.select().from(couponsTable)
    .where(eq(couponsTable.uploadedBy, req.userId!))
    .orderBy(desc(couponsTable.createdAt));

  const formatted = await Promise.all(coupons.map(c => formatCoupon(c, req.userId)));
  res.json({ coupons: formatted, total: formatted.length, page: 1, limit: formatted.length });
});

router.get("/my/saved", requireAuth, async (req: AuthenticatedRequest, res) => {
  const saved = await db.select({ couponId: savedCouponsTable.couponId })
    .from(savedCouponsTable)
    .where(eq(savedCouponsTable.userId, req.userId!));

  if (saved.length === 0) {
    res.json({ coupons: [], total: 0, page: 1, limit: 0 });
    return;
  }

  const couponIds = saved.map(s => s.couponId);
  const coupons = await db.select().from(couponsTable)
    .where(sql`${couponsTable.id} = ANY(${couponIds})`);

  const formatted = await Promise.all(coupons.map(c => formatCoupon(c, req.userId)));
  res.json({ coupons: formatted, total: formatted.length, page: 1, limit: formatted.length });
});

router.get("/:id", optionalAuth, async (req: AuthenticatedRequest, res) => {
  const id = parseInt(req.params.id!);
  if (isNaN(id)) {
    res.status(400).json({ error: "Bad Request", message: "Invalid coupon ID" });
    return;
  }

  const [coupon] = await db.select().from(couponsTable).where(eq(couponsTable.id, id)).limit(1);
  if (!coupon) {
    res.status(404).json({ error: "Not Found", message: "Coupon not found" });
    return;
  }

  res.json(await formatCoupon(coupon, req.userId));
});

router.put("/:id", requireAuth, async (req: AuthenticatedRequest, res) => {
  const id = parseInt(req.params.id!);
  if (isNaN(id)) {
    res.status(400).json({ error: "Bad Request", message: "Invalid coupon ID" });
    return;
  }

  const [coupon] = await db.select().from(couponsTable).where(eq(couponsTable.id, id)).limit(1);
  if (!coupon) {
    res.status(404).json({ error: "Not Found", message: "Coupon not found" });
    return;
  }
  if (coupon.uploadedBy !== req.userId) {
    res.status(403).json({ error: "Forbidden", message: "You can only edit your own coupons" });
    return;
  }

  const parsed = UpdateCouponBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error", message: parsed.error.message });
    return;
  }

  const updates: Partial<typeof couponsTable.$inferInsert> = {};
  const data = parsed.data;
  if (data.brand !== undefined) updates.brand = data.brand;
  if (data.code !== undefined) updates.code = data.code;
  if (data.description !== undefined) updates.description = data.description;
  if (data.expiryDate !== undefined) updates.expiryDate = data.expiryDate ? new Date(data.expiryDate) : null;
  if (data.noExpiry !== undefined) updates.noExpiry = data.noExpiry;
  if (data.source !== undefined) updates.source = data.source;

  const [updated] = await db.update(couponsTable).set(updates).where(eq(couponsTable.id, id)).returning();
  res.json(await formatCoupon(updated, req.userId));
});

router.delete("/:id", requireAuth, async (req: AuthenticatedRequest, res) => {
  const id = parseInt(req.params.id!);
  if (isNaN(id)) {
    res.status(400).json({ error: "Bad Request", message: "Invalid coupon ID" });
    return;
  }

  const [coupon] = await db.select().from(couponsTable).where(eq(couponsTable.id, id)).limit(1);
  if (!coupon) {
    res.status(404).json({ error: "Not Found", message: "Coupon not found" });
    return;
  }
  if (coupon.uploadedBy !== req.userId) {
    res.status(403).json({ error: "Forbidden", message: "You can only delete your own coupons" });
    return;
  }

  await db.delete(savedCouponsTable).where(eq(savedCouponsTable.couponId, id));
  await db.delete(couponUsageTable).where(eq(couponUsageTable.couponId, id));
  await db.delete(couponsTable).where(eq(couponsTable.id, id));

  res.json({ message: "Coupon deleted" });
});

router.post("/:id/save", requireAuth, async (req: AuthenticatedRequest, res) => {
  const id = parseInt(req.params.id!);
  if (isNaN(id)) {
    res.status(400).json({ error: "Bad Request", message: "Invalid coupon ID" });
    return;
  }

  const existing = await db.select().from(savedCouponsTable)
    .where(and(eq(savedCouponsTable.userId, req.userId!), eq(savedCouponsTable.couponId, id)))
    .limit(1);

  if (existing.length > 0) {
    await db.delete(savedCouponsTable)
      .where(and(eq(savedCouponsTable.userId, req.userId!), eq(savedCouponsTable.couponId, id)));
    res.json({ saved: false, message: "Coupon removed from saved" });
  } else {
    await db.insert(savedCouponsTable).values({ userId: req.userId!, couponId: id });
    res.json({ saved: true, message: "Coupon saved" });
  }
});

router.post("/:id/use", requireAuth, async (req: AuthenticatedRequest, res) => {
  const id = parseInt(req.params.id!);
  if (isNaN(id)) {
    res.status(400).json({ error: "Bad Request", message: "Invalid coupon ID" });
    return;
  }

  await db.insert(couponUsageTable).values({ userId: req.userId!, couponId: id });
  await db.update(couponsTable)
    .set({ usageCount: sql`${couponsTable.usageCount} + 1` })
    .where(eq(couponsTable.id, id));

  res.json({ message: "Coupon marked as used" });
});

export default router;
