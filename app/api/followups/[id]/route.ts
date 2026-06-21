import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { z } from "zod";

const updateSchema = z.object({
  scheduledAt: z.string().datetime().optional(),
  note: z.string().optional(),
  reminderMinutesBefore: z.number().int().min(0).optional(),
  isCompleted: z.boolean().optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const body = await req.json();
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });

  const { scheduledAt, isCompleted, ...rest } = parsed.data;

  const followUp = await prisma.followUp.update({
    where: { id },
    data: {
      ...rest,
      ...(scheduledAt && { scheduledAt: new Date(scheduledAt), reminderSentAt: null }),
      ...(isCompleted !== undefined && {
        isCompleted,
        completedAt: isCompleted ? new Date() : null,
      }),
    },
    include: {
      lead: { select: { id: true, firstName: true, lastName: true } },
    },
  });

  if (isCompleted) {
    await prisma.leadHistory.create({
      data: {
        leadId: followUp.leadId,
        userId: session.user.id,
        action: "FOLLOW_UP_COMPLETED",
        note: `Follow-up marked as completed`,
      },
    });
  }

  return NextResponse.json(followUp);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  await prisma.followUp.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
