/**
 * Shared status labels and badge styles across PolicyKart
 * Keeps status terminology consistent and concise across Agent, Customer, and Admin views.
 */

export const CUSTOMER_STATUS_META = {
  "New Customer": "bg-[#f0fdfa] text-[#0f766e] border border-[#ccfbf1]",
  "Link Sent": "bg-[#e0f2fe] text-[#0369a1] border border-[#bae6fd]",
  "Link Opened": "bg-[#ede9fe] text-[#6d28d9] border border-[#ddd6fe]",
  "Link Expired": "bg-[#f1f5f9] text-[#475569] border border-[#cbd5e1]",
  "Policies Applied": "bg-[#ede9fe] text-[#5b21b6] border border-[#ddd6fe]",
  "Active Policyholder": "bg-[#d1fae5] text-[#065f46] border border-[#a7f3d0]",
};

export const APPLICATION_STATUS_META = {
  draft: {
    label: "Saved Draft",
    cls: "bg-[#f1f5f9] text-[#334155] border border-[#cbd5e1]",
  },
  pending: {
    label: "Pending Review",
    cls: "bg-[#fee2e2] text-[#b91c1c] border border-[#fecaca]",
  },
  query: {
    label: "Query Raised",
    cls: "bg-[#fef3c7] text-[#92400e] border border-[#fde68a]",
  },
  approved: {
    label: "Approved",
    cls: "bg-[#d1fae5] text-[#065f46] border border-[#a7f3d0]",
  },
  rejected: {
    label: "Rejected",
    cls: "bg-[#fee2e2] text-[#991b1b] border border-[#fecaca]",
  },
};

export function getApplicationStatusMeta(status) {
  return (
    APPLICATION_STATUS_META[String(status || "draft").toLowerCase()] ||
    APPLICATION_STATUS_META.draft
  );
}
