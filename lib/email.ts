import nodemailer from "nodemailer";
import { prisma } from "@/lib/db";

export async function getMailTransporter() {
  const config = await prisma.emailConfig.findFirst({
    where: { isActive: true },
  });

  if (!config) throw new Error("No active email configuration found.");

  return nodemailer.createTransport({
    host: config.host ?? undefined,
    port: config.port ?? 587,
    secure: config.secure,
    auth: {
      user: config.username ?? undefined,
      pass: config.password ?? undefined,
    },
  });
}

export async function sendEmail({
  to,
  subject,
  html,
}: {
  to: string | string[];
  subject: string;
  html: string;
}) {
  const config = await prisma.emailConfig.findFirst({
    where: { isActive: true },
  });

  if (!config) throw new Error("No active email configuration found.");

  const transporter = await getMailTransporter();

  return transporter.sendMail({
    from: `"${config.fromName}" <${config.fromEmail}>`,
    to: Array.isArray(to) ? to.join(", ") : to,
    subject,
    html,
  });
}
