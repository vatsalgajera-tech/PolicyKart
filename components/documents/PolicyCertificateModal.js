"use client";

import PrintFrame from "@/components/documents/PrintFrame";

function formatDateOnly(val) {
  if (!val) return "—";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function getValidityEnd(validFrom, termMonths) {
  if (!validFrom) return "—";
  const d = new Date(validFrom);
  if (Number.isNaN(d.getTime())) return "—";
  d.setMonth(d.getMonth() + Number(termMonths || 12));
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export default function PolicyCertificateModal({ policy, onClose }) {
  if (!policy) return null;

  const uin = policy.uin || policy.policy_uin || "—";
  const startRaw = policy.valid_from || policy.approved_at;
  const startDate = formatDateOnly(startRaw);
  const endDate = getValidityEnd(startRaw, policy.term_months);
  const premium = Number(policy.premium_amount || 0);
  const tax = Number(policy.tax_fee_amount || 0);
  const totalPaid = premium + tax;
  const form = policy.form_data || {};

  return (
    <PrintFrame
      open={Boolean(policy)}
      onClose={onClose}
      title={`Policy Certificate — ${policy.policy_number || `APP-${policy.application_id}`}`}
      subtitle="Official digital certificate of insurance"
      maxWidth="max-w-3xl"
    >
      <div className="p-2 sm:p-3 bg-gradient-to-br from-[#0f766e]/10 via-white to-[#0ea5e9]/10">
        <div className="bg-white border-2 border-[#0f766e]/30 rounded-[10px] p-6 sm:p-8 space-y-6 text-xs text-[#0f172a]">
          {/* Header Crest */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#e2e8f0] pb-5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-[12px] bg-gradient-to-br from-[#0f766e] to-[#0d9488] flex items-center justify-center text-white shadow-sm shrink-0">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
                </svg>
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#0f766e]">
                  PolicyKart Digital Issuance
                </div>
                <h2 className="text-xl font-extrabold text-[#0f172a] tracking-tight">
                  Certificate of Insurance
                </h2>
              </div>
            </div>

            <div className="sm:text-right space-y-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#d1fae5] text-[#065f46] border border-[#a7f3d0] text-[11px] font-bold uppercase">
                ✓ Active &amp; Issued
              </span>
              <div className="text-[11px] text-[#64748b]">
                Issued On: {formatDateOnly(policy.approved_at || policy.valid_from)}
              </div>
            </div>
          </div>

          {/* Highlighted Policy Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-[10px] bg-[#f0fdfa] border border-[#99f6e4] p-4">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#0f766e]">
                Policy Number
              </div>
              <div className="font-mono text-sm font-extrabold text-[#db2777] mt-0.5">
                {policy.policy_number || "—"}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#0f766e]">
                Application ID
              </div>
              <div className="font-mono text-sm font-bold text-[#0f172a] mt-0.5">
                APP-{policy.application_id}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#0f766e]">
                Coverage Period
              </div>
              <div className="text-xs font-bold text-[#0f172a] mt-1">
                {startDate} — {endDate}
              </div>
            </div>
          </div>

          {/* Policyholder & Plan Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-[10px] border border-[#e2e8f0] p-4 space-y-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748b] border-b border-[#f1f5f9] pb-1.5">
                Policyholder &amp; Advisor
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#64748b]">Insured Name</span>
                <strong className="text-right">{policy.customer_name || "—"}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#64748b]">Customer Code</span>
                <strong className="font-mono">{policy.customer_code || "—"}</strong>
              </div>
              {(form.nomineeName || form.nomineeRelation) && (
                <div className="flex justify-between gap-2">
                  <span className="text-[#64748b]">Nominee</span>
                  <strong className="text-right">
                    {form.nomineeName || "—"} ({form.nomineeRelation || "—"})
                  </strong>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <span className="text-[#64748b]">Servicing Advisor</span>
                <strong className="text-right">
                  {policy.agent_name || "—"}
                  {policy.agent_mobile ? ` (${policy.agent_mobile})` : ""}
                </strong>
              </div>
            </div>

            <div className="rounded-[10px] border border-[#e2e8f0] p-4 space-y-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748b] border-b border-[#f1f5f9] pb-1.5">
                Plan &amp; Schedule
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#64748b]">Plan Name</span>
                <strong className="text-right">{policy.policy_name || "—"}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#64748b]">UIN</span>
                <strong className="font-mono">{uin}</strong>
              </div>
              {policy.company_name && (
                <div className="flex justify-between gap-2">
                  <span className="text-[#64748b]">Insurer</span>
                  <strong className="text-right">{policy.company_name}</strong>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <span className="text-[#64748b]">Category / Term</span>
                <strong className="text-right">
                  {policy.category_name || "Insurance"} • {policy.term_months || 12} Months
                </strong>
              </div>
            </div>
          </div>

          {/* Financial Schedule */}
          <div className="rounded-[10px] border border-[#e2e8f0] overflow-hidden">
            <div className="bg-[#f8fafc] px-4 py-2 border-b border-[#e2e8f0] text-[10px] font-bold uppercase tracking-wider text-[#475569]">
              Financial &amp; Coverage Schedule
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#e2e8f0]">
              <div className="p-3.5">
                <div className="text-[11px] text-[#64748b]">Sum Insured</div>
                <div className="text-sm font-extrabold text-[#0f172a] mt-0.5">
                  ₹{Number(policy.sum_insured || 0).toLocaleString("en-IN")}
                </div>
              </div>
              <div className="p-3.5">
                <div className="text-[11px] text-[#64748b]">Base Premium</div>
                <div className="text-sm font-bold text-[#0f172a] mt-0.5">
                  ₹{premium.toLocaleString("en-IN")}
                </div>
              </div>
              <div className="p-3.5">
                <div className="text-[11px] text-[#64748b]">Taxes &amp; GST</div>
                <div className="text-sm font-bold text-[#0f172a] mt-0.5">
                  ₹{tax.toLocaleString("en-IN")}
                </div>
              </div>
              <div className="p-3.5 bg-[#f0fdfa]">
                <div className="text-[11px] font-semibold text-[#0f766e]">Total Paid</div>
                <div className="text-sm font-extrabold text-[#0f766e] mt-0.5">
                  ₹{totalPaid.toLocaleString("en-IN")}
                </div>
              </div>
            </div>
          </div>

          {/* Digital Signatory */}
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-t border-dashed border-[#cbd5e1] pt-4 text-[11px] text-[#64748b]">
            <p className="max-w-md leading-relaxed">
              This digital certificate confirms active coverage subject to standard policy terms, conditions, and exclusions. Free-look period: {policy.free_look_days || 15} days from issuance.
            </p>
            <div className="sm:text-right shrink-0">
              <div className="font-bold text-[#0f172a]">Authorized Digital Signatory</div>
              <div className="text-[#0f766e] font-semibold">PolicyKart Underwriting &amp; Issuance</div>
            </div>
          </div>
        </div>
      </div>
    </PrintFrame>
  );
}
