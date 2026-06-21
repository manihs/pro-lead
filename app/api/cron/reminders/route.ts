import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sendEmail } from "@/lib/email";

// Call this endpoint on a schedule (e.g., every 5 minutes via external cron or Vercel Cron)
// Secure with CRON_SECRET env var in production
export async function GET(req: NextRequest) {
  const secret = req.headers.get("x-cron-secret");
  if (process.env.CRON_SECRET && secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();

  // Find all pending follow-ups where reminder time has passed but email not yet sent
  const dueFollowUps = await prisma.followUp.findMany({
    where: {
      isCompleted: false,
      reminderSentAt: null,
      scheduledAt: { gt: now }, // follow-up hasn't happened yet
    },
    include: {
      lead: {
        select: {
          firstName: true,
          lastName: true,
          company: true,
          phone: true,
          assignedTo: { select: { name: true, email: true } },
        },
      },
      createdBy: { select: { name: true, email: true } },
    },
  });

  const toSend = dueFollowUps.filter((fu) => {
    const reminderAt = new Date(fu.scheduledAt.getTime() - fu.reminderMinutesBefore * 60 * 1000);
    return reminderAt <= now;
  });

  let sent = 0;

  for (const fu of toSend) {
    const recipientEmail = fu.lead.assignedTo?.email ?? fu.createdBy.email;
    const recipientName = fu.lead.assignedTo?.name ?? fu.createdBy.name ?? "Team";
    const leadName = `${fu.lead.firstName} ${fu.lead.lastName}`;
    const scheduledTime = fu.scheduledAt.toLocaleString("en-IN", {
      dateStyle: "full",
      timeStyle: "short",
    });

    const minutesUntil = Math.round(
      (fu.scheduledAt.getTime() - now.getTime()) / 60000
    );
    const timeLabel =
      minutesUntil <= 0
        ? "NOW"
        : minutesUntil < 60
        ? `in ${minutesUntil} minutes`
        : minutesUntil < 1440
        ? `in ${Math.round(minutesUntil / 60)} hours`
        : `in ${Math.round(minutesUntil / 1440)} day(s)`;

    try {
      await sendEmail({
        to: recipientEmail,
        subject: `⏰ Follow-up Reminder: ${leadName} — ${timeLabel}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto;">
            <div style="background: #2563eb; padding: 20px 24px; border-radius: 8px 8px 0 0;">
              <h2 style="color: #fff; margin: 0; font-size: 18px;">Follow-up Reminder</h2>
            </div>
            <div style="background: #fff; border: 1px solid #e5e7eb; border-top: none; padding: 24px; border-radius: 0 0 8px 8px;">
              <p style="margin: 0 0 16px; color: #374151;">Hi ${recipientName},</p>
              <p style="margin: 0 0 16px; color: #374151;">
                You have a follow-up scheduled <strong>${timeLabel}</strong> with:
              </p>
              <div style="background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px; margin-bottom: 16px;">
                <p style="margin: 0 0 6px; font-size: 16px; font-weight: 600; color: #111827;">${leadName}</p>
                ${fu.lead.company ? `<p style="margin: 0 0 4px; color: #6b7280; font-size: 14px;">🏢 ${fu.lead.company}</p>` : ""}
                ${fu.lead.phone ? `<p style="margin: 0 0 4px; color: #6b7280; font-size: 14px;">📞 ${fu.lead.phone}</p>` : ""}
                <p style="margin: 8px 0 0; color: #6b7280; font-size: 13px;">🕐 ${scheduledTime}</p>
                ${fu.note ? `<p style="margin: 8px 0 0; color: #374151; font-size: 14px; border-top: 1px solid #e5e7eb; padding-top: 8px;">📝 ${fu.note}</p>` : ""}
              </div>
              <p style="margin: 0; color: #9ca3af; font-size: 12px;">— LeadSM</p>
            </div>
          </div>
        `,
      });

      await prisma.followUp.update({
        where: { id: fu.id },
        data: { reminderSentAt: now },
      });

      sent++;
    } catch {
      // Email sending failed — continue to next
    }
  }

  return NextResponse.json({ checked: dueFollowUps.length, sent });
}
