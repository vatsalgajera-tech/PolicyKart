import { z } from "zod";

export const indianMobileSchema = z
  .string()
  .trim()
  .min(1, "Mobile Number is required.")
  .transform((v) => v.replace(/\s+/g, "").replace(/^\+91/, ""))
  .refine((v) => /^\d{10}$/.test(v), "Please enter a valid 10-digit mobile number.");

export const saveCustomerSchema = z.object({
  customerId: z.coerce.number().int().positive().nullable().optional(),
  name: z.string().trim().min(1, "Full Name and Mobile Number are required."),
  mobile: indianMobileSchema,
  email: z
    .string()
    .trim()
    .toLowerCase()
    .optional()
    .default("")
    .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Please enter a valid email address."),
  age: z.coerce.number().finite().min(1).max(120).optional().default(30),
  gender: z.string().trim().optional().default("Male"),
  city: z.string().trim().optional().default(""),
  income: z.coerce.number().finite().min(0).optional().default(0),
  types: z.array(z.string()).optional().default([]),
  vehicle: z.record(z.string(), z.any()).optional().default({}),
  health: z.record(z.string(), z.any()).optional().default({}),
  life: z.record(z.string(), z.any()).optional().default({}),
  notes: z.string().optional().default(""),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(1, "Name and email are required."),
  email: z.string().trim().toLowerCase().email("Valid email address is required."),
  mobile: z.string().trim().nullable().optional(),
  basic_details: z.record(z.string(), z.any()).optional(),
});

export const positiveIdSchema = z.coerce.number().int().positive("Valid ID is required.");
