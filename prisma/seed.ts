import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // ── Super Admin (adiha.tech@gmail.com) ──────────────────────────────────────
  const superAdminHash = await bcrypt.hash("superadmin123", 10);
  await prisma.user.upsert({
    where: { email: "adiha.tech@gmail.com" },
    update: { isSuperAdmin: true },
    create: {
      email: "adiha.tech@gmail.com",
      name: "Super Admin",
      password: superAdminHash,
      role: "ADMIN",
      isSuperAdmin: true,
      isActive: true,
    },
  });

  // ── Plans ───────────────────────────────────────────────────────────────────
  const starterPlan = await prisma.plan.upsert({
    where: { name: "Starter" },
    update: {},
    create: { name: "Starter", description: "Free forever for small teams", price: 0, maxUsers: 3, maxLeads: 500, isActive: true },
  });
  const proPlan = await prisma.plan.upsert({
    where: { name: "Pro" },
    update: {},
    create: { name: "Pro", description: "For growing sales teams", price: 29, maxUsers: 15, maxLeads: 5000, isActive: true },
  });
  await prisma.plan.upsert({
    where: { name: "Enterprise" },
    update: {},
    create: { name: "Enterprise", description: "Unlimited scale", price: 99, maxUsers: 100, maxLeads: 100000, isActive: true },
  });

  // ── Demo Organization ────────────────────────────────────────────────────────
  let demoOrg = await prisma.organization.findUnique({ where: { slug: "demo-org" } });
  if (!demoOrg) {
    demoOrg = await prisma.organization.create({
      data: { name: "Demo Organization", slug: "demo-org", isActive: true },
    });
  }

  // Subscription for demo org
  await prisma.subscription.upsert({
    where: { organizationId: demoOrg.id },
    update: {},
    create: {
      organizationId: demoOrg.id,
      planId: proPlan.id,
      status: "ACTIVE",
      startsAt: new Date(),
    },
  });

  // ── Demo Users ───────────────────────────────────────────────────────────────
  const adminHash = await bcrypt.hash("admin123", 10);
  await prisma.user.upsert({
    where: { email: "admin@leadsm.com" },
    update: { organizationId: demoOrg.id },
    create: {
      email: "admin@leadsm.com",
      name: "Admin",
      password: adminHash,
      role: "ADMIN",
      isActive: true,
      organizationId: demoOrg.id,
    },
  });

  const managerHash = await bcrypt.hash("manager123", 10);
  await prisma.user.upsert({
    where: { email: "manager@leadsm.com" },
    update: { organizationId: demoOrg.id },
    create: {
      email: "manager@leadsm.com",
      name: "Manager",
      password: managerHash,
      role: "MANAGER",
      isActive: true,
      organizationId: demoOrg.id,
    },
  });

  const salesHash = await bcrypt.hash("sales123", 10);
  await prisma.user.upsert({
    where: { email: "sales@leadsm.com" },
    update: { organizationId: demoOrg.id },
    create: {
      email: "sales@leadsm.com",
      name: "Sales Rep",
      password: salesHash,
      role: "SALES",
      isActive: true,
      organizationId: demoOrg.id,
    },
  });

  // ── Demo Org Default Data ────────────────────────────────────────────────────
  const orgId = demoOrg.id;

  const sources = ["Google", "Facebook", "Campaign", "Manual", "Website", "Referral"];
  for (const name of sources) {
    const existing = await prisma.leadSource.findFirst({ where: { organizationId: orgId, name } });
    if (!existing) await prisma.leadSource.create({ data: { name, organizationId: orgId } });
  }

  const statuses = [
    { name: "New", color: "#3B82F6", sortOrder: 0 },
    { name: "Contacted", color: "#10B981", sortOrder: 1 },
    { name: "Not Contacted", color: "#EF4444", sortOrder: 2 },
    { name: "Qualified", color: "#8B5CF6", sortOrder: 3 },
    { name: "Lost", color: "#6B7280", sortOrder: 4 },
  ];
  for (const s of statuses) {
    const existing = await prisma.leadStatus.findFirst({ where: { organizationId: orgId, name: s.name } });
    if (!existing) await prisma.leadStatus.create({ data: { ...s, organizationId: orgId } });
  }

  const labels = [
    { name: "Hot", color: "#EF4444" },
    { name: "Warm", color: "#F59E0B" },
    { name: "Cold", color: "#3B82F6" },
  ];
  for (const l of labels) {
    const existing = await prisma.leadLabel.findFirst({ where: { organizationId: orgId, name: l.name } });
    if (!existing) await prisma.leadLabel.create({ data: { ...l, organizationId: orgId } });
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
    const existing = await prisma.scoringRule.findFirst({ where: { organizationId: orgId, interactionType: rule.interactionType } });
    if (!existing) await prisma.scoringRule.create({ data: { ...rule, organizationId: orgId } });
  }

  console.log("✅ Seed complete");
  console.log("   Super admin: adiha.tech@gmail.com / superadmin123");
  console.log("   Demo admin:  admin@leadsm.com / admin123");
  console.log("   Demo mgr:    manager@leadsm.com / manager123");
  console.log("   Demo sales:  sales@leadsm.com / sales123");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
