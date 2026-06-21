import { z } from "zod";

export const sourceSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  isActive: z.boolean().default(true),
});

export const statusSchema = z.object({
  name: z.string().min(1, "Name is required"),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Invalid hex color"),
  sortOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
});

export const labelSchema = z.object({
  name: z.string().min(1, "Name is required"),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Invalid hex color"),
  isActive: z.boolean().default(true),
});

export const productSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  isActive: z.boolean().default(true),
});

export const scoringRuleSchema = z.object({
  interactionType: z.enum([
    "NOTE",
    "CALL",
    "EMAIL",
    "MEETING",
    "FORM_SUBMISSION",
    "STATUS_CHANGE",
  ]),
  points: z.number().int(),
  description: z.string().optional(),
  isActive: z.boolean().default(true),
});

export const emailConfigSchema = z.object({
  name: z.string().min(1, "Config name is required"),
  provider: z.enum(["GMAIL", "HOSTINGER", "SMTP", "OTHER"]),
  host: z.string().optional(),
  port: z.number().int().optional(),
  secure: z.boolean().default(true),
  username: z.string().optional(),
  password: z.string().optional(),
  fromName: z.string().optional(),
  fromEmail: z.string().email("Invalid from email"),
});

export type SourceInput = z.infer<typeof sourceSchema>;
export type StatusInput = z.infer<typeof statusSchema>;
export type LabelInput = z.infer<typeof labelSchema>;
export type ProductInput = z.infer<typeof productSchema>;
export type ScoringRuleInput = z.infer<typeof scoringRuleSchema>;
export type EmailConfigInput = z.infer<typeof emailConfigSchema>;
