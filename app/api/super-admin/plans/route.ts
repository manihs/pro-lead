import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";
import { z } from "zod";

const planSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  price: z.number().min(0).default(0),
  currency: z.string().default("USD"),
  maxUsers: z.number().int().min(1).default(5),
  maxLeads: z.number().int().min(1).default(1000),
  isActive: z.boolean().optional(),
});

function requireSuperAdmin(session: { user: { isSuperAdmin: boolean } } | null) {
  if (!session?.user.isSuperAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  return null;
}

export async function GET() {
  const session = await getServerSession(authOptions);
  const err = requireSuperAdmin(session);
  if (err) return err;

  try {
    const [plans, counts] = await Promise.all([
      prisma.plan.findMany({ orderBy: { price: "asc" } }),
      prisma.subscription.groupBy({ by: ["planId"], _count: { _all: true } }),
    ]);
    const countMap = new Map(counts.map((c) => [c.planId, c._count._all]));
    return NextResponse.json(
      plans.map((p) => ({ ...p, subscriptionCount: countMap.get(p.id) ?? 0 }))
    );
  } catch (err) {
    console.error("Plans GET error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const err = requireSuperAdmin(session);
  if (err) return err;

  try {
    const body = await req.json();
    const parsed = planSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }
    const plan = await prisma.plan.create({ data: parsed.data });
    return NextResponse.json({ ...plan, subscriptionCount: 0 }, { status: 201 });
  } catch (err) {
    console.error("Plans POST error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
