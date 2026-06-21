import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";
import { z } from "zod";

const planSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional(),
  price: z.number().min(0).optional(),
  currency: z.string().optional(),
  maxUsers: z.number().int().min(1).optional(),
  maxLeads: z.number().int().min(1).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user.isSuperAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json();
  const parsed = planSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const [plan, subCount] = await Promise.all([
    prisma.plan.update({ where: { id }, data: parsed.data }),
    prisma.subscription.count({ where: { planId: id } }),
  ]);
  return NextResponse.json({ ...plan, subscriptionCount: subCount });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user.isSuperAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { id } = await params;
    const inUse = await prisma.subscription.count({ where: { planId: id } });
    if (inUse > 0) {
      return NextResponse.json(
        { error: `Cannot delete: ${inUse} organization${inUse > 1 ? "s" : ""} ${inUse > 1 ? "are" : "is"} on this plan. Move them to another plan first.` },
        { status: 400 }
      );
    }
    await prisma.plan.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Plan DELETE error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
