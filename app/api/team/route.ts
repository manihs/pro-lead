import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { z } from "zod";

const createSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  role: z.enum(["ADMIN", "MANAGER", "SALES"]),
  sendInviteEmail: z.boolean().optional(),
});

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const orgId = session.user.organizationId;
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 });

  const users = await prisma.user.findMany({
    where: { organizationId: orgId, isSuperAdmin: false },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      mustResetPassword: true,
      createdAt: true,
    },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json(users);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const orgId = session.user.organizationId;
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 });

  const body = await req.json();
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { name, email, role, sendInviteEmail } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: "Email already in use" }, { status: 409 });
  }

  const tempPassword = crypto.randomBytes(8).toString("hex");
  const hashedPassword = await bcrypt.hash(tempPassword, 10);

  const user = await prisma.user.create({
    data: { name, email, role, password: hashedPassword, mustResetPassword: true, organizationId: orgId },
    select: { id: true, name: true, email: true, role: true, isActive: true, mustResetPassword: true, createdAt: true },
  });

  let resetLink: string | null = null;

  if (sendInviteEmail) {
    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24h

    await prisma.passwordResetToken.create({
      data: { token, userId: user.id, expiresAt },
    });

    const baseUrl = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
    resetLink = `${baseUrl}/reset-password?token=${token}`;

    try {
      const { sendEmail } = await import("@/lib/email");
      await sendEmail({
        to: email,
        subject: "Welcome to LeadSM — Set your password",
        html: `
          <div style="font-family:sans-serif;max-width:480px;margin:0 auto">
            <h2 style="color:#1d4ed8">Welcome to LeadSM, ${name ?? email}!</h2>
            <p>You've been added as a <strong>${role}</strong>.</p>
            <p>Click the button below to set your password. This link expires in 24 hours.</p>
            <a href="${resetLink}" style="display:inline-block;background:#2563eb;color:white;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:600;margin:16px 0">
              Set Password
            </a>
            <p style="color:#6b7280;font-size:13px">If the button doesn't work, copy this link:<br>${resetLink}</p>
          </div>
        `,
      });
    } catch {
      // email send failure is non-fatal
    }
  }

  return NextResponse.json({ user, tempPassword: sendInviteEmail ? undefined : tempPassword, resetLink }, { status: 201 });
}
