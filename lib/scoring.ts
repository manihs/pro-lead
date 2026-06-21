import { prisma } from "@/lib/db";

type InteractionType = "NOTE" | "CALL" | "EMAIL" | "MEETING" | "FORM_SUBMISSION" | "STATUS_CHANGE";

export async function updateLeadScore(leadId: string, interactionType: InteractionType) {
  const rule = await prisma.scoringRule.findFirst({
    where: { interactionType, isActive: true },
  });

  if (!rule) return;

  await prisma.lead.update({
    where: { id: leadId },
    data: { score: { increment: rule.points } },
  });
}
