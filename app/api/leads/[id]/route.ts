import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { updateLeadSchema } from "@/lib/validations/lead";
import { updateLeadScore } from "@/lib/scoring";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const orgId = session.user.organizationId;
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 });

  const { id } = await params;

  const lead = await prisma.lead.findUnique({
    where: { id, organizationId: orgId },
    include: {
      source: true,
      status: true,
      label: true,
      assignedTo: { select: { id: true, name: true, email: true } },
      createdBy: { select: { id: true, name: true, email: true } },
      products: { include: { product: true } },
      groups: { include: { group: true } },
      history: {
        include: { user: { select: { name: true, email: true } } },
        orderBy: { createdAt: "desc" },
      },
      interactions: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!lead) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // SALES can only view their assigned leads
  if (session.user.role === "SALES" && lead.assignedToId !== session.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  return NextResponse.json(lead);
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const orgId = session.user.organizationId;
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 });

  const { id } = await params;
  const body = await req.json();
  const parsed = updateLeadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });
  }

  const { productIds, ...data } = parsed.data;

  const existing = await prisma.lead.findUnique({ where: { id, organizationId: orgId } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const historyEntries: Array<{ field: string; oldValue: string; newValue: string }> = [];
  for (const [key, value] of Object.entries(data)) {
    const oldVal = String((existing as Record<string, unknown>)[key] ?? "");
    const newVal = String(value ?? "");
    if (oldVal !== newVal) {
      historyEntries.push({ field: key, oldValue: oldVal, newValue: newVal });
    }
  }

  const lead = await prisma.lead.update({
    where: { id },
    data: {
      ...data,
      ...(productIds !== undefined && {
        products: {
          deleteMany: {},
          create: productIds.map((productId) => ({ productId })),
        },
      }),
    },
  });

  if (historyEntries.length > 0) {
    await prisma.leadHistory.createMany({
      data: historyEntries.map((h) => ({
        leadId: id,
        userId: session.user.id,
        action: "UPDATED",
        ...h,
      })),
    });
  }

  if (data.statusId && data.statusId !== existing.statusId) {
    await updateLeadScore(id, "STATUS_CHANGE");
  }

  return NextResponse.json(lead);
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const orgId = session.user.organizationId;
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 });

  if (session.user.role === "SALES") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const existing = await prisma.lead.findUnique({ where: { id, organizationId: orgId } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.lead.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
