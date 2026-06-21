import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { bulkUploadRowSchema } from "@/lib/validations/lead";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const orgId = session.user.organizationId;
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 });

  const body = await req.json();
  const rows: unknown[] = body.rows;

  if (!Array.isArray(rows) || rows.length === 0) {
    return NextResponse.json({ error: "No rows provided" }, { status: 422 });
  }

  const [sources, statuses] = await Promise.all([
    prisma.leadSource.findMany({ where: { organizationId: orgId }, select: { id: true, name: true } }),
    prisma.leadStatus.findMany({ where: { organizationId: orgId }, select: { id: true, name: true } }),
  ]);

  const sourceMap = new Map(sources.map((s: { name: string; id: string }) => [s.name.toLowerCase(), s.id]));
  const statusMap = new Map(statuses.map((s: { name: string; id: string }) => [s.name.toLowerCase(), s.id]));

  const errors: { row: number; error: string }[] = [];
  const valid: {
    firstName: string; lastName: string; email?: string; phone?: string;
    company?: string; createdById: string; sourceId?: string; statusId?: string; organizationId: string;
  }[] = [];

  for (let i = 0; i < rows.length; i++) {
    const parsed = bulkUploadRowSchema.safeParse(rows[i]);
    if (!parsed.success) {
      errors.push({ row: i + 1, error: parsed.error.issues.map((e) => e.message).join(", ") });
      continue;
    }
    const { source, status, ...rest } = parsed.data;
    valid.push({
      ...rest,
      organizationId: orgId,
      createdById: session.user.id,
      sourceId: source ? (sourceMap.get(source.toLowerCase()) ?? undefined) as string | undefined : undefined,
      statusId: status ? (statusMap.get(status.toLowerCase()) ?? undefined) as string | undefined : undefined,
    });
  }

  let inserted = 0;
  if (valid.length > 0) {
    const result = await prisma.lead.createMany({ data: valid as never[], skipDuplicates: true });
    inserted = result.count;
  }

  return NextResponse.json({ inserted, errors, total: rows.length });
}
