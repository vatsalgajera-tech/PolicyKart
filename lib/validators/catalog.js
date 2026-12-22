import { z } from "zod";

export const createCategorySchema = z.object({
  name: z.string().trim().min(1, "Category name is required."),
  description: z.string().trim().nullable().optional(),
  is_active: z.boolean().optional().default(true),
});

export const createCompanySchema = z.object({
  name: z.string().trim().min(1, "Company name and IRDAI registration number are required."),
  short_code: z.string().trim().nullable().optional(),
  irdai_reg_no: z.string().trim().min(1, "Company name and IRDAI registration number are required."),
  insurance_types: z.array(z.string()).optional().default([]),
  verification_status: z
    .enum(["pending", "under_review", "verified", "rejected", "suspended"])
    .optional()
    .default("verified"),
  is_active: z.boolean().optional().default(true),
  contact: z.record(z.string(), z.any()).optional().default({}),
  details: z.record(z.string(), z.any()).optional().default({}),
});

export const createPolicySchema = z.object({
  company_id: z.coerce.number().int().positive("Company is required."),
  category_id: z.coerce.number().int().positive("Category is required."),
  uin: z.string().trim().min(1, "UIN is required."),
  name: z.string().trim().min(1, "Plan name is required."),
  coverage: z.coerce.number().finite().min(0).optional().default(0),
  premium: z.coerce.number().finite().min(0).optional().default(0),
  term_months: z.coerce.number().int().positive().optional().default(12),
  free_look_days: z.coerce.number().int().min(0).optional().default(15),
  benefits: z.string().optional().default("Comprehensive coverage."),
  exclusions: z.string().optional().default("Standard exclusions apply."),
  terms: z.string().optional().default("Subject to IRDAI standard terms."),
  commission_rate: z.coerce.number().finite().min(0).max(100).optional().default(0),
  eligibility_rules: z.record(z.string(), z.any()).optional().default({}),
  product_details: z.record(z.string(), z.any()).optional().default({}),
  brochure_path: z.string().trim().optional(),
});

export const updateSettingsSchema = z.object({
  platform_charge_rate: z.coerce.number().finite().min(0).max(100),
  gst_rate: z.coerce.number().finite().min(0).max(100),
  tds_rate: z.coerce.number().finite().min(0).max(100),
  registration_fee: z.coerce.number().finite().min(0),
});

export const createShareLinkSchema = z.object({
  customerId: z.coerce.number().int().positive("Please select a customer."),
  policyIds: z
    .array(z.coerce.number().int().positive())
    .min(1, "Please select a customer and at least one eligible policy."),
  message: z.string().trim().optional().default(""),
  expiryDays: z.coerce.number().int().min(1).max(365).optional().default(7),
  expiresAt: z.string().trim().optional().nullable(),
});
