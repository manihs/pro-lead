import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { updateLeadScore } from "@/lib/scoring";
import { z } from "zod";

const schema = z.object({
  type: z.enum(["NOTE", "CALL", "EMAIL", "MEETING", "FORM_SUBMISSION", "STATUS_CHANGE"]),
  note: z.string().optional(),
});

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const orgId = session.user.organizationId;
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 });

  const { id } = await params;

  // Verify lead belongs to this org
  const lead = await prisma.lead.findUnique({ where: { id, organizationId: orgId } });
  if (!lead) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });

  const interaction = await prisma.interaction.create({
    data: { leadId: id, ...parsed.data },
  });

  await prisma.leadHistory.create({
    data: {
      leadId: id,
      userId: session.user.id,
      action: "INTERACTION",
      field: "type",
      newValue: parsed.data.type,
      note: parsed.data.note,
    },
  });

  await updateLeadScore(id, parsed.data.type);

  return NextResponse.json(interaction, { status: 201 });
}
