import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { z } from "zod";

const createSchema = z.object({
  leadId: z.string().min(1),
  scheduledAt: z.string().datetime(),
  note: z.string().optional(),
  reminderMinutesBefore: z.number().int().min(0).default(60),
});

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const orgId = session.user.organizationId;
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 });

  const { searchParams } = req.nextUrl;
  const leadId = searchParams.get("leadId");
  const range = searchParams.get("range") ?? "upcoming"; // upcoming | today | overdue | all

  const now = new Date();
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(now);
  todayEnd.setHours(23, 59, 59, 999);
  const sevenDaysLater = new Date(now);
  sevenDaysLater.setDate(now.getDate() + 7);

  const where: Record<string, unknown> = {
    isCompleted: false,
    lead: { organizationId: orgId },
    ...(leadId && { leadId }),
    // SALES only see their own follow-ups
    ...(session.user.role === "SALES" && { createdById: session.user.id }),
  };

  if (range === "today") {
    where.scheduledAt = { gte: todayStart, lte: todayEnd };
  } else if (range === "overdue") {
    where.scheduledAt = { lt: now };
  } else if (range === "upcoming") {
    where.scheduledAt = { gte: now, lte: sevenDaysLater };
  }

  const followUps = await prisma.followUp.findMany({
    where,
    include: {
      lead: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          company: true,
          phone: true,
          email: true,
          status: { select: { name: true, color: true } },
          label: { select: { name: true, color: true } },
        },
      },
      createdBy: { select: { name: true, email: true } },
    },
    orderBy: { scheduledAt: "asc" },
  });

  return NextResponse.json(followUps);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const orgId = session.user.organizationId;
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 });

  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });

  const { scheduledAt, ...rest } = parsed.data;

  const followUp = await prisma.followUp.create({
    data: {
      ...rest,
      scheduledAt: new Date(scheduledAt),
      createdById: session.user.id,
    },
    include: {
      lead: { select: { id: true, firstName: true, lastName: true } },
    },
  });

  // Log in lead history
  await prisma.leadHistory.create({
    data: {
      leadId: parsed.data.leadId,
      userId: session.user.id,
      action: "FOLLOW_UP_SCHEDULED",
      note: `Follow-up scheduled for ${new Date(scheduledAt).toLocaleString()}`,
    },
  });

  return NextResponse.json(followUp, { status: 201 });
}
