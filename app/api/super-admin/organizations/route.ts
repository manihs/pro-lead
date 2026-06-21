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
    const orgs = await prisma.organization.findMany({
      include: {
        subscription: { include: { plan: { select: { name: true } } } },
        _count: { select: { users: true, leads: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(orgs);
  } catch (err) {
    console.error("Super admin orgs error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
