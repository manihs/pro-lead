import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { labelSchema } from "@/lib/validations/settings";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const orgId = session.user.organizationId;
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 });

  const labels = await prisma.leadLabel.findMany({ where: { organizationId: orgId }, orderBy: { name: "asc" } });
  return NextResponse.json(labels);
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const orgId = session.user.organizationId;
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 });

  const body = await req.json();
  const parsed = labelSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });

  const label = await prisma.leadLabel.create({ data: { ...parsed.data, organizationId: orgId } });
  return NextResponse.json(label, { status: 201 });
}
