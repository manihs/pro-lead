import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { createLeadSchema } from "@/lib/validations/lead";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const orgId = session.user.organizationId;
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 });

  const { searchParams } = req.nextUrl;
  const page = Math.max(1, Number(searchParams.get("page") ?? 1));
  const limit = Math.min(100, Math.max(10, Number(searchParams.get("limit") ?? 25)));
  const search = searchParams.get("search") ?? "";
  const sourceId = searchParams.get("sourceId") ?? undefined;
  const statusId = searchParams.get("statusId") ?? undefined;
  const labelId = searchParams.get("labelId") ?? undefined;
  const sortBy = searchParams.get("sortBy") ?? "createdAt";
  const sortDir = (searchParams.get("sortDir") ?? "desc") as "asc" | "desc";

  const where = {
    organizationId: orgId,
    // SALES role only sees their own leads
    ...(session.user.role === "SALES" && { assignedToId: session.user.id }),
    ...(search && {
      OR: [
        { firstName: { contains: search } },
        { lastName: { contains: search } },
        { email: { contains: search } },
        { phone: { contains: search } },
        { company: { contains: search } },
      ],
    }),
    ...(sourceId && { sourceId }),
    ...(statusId && { statusId }),
    ...(labelId && { labelId }),
  };

  const [leads, total] = await Promise.all([
    prisma.lead.findMany({
      where,
      include: {
        source: { select: { name: true } },
        status: { select: { name: true, color: true } },
        label: { select: { name: true, color: true } },
        assignedTo: { select: { name: true, email: true } },
      },
      orderBy: { [sortBy]: sortDir },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.lead.count({ where }),
  ]);

  return NextResponse.json({ leads, total, totalPages: Math.ceil(total / limit), page });
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const orgId = session.user.organizationId;
  if (!orgId) return NextResponse.json({ error: "No organization" }, { status: 403 });

  const body = await req.json();
  const parsed = createLeadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 422 });
  }

  const { productIds, ...data } = parsed.data as { productIds?: string[] } & Record<string, unknown>;

  const lead = await prisma.lead.create({
    data: {
      ...data,
      organizationId: orgId,
      createdById: session.user.id,
      ...(productIds?.length && {
        products: { create: productIds.map((pid: string) => ({ productId: pid })) },
      }),
    } as Parameters<typeof prisma.lead.create>[0]["data"],
  });

  return NextResponse.json(lead, { status: 201 });
}
