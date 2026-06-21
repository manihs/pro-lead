import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { randomBytes } from "crypto";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const orgId = session.user.organizationId;
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 });

  try {
    const keys = await prisma.apiKey.findMany({
      where: { organizationId: orgId },
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, key: true, isActive: true, createdAt: true, lastUsedAt: true },
    });
    return NextResponse.json(keys);
  } catch (err) {
    console.error("API keys GET error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const orgId = session.user.organizationId;
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 });

  try {
    const { name } = await req.json();
    if (!name?.trim()) return NextResponse.json({ error: "Name is required" }, { status: 400 });

    // Generate a secure random key with org prefix
    const rawKey = randomBytes(24).toString("hex");
    const key = `lsm_${rawKey}`;

    const apiKey = await prisma.apiKey.create({
      data: { organizationId: orgId, name: name.trim(), key },
      select: { id: true, name: true, key: true, isActive: true, createdAt: true, lastUsedAt: true },
    });
    return NextResponse.json(apiKey, { status: 201 });
  } catch (err: unknown) {
    const e = err as { code?: string; message?: string };
    console.error("API keys POST error:", e.code, e.message);
    if (e.code === "P2003") {
      return NextResponse.json({ error: "Organization not found. Please sign out and sign in again." }, { status: 400 });
    }
    return NextResponse.json({ error: e.message ?? "Internal server error" }, { status: 500 });
  }
}
