import { z } from "zod";

export const PAYMENT_FREQUENCIES = ["monthly", "quarterly", "half-yearly", "yearly", "single"];

export const saveProposalDraftSchema = z.object({
  action: z.literal("save_draft").optional().default("save_draft"),
  policyIds: z.array(z.coerce.number().int().positive()).min(1, "Please select at least one policy."),
  formData: z.record(z.string(), z.any()).optional().default({}),
  documents: z.array(z.any()).optional().default([]),
  paymentFrequency: z.enum(PAYMENT_FREQUENCIES).catch("yearly"),
  continueToStep3: z.boolean().optional().default(true),
});

export const agentApplicationDecisionSchema = z
  .object({
    applicationId: z.coerce.number().int().positive("applicationId is required."),
    action: z.enum(["approve", "query", "reject"], { error: "Invalid action." }),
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

export const customerApplicationPaySchema = z.object({
  action: z.literal("pay"),
  applicationId: z.coerce.number().int().positive("applicationId is required."),
  method: z.string().trim().optional().default("UPI"),
  outcome: z.enum(["success", "failure"]).optional().default("success"),
});

export const customerApplicationReplySchema = z
  .object({
    action: z.literal("reply_query"),
    applicationId: z.coerce.number().int().positive("applicationId is required."),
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

export const verifyDocumentSchema = z.object({
  documentId: z.coerce.number().int().positive("documentId is required."),
  status: z.enum(["approved", "rejected"], {
    error: "documentId and status ('approved' or 'rejected') are required.",
  }),
  remarks: z.string().trim().optional().default(""),
});
