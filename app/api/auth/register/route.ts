import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";

const schema = z.object({
  organizationName: z.string().min(2, "Organization name must be at least 2 characters"),
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

function slugify(str: string) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

async function uniqueSlug(base: string): Promise<string> {
  let slug = slugify(base);
  let suffix = 0;
  while (await prisma.organization.findUnique({ where: { slug } })) {
    suffix++;
    slug = `${slugify(base)}-${suffix}`;
  }
  return slug;
}

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten().fieldErrors }, { status: 400 });
  }

  const { organizationName, name, email, password } = parsed.data;

  // Check email uniqueness
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: { email: ["Email already in use"] } }, { status: 409 });
  }

  // Find the starter (default) plan
  const starterPlan = await prisma.plan.findFirst({
    where: { isActive: true },
    orderBy: { price: "asc" },
  });

  const slug = await uniqueSlug(organizationName);
  const hashedPassword = await bcrypt.hash(password, 10);

  // Create org + admin user + subscription + default settings in one transaction
  const result = await prisma.$transaction(async (tx) => {
    // 1. Create organization
    const org = await tx.organization.create({
      data: { name: organizationName, slug },
    });

    // 2. Create admin user
    const user = await tx.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: "ADMIN",
        organizationId: org.id,
      },
    });

    // 3. Create trial subscription
    if (starterPlan) {
      const trialEndsAt = new Date();
      trialEndsAt.setDate(trialEndsAt.getDate() + 14); // 14-day trial

      await tx.subscription.create({
        data: {
          organizationId: org.id,
          planId: starterPlan.id,
          status: "TRIAL",
          trialEndsAt,
        },
      });
    }

    // 4. Seed default settings for the org
    const sources = ["Google", "Facebook", "Campaign", "Manual", "Website", "Referral"];
    for (const sName of sources) {
      await tx.leadSource.create({ data: { organizationId: org.id, name: sName } });
    }

    const statuses = [
      { name: "New", color: "#3B82F6", sortOrder: 0 },
      { name: "Contacted", color: "#10B981", sortOrder: 1 },
      { name: "Not Contacted", color: "#EF4444", sortOrder: 2 },
      { name: "Qualified", color: "#8B5CF6", sortOrder: 3 },
      { name: "Lost", color: "#6B7280", sortOrder: 4 },
    ];
    for (const s of statuses) {
      await tx.leadStatus.create({ data: { organizationId: org.id, ...s } });
    }

    const labels = [
      { name: "Hot", color: "#EF4444" },
      { name: "Warm", color: "#F59E0B" },
      { name: "Cold", color: "#3B82F6" },
    ];
    for (const l of labels) {
      await tx.leadLabel.create({ data: { organizationId: org.id, ...l } });
    }

    const scoringRules = [
      { interactionType: "NOTE" as const, points: 2, description: "Note added" },
      { interactionType: "CALL" as const, points: 5, description: "Call logged" },
      { interactionType: "EMAIL" as const, points: 3, description: "Email sent" },
      { interactionType: "MEETING" as const, points: 10, description: "Meeting held" },
      { interactionType: "FORM_SUBMISSION" as const, points: 8, description: "Form submitted" },
      { interactionType: "STATUS_CHANGE" as const, points: 1, description: "Status changed" },
    ];
    for (const rule of scoringRules) {
      await tx.scoringRule.create({ data: { organizationId: org.id, ...rule } });
    }

    return { org, user };
  });

  return NextResponse.json({ ok: true, orgId: result.org.id }, { status: 201 });
}
