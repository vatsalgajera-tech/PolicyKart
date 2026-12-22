import { z } from "zod";

export const loginSchema = z.object({
  role: z.enum(["admin", "agent", "customer"], {
    error: "Role, ID/email and password are required",
  }),
  identifier: z.string().trim().min(1, "Role, ID/email and password are required"),
  password: z.string().min(1, "Role, ID/email and password are required"),
});

export const agentRegisterSchema = z.object({
  name: z.string().trim().min(1, "Full name is required."),
  email: z.string().trim().toLowerCase().email("Valid email address is required."),
  mobile: z
    .string()
    .trim()
    .transform((v) => v.replace(/\s+/g, "").replace(/^\+91/, ""))
    .refine((v) => /^\d{10}$/.test(v), "Please enter a valid 10-digit mobile number."),
  licenseNo: z.string().trim().min(1, "IRDAI license number is required."),
  agencyName: z.string().trim().optional().default(""),
  address: z.string().trim().min(1, "Address is required."),
  password: z.string().min(6, "Password must be at least 6 characters."),
  companies: z
    .array(
      z.object({
        companyId: z.coerce.number().int().positive(),
        agentCode: z.string().trim().optional(),
      })
    )
    .optional()
    .default([]),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "All password fields are required."),
  newPassword: z.string().min(6, "New password must be at least 6 characters."),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email("Please enter a valid email address."),
});

export const resetPasswordSchema = z
  .object({
    token: z
      .string()
      .trim()
      .regex(/^\d+\.[A-Za-z0-9_-]{20}$/, "Invalid or expired reset link."),
    password: z.string().min(6, "Password must be at least 6 characters."),
    confirmPassword: z.string().min(1, "Please confirm your password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const linkSetPasswordSchema = z.object({
  action: z.literal("set_password"),
  password: z.string().trim().min(6, "Password must be at least 6 characters."),
});

export const linkSignInSchema = z.object({
  action: z.literal("sign_in"),
  password: z.string().trim().min(1, "Password is required."),
});

export const companyRegisterSchema = z.object({
  legalName: z.string().trim().min(1, "Please fill all required fields."),
  name: z.string().trim().optional().default(""),
  shortCode: z
    .string()
    .trim()
    .min(1, "Please fill all required fields.")
    .transform((v) => v.toUpperCase()),
  irdaiRegNo: z.string().trim().min(1, "Please fill all required fields."),
  email: z.string().trim().toLowerCase().email("Valid email address is required."),
  mobile: z.string().trim().min(1, "Please fill all required fields."),
  password: z.string().min(1, "Please fill all required fields."),
  cin: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .refine((v) => !v || v.length === 21, "CIN must be exactly 21 characters."),
  pan: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .refine((v) => !v || v.length === 10, "PAN must be exactly 10 characters."),
  gst: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .refine((v) => !v || v.length === 15, "GSTIN must be exactly 15 characters."),
  insuranceTypes: z.array(z.string()).optional().default([]),
});

export const companyDetailsSchema = z.object({
  legalName: z.string().trim().min(1, "Legal Name is required"),
  name: z.string().trim().optional(),
  shortCode: z.string().trim().optional(),
  irdaiRegNo: z.string().trim().min(1, "IRDAI Registration Number is required"),
  cin: z.string().trim().optional(),
  pan: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || v.length === 10, "PAN must be 10 characters"),
  gst: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || v.length === 15, "GSTIN must be 15 characters"),
  email: z.string().trim().email("Valid email is required").optional(),
  // mobile: indianMobileSchema.optional(),
  address: z.string().trim().optional(),
});

export const adminApproveCompanySchema = z.object({
  action: z.enum(["approve", "reject", "freeze"]),
  // companyId: positiveIdSchema,
  reason: z.string().trim().optional(),
});

export const updateCompanyAdminSchema = z.object({
  legalName: z.string().trim().min(1, "Company’s legal name cannot be empty.").optional(),
  name: z.string().trim().optional().default(""),
  shortCode: z
    .string()
    .trim()
    .min(1, "Please fill all required fields.")
    .transform((v) => v.toUpperCase())
    .optional(),
  irdaiRegNo: z.string().trim().min(1, "IRDAI registration number cannot be empty.").optional(),
  cin: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .refine((v) => !v || v.length === 21, "CIN must be exactly 21 characters.")
    .optional(),
  pan: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .refine((v) => !v || v.length === 10, "PAN must be exactly 10 characters.")
    .optional(),
  gst: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .refine((v) => !v || v.length === 15, "GSTIN must be exactly 15 characters.")
    .optional(),
  email: z.string().trim().toLowerCase().email("Valid email address is required.").optional(),
  mobile: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || /^\d{10}$/.test(v), "Mobile number must be 10 digits."),
  address: z.string().trim().optional(),
  insuranceTypes: z.array(z.string()).optional(),
});

export const createAgentSchema = z
  .object({
    name: z.string().trim().min(1, "Full name is required."),
    email: z.string().trim().toLowerCase().email("Valid email address is required."),
    mobile: z.string().trim().optional(),
    licenseNo: z.string().trim().min(1, "IRDAI license number is required."),
    agencyName: z.string().trim().optional().default(""),
    address: z.string().trim().min(1, "Address is required."),
    status: z.enum(["pending", "approved", "rejected", "suspended"]).optional().default("pending"),
  })
  .refine(
    (data) => {
      const hasMobile = data.mobile && data.mobile.trim().length > 0;
      const hasEmail = data.email && data.email.trim().length > 0;
      return hasMobile || hasEmail;
    },
    {
      message: "Either mobile number or email address must be provided.",
      path: ["mobile", "email"],
    }
  )
  .refine(
    (data) => {
      const mobileRegex = /^\d{10}$/;
      if (data.mobile && !mobileRegex.test(data.mobile)) {
        throw new Error("Please enter a valid 10-digit mobile number.");
      }
      return true;
    },
    { path: ["mobile"] }
  );
