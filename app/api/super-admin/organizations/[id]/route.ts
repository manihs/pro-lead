import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";
import { z } from "zod";

const patchSchema = z.object({
  name: z.string().min(1).optional(),
  isActive: z.boolean().optional(),
  subscriptionStatus: z.enum(["TRIAL", "ACTIVE", "INACTIVE", "EXPIRED"]).optional(),
  planId: z.string().optional(),
  notes: z.string().optional().nullable(),
  trialEndsAt: z.string().datetime().optional().nullable(),
});

async function getOrg(id: string) {
  return prisma.organization.findUnique({
    where: { id },
    include: {
      subscription: { include: { plan: true } },
      users: {
        where: { isSuperAdmin: false },
        select: {
          id: true, name: true, email: true, role: true,
          isActive: true, mustResetPassword: true, createdAt: true,
        },
        orderBy: { createdAt: "asc" },
      },
      _count: { select: { users: true, leads: true, leadGroups: true, leadSources: true } },
    },
  });
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user.isSuperAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { id } = await params;
    const org = await getOrg(id);
    if (!org) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(org);
  } catch (err) {
    console.error("Org GET error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user.isSuperAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { id } = await params;
    const body = await req.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }

    const { name, isActive, subscriptionStatus, planId, notes, trialEndsAt } = parsed.data;

    await prisma.$transaction(async (tx) => {
      if (name !== undefined || isActive !== undefined) {
        await tx.organization.update({
          where: { id },
          data: {
            ...(name !== undefined && { name }),
            ...(isActive !== undefined && { isActive }),
          },
        });
      }

      const hasSubUpdate =
        subscriptionStatus !== undefined ||
        planId !== undefined ||
        notes !== undefined ||
        trialEndsAt !== undefined;

      if (hasSubUpdate) {
        const fallbackPlan = await tx.plan.findFirst({ orderBy: { price: "asc" } });
        await tx.subscription.upsert({
          where: { organizationId: id },
          update: {
            ...(subscriptionStatus && { status: subscriptionStatus }),
            ...(planId && { planId }),
            ...(notes !== undefined && { notes }),
            ...(trialEndsAt !== undefined && {
              trialEndsAt: trialEndsAt ? new Date(trialEndsAt) : null,
            }),
          },
          create: {
            organizationId: id,
            planId: planId ?? fallbackPlan!.id,
            status: subscriptionStatus ?? "TRIAL",
            notes: notes ?? null,
            trialEndsAt: trialEndsAt ? new Date(trialEndsAt) : null,
          },
        });
      }
    });

    const org = await getOrg(id);
    return NextResponse.json(org);
  } catch (err) {
    console.error("Org PATCH error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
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
    await prisma.organization.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Org DELETE error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
