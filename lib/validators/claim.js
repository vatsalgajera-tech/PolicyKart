import { z } from "zod";

export const submitClaimSchema = z.object({
  applicationId: z.coerce.number().int().positive("Active policy is required."),
  incidentDate: z.string().trim().min(1, "Incident date is required."),
  claimAmount: z.coerce.number().finite().positive("Claim amount must be greater than 0."),
  claimType: z.string().trim().optional().default("standard"),
  description: z.string().trim().min(1, "Claim description is required."),
  isDraft: z.boolean().optional().default(false),
  documentIds: z.array(z.coerce.number().int().positive()).optional().default([]),
  details: z.record(z.string(), z.any()).optional().default({}),
});

export const agentClaimDecisionSchema = z
  .object({
    claimId: z.coerce.number().int().positive("claimId is required."),
    action: z.enum(["approve", "query", "reject"], { error: "Invalid action." }),
    assessed: z.coerce.number().finite().min(0).optional(),
    depreciation: z.coerce.number().finite().min(0).optional().default(0),
    deductible: z.coerce.number().finite().min(0).optional().default(0),
    deductionReason: z.string().trim().optional().default(""),
    message: z.string().trim().optional(),
    reason: z.string().trim().optional(),
  })
  .superRefine((val, ctx) => {
    if (val.action === "query" && !val.message) {
      ctx.addIssue({
        code: "custom",
        path: ["message"],
        message: "Query message is required.",
      });
    }
    if (val.action === "reject" && !val.reason) {
      ctx.addIssue({
        code: "custom",
        path: ["reason"],
        message: "Rejection reason is required.",
      });
    }
  });

export const customerClaimReplySchema = z
  .object({
    claimId: z.coerce.number().int().positive("claimId is required."),
    action: z.literal("reply_query"),
    message: z.string().trim().optional().default(""),
    documentIds: z.array(z.coerce.number().int().positive()).optional().default([]),
  })
  .superRefine((val, ctx) => {
    if (!val.message && val.documentIds.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["message"],
        message: "Please enter a reply message or attach at least one document.",
      });
    }
  });
