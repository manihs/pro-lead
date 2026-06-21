import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, x-api-key",
};

// Preflight
export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

// Field name aliases — maps any common form field name to our Lead fields
const FIELD_MAP: Record<string, string> = {
  // first name
  first_name: "firstName", firstname: "firstName", fname: "firstName",
  // last name
  last_name: "lastName", lastname: "lastName", lname: "lastName", surname: "lastName",
  // full name → split below
  name: "fullName", full_name: "fullName", fullname: "fullName", your_name: "fullName",
  contact_name: "fullName",
  // email
  email: "email", email_address: "email", your_email: "email", contact_email: "email",
  // phone
  phone: "phone", mobile: "phone", telephone: "phone", tel: "phone", phone_number: "phone",
  mobile_number: "phone", contact_number: "phone",
  // company
  company: "company", company_name: "company", organization: "company",
  organisation: "company", business: "company", business_name: "company",
  // website
  website: "website", url: "website", web: "website",
  // address
  address: "address", location: "address",
  // notes / message
  message: "notes", notes: "notes", description: "notes", comments: "notes",
  comment: "notes", enquiry: "notes", inquiry: "notes", details: "notes",
  subject: "notes",
};

function resolveFields(body: Record<string, string>) {
  const resolved: Record<string, string> = {};
  const extra: Record<string, string> = {};

  for (const [rawKey, val] of Object.entries(body)) {
    if (!val || rawKey.startsWith("_")) continue; // skip meta fields
    const norm = rawKey.toLowerCase().replace(/[-\s]/g, "_");
    const mapped = FIELD_MAP[norm];
    if (mapped) {
      resolved[mapped] = val;
    } else {
      extra[rawKey] = val; // store unmapped fields in metadata
    }
  }

  // Split fullName → firstName + lastName if we don't have them individually
  if (resolved.fullName && !resolved.firstName) {
    const parts = resolved.fullName.trim().split(/\s+/);
    resolved.firstName = parts[0] ?? "";
    resolved.lastName = parts.slice(1).join(" ");
    delete resolved.fullName;
  }

  return { resolved, extra };
}

export async function POST(req: NextRequest) {
  try {
    // Get API key from header or query param
    const apiKey =
      req.headers.get("x-api-key") ||
      req.nextUrl.searchParams.get("apiKey") ||
      req.nextUrl.searchParams.get("api_key");

    if (!apiKey) {
      return NextResponse.json({ error: "Missing API key" }, { status: 401, headers: CORS });
    }

    const keyRecord = await prisma.apiKey.findUnique({
      where: { key: apiKey, isActive: true },
      include: {
        organization: {
          select: { id: true, isActive: true },
        },
      },
    });

    if (!keyRecord) {
      return NextResponse.json({ error: "Invalid or revoked API key" }, { status: 401, headers: CORS });
    }
    if (!keyRecord.organization.isActive) {
      return NextResponse.json({ error: "Organization is inactive" }, { status: 403, headers: CORS });
    }

    const orgId = keyRecord.organizationId;

    // Parse body — support JSON and form-encoded
    let rawBody: Record<string, string> = {};
    const contentType = req.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      rawBody = await req.json().catch(() => ({}));
    } else if (contentType.includes("application/x-www-form-urlencoded") || contentType.includes("multipart/form-data")) {
      const fd = await req.formData().catch(() => new FormData());
      fd.forEach((val, key) => { rawBody[key] = String(val); });
    } else {
      // Try JSON fallback
      rawBody = await req.json().catch(() => ({}));
    }

    const { resolved, extra } = resolveFields(rawBody);

    if (!resolved.firstName && !resolved.email && !resolved.phone) {
      return NextResponse.json(
        { error: "At least one of: name, email, phone is required" },
        { status: 400, headers: CORS }
      );
    }

    // Get org defaults in parallel
    const [defaultStatus, defaultSource, adminUser] = await Promise.all([
      prisma.leadStatus.findFirst({
        where: { organizationId: orgId, isActive: true },
        orderBy: { createdAt: "asc" },
      }),
      // Use _source field if provided, otherwise find matching source by name or use first
      rawBody._source
        ? prisma.leadSource.findFirst({
            where: {
              organizationId: orgId,
              isActive: true,
              name: { contains: rawBody._source },
            },
          })
        : prisma.leadSource.findFirst({
            where: { organizationId: orgId, isActive: true, name: { contains: "Web" } },
          }).then((r) =>
            r
              ? r
              : prisma.leadSource.findFirst({ where: { organizationId: orgId, isActive: true }, orderBy: { createdAt: "asc" } })
          ),
      prisma.user.findFirst({
        where: { organizationId: orgId, role: "ADMIN", isActive: true },
        select: { id: true },
      }),
    ]);

    if (!adminUser) {
      return NextResponse.json({ error: "No active admin in organization" }, { status: 500, headers: CORS });
    }

    // Build notes — combine resolved notes + page info
    const noteParts: string[] = [];
    if (resolved.notes) noteParts.push(resolved.notes);
    if (rawBody._page) noteParts.push(`Page: ${rawBody._page}`);
    if (rawBody._form) noteParts.push(`Form: ${rawBody._form}`);
    if (rawBody._referrer) noteParts.push(`Referrer: ${rawBody._referrer}`);

    const lead = await prisma.lead.create({
      data: {
        organizationId: orgId,
        firstName: resolved.firstName || "Web",
        lastName: resolved.lastName || "Lead",
        email: resolved.email || null,
        phone: resolved.phone || null,
        company: resolved.company || null,
        website: resolved.website || null,
        address: resolved.address || null,
        notes: noteParts.join("\n") || null,
        metadata: Object.keys(extra).length > 0 ? extra : undefined,
        statusId: defaultStatus?.id ?? null,
        sourceId: defaultSource?.id ?? null,
        createdById: adminUser.id,
        score: 0,
      },
    });

    // Update key's lastUsedAt
    await prisma.apiKey.update({
      where: { id: keyRecord.id },
      data: { lastUsedAt: new Date() },
    });

    return NextResponse.json(
      { success: true, id: lead.id, message: "Lead captured successfully" },
      { status: 201, headers: CORS }
    );
  } catch (err) {
    console.error("Public lead capture error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500, headers: CORS });
  }
}
