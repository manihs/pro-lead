import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { emailConfigSchema } from "@/lib/validations/settings";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const orgId = session.user.organizationId;
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 });

  const { id } = await params;
  const body = await req.json();

  if (body.setActive) {
    await prisma.emailConfig.updateMany({ where: { organizationId: orgId }, data: { isActive: false } });
    const config = await prisma.emailConfig.update({
      where: { id, organizationId: orgId },
      data: { isActive: true },
    });
    return NextResponse.json(config);
  }

  const parsed = emailConfigSchema.partial().safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });

  const config = await prisma.emailConfig.update({ where: { id, organizationId: orgId }, data: parsed.data });
  return NextResponse.json({ ...config, password: undefined });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const orgId = session.user.organizationId;
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 });

  const { id } = await params;
  await prisma.emailConfig.delete({ where: { id, organizationId: orgId } });
  return NextResponse.json({ success: true });
}
