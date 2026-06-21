import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const orgId = session.user.organizationId;
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 });

  try {
    const { id } = await params;
    const { isActive } = await req.json();
    const key = await prisma.apiKey.update({
      where: { id, organizationId: orgId },
      data: { isActive },
      select: { id: true, name: true, key: true, isActive: true, createdAt: true, lastUsedAt: true },
    });
    return NextResponse.json(key);
  } catch (err) {
    console.error("API key PATCH error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const orgId = session.user.organizationId;
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 });

  try {
    const { id } = await params;
    await prisma.apiKey.delete({ where: { id, organizationId: orgId } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("API key DELETE error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
