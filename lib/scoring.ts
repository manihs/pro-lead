import { prisma } from "@/lib/db";

type InteractionType = "NOTE" | "CALL" | "EMAIL" | "MEETING" | "FORM_SUBMISSION" | "STATUS_CHANGE";

export async function updateLeadScore(leadId: string, interactionType: InteractionType) {
  const lead = await prisma.lead.findUnique({ where: { id: leadId }, select: { organizationId: true } });
  if (!lead) return;

  const rule = await prisma.scoringRule.findFirst({
    where: { interactionType, isActive: true, organizationId: lead.organizationId },
  });

  if (!rule) return;

  await prisma.lead.update({
    where: { id: leadId },
    data: { score: { increment: rule.points } },
  });
}
