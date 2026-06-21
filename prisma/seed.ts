import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // Admin user
  const hashed = await bcrypt.hash("admin123", 10);
  await prisma.user.upsert({
    where: { email: "admin@leadsm.com" },
    update: {},
    create: {
      email: "admin@leadsm.com",
      name: "Admin",
      password: hashed,
      role: "ADMIN",
      isActive: true,
    },
  });

  // Manager user
  const managerHash = await bcrypt.hash("manager123", 10);
  await prisma.user.upsert({
    where: { email: "manager@leadsm.com" },
    update: {},
    create: {
      email: "manager@leadsm.com",
      name: "Manager",
      password: managerHash,
      role: "MANAGER",
      isActive: true,
    },
  });

  // Sales user
  const salesHash = await bcrypt.hash("sales123", 10);
  await prisma.user.upsert({
    where: { email: "sales@leadsm.com" },
    update: {},
    create: {
      email: "sales@leadsm.com",
      name: "Sales Rep",
      password: salesHash,
      role: "SALES",
      isActive: true,
    },
  });

  // Lead sources
  const sources = ["Google", "Facebook", "Campaign", "Manual", "Website", "Referral"];
  for (const name of sources) {
    await prisma.leadSource.upsert({ where: { name }, update: {}, create: { name } });
  }

  // Lead statuses
  const statuses = [
    { name: "New", color: "#3B82F6", sortOrder: 0 },
    { name: "Contacted", color: "#10B981", sortOrder: 1 },
    { name: "Not Contacted", color: "#EF4444", sortOrder: 2 },
    { name: "Qualified", color: "#8B5CF6", sortOrder: 3 },
    { name: "Lost", color: "#6B7280", sortOrder: 4 },
  ];
  for (const s of statuses) {
    await prisma.leadStatus.upsert({ where: { name: s.name }, update: {}, create: s });
  }

  // Lead labels
  const labels = [
    { name: "Hot", color: "#EF4444" },
    { name: "Warm", color: "#F59E0B" },
    { name: "Cold", color: "#3B82F6" },
  ];
  for (const l of labels) {
    await prisma.leadLabel.upsert({ where: { name: l.name }, update: {}, create: l });
  }

  // Default scoring rules
  const scoringRules = [
    { interactionType: "NOTE" as const, points: 2, description: "Note added" },
    { interactionType: "CALL" as const, points: 5, description: "Call logged" },
    { interactionType: "EMAIL" as const, points: 3, description: "Email sent" },
    { interactionType: "MEETING" as const, points: 10, description: "Meeting held" },
    { interactionType: "FORM_SUBMISSION" as const, points: 8, description: "Form submitted" },
    { interactionType: "STATUS_CHANGE" as const, points: 1, description: "Status changed" },
  ];
  for (const rule of scoringRules) {
    const existing = await prisma.scoringRule.findFirst({
      where: { interactionType: rule.interactionType },
    });
    if (!existing) await prisma.scoringRule.create({ data: rule });
  }

  console.log("✅ Seed complete");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
