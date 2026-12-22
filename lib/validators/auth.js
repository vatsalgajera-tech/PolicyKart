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

export const linkSetPasswordSchema = z.object({
  action: z.literal("set_password"),
  password: z.string().trim().min(6, "Password must be at least 6 characters."),
});

export const linkSignInSchema = z.object({
  action: z.literal("sign_in"),
  password: z.string().trim().min(1, "Password is required."),
});
