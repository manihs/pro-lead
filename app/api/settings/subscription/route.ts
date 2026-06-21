import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const orgId = session.user.organizationId;
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 });

  try {
    const [org, userCount, leadCount] = await Promise.all([
      prisma.organization.findUnique({
        where: { id: orgId },
        include: { subscription: { include: { plan: true } } },
      }),
      prisma.user.count({ where: { organizationId: orgId, isSuperAdmin: false } }),
      prisma.lead.count({ where: { organizationId: orgId } }),
    ]);

    if (!org) return NextResponse.json({ error: "Not found" }, { status: 404 });

    return NextResponse.json({
      name: org.name,
      isActive: org.isActive,
      subscription: org.subscription,
      _count: { users: userCount, leads: leadCount },
    });
  } catch (err) {
    console.error("Subscription GET error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
