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
  uin: z
    .string()
    .trim()
    .min(1, "UIN is required.")
    .max(64, "IRDAI UIN cannot exceed 64 characters."),
  name: z
    .string()
    .trim()
    .min(1, "Plan name is required.")
    .max(160, "Plan name cannot exceed 160 characters."),
  coverage: z.coerce.number().finite().min(0).optional().default(0),
  premium: z.coerce.number().finite().min(0).optional().default(0),
  term_months: z.coerce.number().int().positive("Policy term must be at least 1 month.").optional().default(12),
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

export const updateShareLinkSchema = z.object({
  linkId: z.coerce.number().int().positive("linkId is required"),
  action: z.enum(["restore", "extend", "regenerate", "revoke"]).optional().default("revoke"),
  days: z.coerce.number().int().min(1).max(90).optional().default(7),
});

export const updateCategorySchema = z
  .object({
    name: z.string().trim().min(1, "Category name cannot be empty.").optional(),
    description: z.string().trim().nullable().optional(),
    is_active: z.boolean().optional(),
  })
  .refine(
    (v) => v.name !== undefined || v.description !== undefined || v.is_active !== undefined,
    "No fields to update"
  );

export const updateCompanySchema = z
  .object({
    name: z.string().trim().min(1, "Company name cannot be empty.").optional(),
    short_code: z.string().trim().nullable().optional(),
    irdai_reg_no: z.string().trim().min(1, "IRDAI registration number cannot be empty.").optional(),
    insurance_types: z.array(z.string()).optional(),
    contact: z.record(z.string(), z.any()).optional(),
    details: z.record(z.string(), z.any()).optional(),
    verification_status: z
      .enum(["pending", "under_review", "verified", "rejected", "suspended"])
      .optional(),
    is_active: z.boolean().optional(),
    deactivation_reason: z.string().trim().nullable().optional(),
  })
  .refine((v) => Object.values(v).some((x) => x !== undefined), "No fields to update");

export const updatePolicySchema = z.union([
  z.object({
    status: z.enum(["draft", "active", "disabled"]),
  })
    .strict(),
  createPolicySchema,
]);

export const companyRequestDecisionSchema = z.object({
  agentId: z.coerce.number().int().positive("agentId is required."),
  companyId: z.coerce.number().int().positive("companyId is required."),
  status: z.enum(["approved", "rejected"], {
    error: "agentId, companyId, and valid status (approved/rejected) are required.",
  }),
  rejectReason: z.string().trim().nullable().optional(),
});

export const agentCompanyRequestSchema = z.object({
  company_id: z.coerce.number().int().positive("Company and Agent Code are required."),
  agent_code: z.string().trim().min(1, "Company and Agent Code are required."),
});

export const adminAgentUpdateSchema = z
  .object({
    kycStatus: z.enum(["pending", "approved", "rejected"]).optional(),
    paymentStatus: z.enum(["success", "failed"]).optional(),
    companyId: z.coerce.number().int().positive().optional(),
    companyStatus: z.enum(["pending", "approved", "rejected"]).optional(),
    agentStatus: z.enum(["pending", "approved", "rejected", "suspended"]).optional(),
    reason: z.string().trim().nullable().optional(),
  })
  .refine(
    (v) =>
      v.kycStatus !== undefined ||
      v.paymentStatus !== undefined ||
      (v.companyId !== undefined && v.companyStatus !== undefined) ||
      v.agentStatus !== undefined,
    "No valid update action provided."
  );

export const sendPolicyLinkEmailSchema = z.object({
  token: z.string().trim().min(1, "Policy link token is required."),
  email: z.string().trim().toLowerCase().email("Please enter a valid recipient email address."),
});
