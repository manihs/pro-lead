import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user.isSuperAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = req.nextUrl;
  const orgId = searchParams.get("orgId") ?? undefined;
  const search = searchParams.get("search") ?? "";
  const role = searchParams.get("role") ?? undefined;
  const activeOnly = searchParams.get("active") === "true";

  try {
    const users = await prisma.user.findMany({
      where: {
        isSuperAdmin: false,
        ...(orgId && { organizationId: orgId }),
        ...(role && { role: role as "ADMIN" | "MANAGER" | "SALES" }),
        ...(activeOnly && { isActive: true }),
        ...(search && {
          OR: [
            { name: { contains: search } },
            { email: { contains: search } },
          ],
        }),
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        mustResetPassword: true,
        createdAt: true,
        organization: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(users);
  } catch (err) {
    console.error("Super admin users error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
