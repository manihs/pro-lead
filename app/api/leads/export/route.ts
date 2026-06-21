import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const orgId = session.user.organizationId;
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 });

  const { searchParams } = req.nextUrl;
  const ids = searchParams.get("ids");

  const leads = await prisma.lead.findMany({
    where: {
      organizationId: orgId,
      ...(ids ? { id: { in: ids.split(",") } } : {}),
    },
    include: {
      source: { select: { name: true } },
      status: { select: { name: true } },
      label: { select: { name: true } },
      assignedTo: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const headers = [
    "First Name", "Last Name", "Email", "Phone", "Company",
    "Source", "Status", "Label", "Score", "Assigned To", "Created At",
  ];

  const rows = leads.map((l) => [
    l.firstName, l.lastName, l.email ?? "", l.phone ?? "",
    l.company ?? "", l.source?.name ?? "", l.status?.name ?? "",
    l.label?.name ?? "", String(l.score),
    l.assignedTo?.name ?? "", l.createdAt.toISOString(),
  ]);

  const csv = [headers, ...rows]
    .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
    .join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": 'attachment; filename="leads.csv"',
    },
  });
}
