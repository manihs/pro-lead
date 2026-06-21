import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user.isSuperAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const [totalOrgs, activeOrgs, totalUsers, subStats, activeSubs, recentOrgs, planBreakdown, plans] = await Promise.all([
      prisma.organization.count(),
      prisma.organization.count({ where: { isActive: true } }),
      prisma.user.count({ where: { isSuperAdmin: false } }),
      prisma.subscription.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.subscription.findMany({
        where: { status: "ACTIVE" },
        include: { plan: { select: { price: true } } },
      }),
      prisma.organization.findMany({
        orderBy: { createdAt: "desc" },
        take: 5,
        include: {
          subscription: { include: { plan: { select: { name: true } } } },
        },
        // only pick the fields we need via post-select in the response
      }),
      prisma.subscription.groupBy({ by: ["planId"], _count: { _all: true } }),
      prisma.plan.findMany({ select: { id: true, name: true, price: true } }),
    ]);

    const mrr = activeSubs.reduce((sum, s) => sum + s.plan.price, 0);

    const statsByStatus = Object.fromEntries(subStats.map((s) => [s.status, s._count._all]));

    const planMap = new Map(plans.map((p) => [p.id, p.name]));
    const planBreakdownWithNames = planBreakdown.map((p) => ({
      plan: planMap.get(p.planId) ?? "Unknown",
      count: p._count._all,
    }));

    const recentOrgsSafe = recentOrgs.map((o) => ({
      id: o.id,
      name: o.name,
      createdAt: o.createdAt,
      isActive: o.isActive,
      subscription: o.subscription
        ? { status: o.subscription.status, plan: o.subscription.plan ? { name: o.subscription.plan.name } : null }
        : null,
    }));

    return NextResponse.json({
      totalOrgs,
      activeOrgs,
      inactiveOrgs: totalOrgs - activeOrgs,
      totalUsers,
      mrr,
      subscriptions: {
        trial: statsByStatus.TRIAL ?? 0,
        active: statsByStatus.ACTIVE ?? 0,
        inactive: statsByStatus.INACTIVE ?? 0,
        expired: statsByStatus.EXPIRED ?? 0,
      },
      recentOrgs: recentOrgsSafe,
      planBreakdown: planBreakdownWithNames,
    });
  } catch (err) {
    console.error("Super admin stats error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
