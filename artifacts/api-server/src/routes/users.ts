import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable, couponsTable, savedCouponsTable, couponUsageTable } from "@workspace/db";
import { eq, desc, sql, and } from "drizzle-orm";
import { requireAuth } from "../middlewares/requireAuth.js";
import type { AuthenticatedRequest } from "../middlewares/requireAuth.js";
import { UpdateProfileBody } from "@workspace/api-zod";

const router = Router();

router.get("/dashboard", requireAuth, async (req: AuthenticatedRequest, res) => {
  const userId = req.userId!;

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
  if (!user) {
    res.status(401).json({ error: "Unauthorized", message: "User not found" });
    return;
  }

  const [uploadedCount] = await db.select({ count: sql<number>`count(*)` }).from(couponsTable).where(eq(couponsTable.uploadedBy, userId));
  const [savedCount] = await db.select({ count: sql<number>`count(*)` }).from(savedCouponsTable).where(eq(savedCouponsTable.userId, userId));
  const [activeCount] = await db.select({ count: sql<number>`count(*)` }).from(couponsTable)
    .where(and(eq(couponsTable.uploadedBy, userId), eq(couponsTable.isExpired, false)));
  const [expiredCount] = await db.select({ count: sql<number>`count(*)` }).from(couponsTable)
    .where(and(eq(couponsTable.uploadedBy, userId), eq(couponsTable.isExpired, true)));

  // Rank
  const allUsers = await db.select({ id: usersTable.id, points: usersTable.points }).from(usersTable).orderBy(desc(usersTable.points));
  const rank = allUsers.findIndex(u => u.id === userId) + 1;

  // Recent activity: last 5 uploads + saves + uses
  const recentUploads = await db.select({
    type: sql<string>`'uploaded'`,
    couponBrand: couponsTable.brand,
    createdAt: couponsTable.createdAt,
  }).from(couponsTable).where(eq(couponsTable.uploadedBy, userId)).orderBy(desc(couponsTable.createdAt)).limit(3);

  const recentSaves = await db.select({
    type: sql<string>`'saved'`,
    couponBrand: couponsTable.brand,
    createdAt: savedCouponsTable.createdAt,
  }).from(savedCouponsTable)
    .innerJoin(couponsTable, eq(savedCouponsTable.couponId, couponsTable.id))
    .where(eq(savedCouponsTable.userId, userId))
    .orderBy(desc(savedCouponsTable.createdAt)).limit(3);

  const recentUses = await db.select({
    type: sql<string>`'used'`,
    couponBrand: couponsTable.brand,
    createdAt: couponUsageTable.createdAt,
  }).from(couponUsageTable)
    .innerJoin(couponsTable, eq(couponUsageTable.couponId, couponsTable.id))
    .where(eq(couponUsageTable.userId, userId))
    .orderBy(desc(couponUsageTable.createdAt)).limit(3);

  const activity = [
    ...recentUploads.map(r => ({ type: r.type as "uploaded", couponBrand: r.couponBrand, createdAt: r.createdAt.toISOString() })),
    ...recentSaves.map(r => ({ type: r.type as "saved", couponBrand: r.couponBrand, createdAt: r.createdAt.toISOString() })),
    ...recentUses.map(r => ({ type: r.type as "used", couponBrand: r.couponBrand, createdAt: r.createdAt.toISOString() })),
  ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 5);

  res.json({
    totalUploaded: Number(uploadedCount?.count ?? 0),
    totalSaved: Number(savedCount?.count ?? 0),
    activeCoupons: Number(activeCount?.count ?? 0),
    expiredCoupons: Number(expiredCount?.count ?? 0),
    points: user.points,
    rank,
    badges: user.badges ?? [],
    recentActivity: activity,
  });
});

router.get("/leaderboard", async (req, res) => {
  const limit = Math.min(50, parseInt((req.query["limit"] as string) || "10") || 10);

  const topUsers = await db.select({
    id: usersTable.id,
    name: usersTable.name,
    points: usersTable.points,
    badges: usersTable.badges,
  }).from(usersTable).orderBy(desc(usersTable.points)).limit(limit);

  const leaderboard = topUsers.map((u, i) => ({
    id: u.id,
    name: u.name,
    points: u.points,
    badges: u.badges ?? [],
    rank: i + 1,
  }));

  res.json({ leaderboard, currentUserRank: null });
});

router.put("/profile", requireAuth, async (req: AuthenticatedRequest, res) => {
  const parsed = UpdateProfileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation error", message: parsed.error.message });
    return;
  }

  const updates: Partial<typeof usersTable.$inferInsert> = {};
  if (parsed.data.name !== undefined) updates.name = parsed.data.name;

  const [user] = await db.update(usersTable).set(updates).where(eq(usersTable.id, req.userId!)).returning();
  res.json({
    id: user.id,
    name: user.name,
    email: user.email,
    points: user.points,
    badges: user.badges ?? [],
    createdAt: user.createdAt.toISOString(),
  });
});

export default router;
