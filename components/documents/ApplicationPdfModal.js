"use client";

import PrintFrame from "@/components/documents/PrintFrame";
import { getApplicationStatusMeta } from "@/lib/statuses";

function formatDateOnly(val) {
  if (!val) return "—";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export default function ApplicationPdfModal({ application, onClose }) {
  if (!application) return null;

  const appId = application.id || application.application_id;
  const f = application.form_data || {};
  const statusMeta = getApplicationStatusMeta(application.status);
  const premium = Number(application.premium_amount || 0);
  const tax = Number(application.tax_fee_amount || 0);
  const totalPayable = Number(application.payable_amount ?? premium + tax);
  const fullName =
    [f.title, f.firstName, f.lastName].filter(Boolean).join(" ") ||
    application.customer_name ||
    "—";

  return (
    <PrintFrame
      open={Boolean(application)}
      onClose={onClose}
      title={`Application Proposal PDF — APP-${appId}`}
      subtitle={`${application.policy_name || "Insurance Application"} • ${statusMeta.label}`}
      maxWidth="max-w-3xl"
    >
      <div className="h-2 bg-gradient-to-r from-[#0f172a] via-[#0f766e] to-[#0d9488]" />

      <div className="p-6 sm:p-8 space-y-6 text-xs text-[#0f172a]">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-[#e2e8f0] pb-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-[10px] bg-gradient-to-br from-[#0f766e] to-[#0d9488] flex items-center justify-center text-white shrink-0">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
              </svg>
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#0f766e]">
                PolicyKart Proposal Form
              </div>
              <h2 className="text-lg font-extrabold text-[#0f172a]">
                Submitted Application Summary
              </h2>
              <div className="text-[11px] text-[#64748b] mt-0.5">
                Generated on {formatDateOnly(application.created_at || new Date())}
              </div>
            </div>
          </div>

          <div className="sm:text-right space-y-1.5">
            <span className={`pk-badge ${statusMeta.cls}`}>{statusMeta.label}</span>
            <div className="font-mono font-bold text-sm text-[#0f172a]">APP-{appId}</div>
            {application.policy_number && (
              <div className="font-mono text-[11px] font-bold text-[#db2777]">
                {application.policy_number}
              </div>
            )}
          </div>
        </div>

        {/* Policy & Financial Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-[10px] bg-[#f8fafc] border border-[#e2e8f0] p-4">
          <div className="col-span-2 sm:col-span-1">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748b]">Selected Plan</div>
            <div className="font-bold text-[#0f172a] mt-0.5">{application.policy_name || "—"}</div>
            <div className="text-[11px] text-[#64748b]">
              {application.company_name || application.category_name || ""}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748b]">Sum Insured</div>
            <div className="font-extrabold text-sm text-[#0f172a] mt-0.5">
              ₹{Number(application.sum_insured || 0).toLocaleString("en-IN")}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748b]">Total Payable</div>
            <div className="font-extrabold text-sm text-[#0f766e] mt-0.5">
              ₹{totalPayable.toLocaleString("en-IN")}
            </div>
            <div className="text-[10px] text-[#64748b]">
              Prem ₹{premium.toLocaleString("en-IN")} + Tax ₹{tax.toLocaleString("en-IN")}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748b]">Term / Frequency</div>
            <div className="font-bold text-[#0f172a] mt-0.5 capitalize">
              {application.term_months || 12} Months • {application.payment_frequency || "Yearly"}
            </div>
          </div>
        </div>

        {/* 1. Personal Details */}
        <section className="space-y-3">
          <h4 className="font-bold text-[#0f766e] text-xs uppercase tracking-wider border-b border-[#e2e8f0] pb-1.5">
            1. Applicant Personal Details
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-3">
            <div>
              <div className="text-[#64748b]">Full Name</div>
              <div className="font-bold mt-0.5">{fullName}</div>
            </div>
            <div>
              <div className="text-[#64748b]">Father&apos;s / Spouse&apos;s Name</div>
              <div className="font-bold mt-0.5">{f.fatherOrSpouseName || "—"}</div>
            </div>
            <div>
              <div className="text-[#64748b]">Date of Birth</div>
              <div className="font-bold mt-0.5">{f.dob || "—"}</div>
            </div>
            <div>
              <div className="text-[#64748b]">Age / Gender</div>
              <div className="font-bold mt-0.5">{f.age || "—"} yrs / {f.gender || "—"}</div>
            </div>
            <div>
              <div className="text-[#64748b]">Customer ID</div>
              <div className="font-mono font-bold mt-0.5">{application.customer_code || "—"}</div>
            </div>
          </div>
        </section>

        {/* 2. Contact Details */}
        <section className="space-y-3">
          <h4 className="font-bold text-[#0f766e] text-xs uppercase tracking-wider border-b border-[#e2e8f0] pb-1.5">
            2. Contact &amp; Address Details
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-3">
            <div>
              <div className="text-[#64748b]">Mobile Number</div>
              <div className="font-bold mt-0.5">{f.mobile || application.customer_mobile || "—"}</div>
            </div>
            <div>
              <div className="text-[#64748b]">Email Address</div>
              <div className="font-bold mt-0.5 break-all">{f.email || application.customer_email || "—"}</div>
            </div>
            <div>
              <div className="text-[#64748b]">PIN Code</div>
              <div className="font-bold mt-0.5 font-mono">{f.pinCode || "—"}</div>
            </div>
            <div className="col-span-2">
              <div className="text-[#64748b]">Residential Address</div>
              <div className="font-bold mt-0.5">{f.address || "—"}</div>
            </div>
            <div>
              <div className="text-[#64748b]">City / State</div>
              <div className="font-bold mt-0.5">
                {[f.city, f.state].filter(Boolean).join(", ") || "—"}
              </div>
            </div>
          </div>
        </section>

        {/* 3. KYC, Occupation & Nominee */}
        <section className="space-y-3">
          <h4 className="font-bold text-[#0f766e] text-xs uppercase tracking-wider border-b border-[#e2e8f0] pb-1.5">
            3. KYC, Occupation &amp; Nominee Details
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-3">
            <div>
              <div className="text-[#64748b]">PAN Number</div>
              <div className="font-mono font-bold mt-0.5">{f.pan || "—"}</div>
            </div>
            <div>
              <div className="text-[#64748b]">Aadhaar Number</div>
              <div className="font-mono font-bold mt-0.5">{f.aadhaar || "—"}</div>
            </div>
            <div>
              <div className="text-[#64748b]">ID Proof Type</div>
              <div className="font-bold mt-0.5">{f.idProofType || "—"}</div>
            </div>
            <div>
              <div className="text-[#64748b]">Occupation / Employer</div>
              <div className="font-bold mt-0.5">
                {f.occupationType || "—"} {f.employerName ? `(${f.employerName})` : ""}
              </div>
            </div>
            <div>
              <div className="text-[#64748b]">Annual Income</div>
              <div className="font-bold mt-0.5">
                {f.annualIncome ? `₹${Number(f.annualIncome).toLocaleString("en-IN")}` : "—"}
              </div>
            </div>
            <div>
              <div className="text-[#64748b]">Nominee</div>
              <div className="font-bold mt-0.5">
                {f.nomineeName || "—"} {f.nomineeRelation ? `(${f.nomineeRelation})` : ""}
              </div>
            </div>
          </div>
        </section>

        {/* Declaration Footer */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-dashed border-[#cbd5e1] pt-4 text-[11px] text-[#64748b]">
          <div>
            Digital consent recorded by applicant. Advisor: <strong className="text-[#0f172a]">{application.agent_name || "—"}</strong>
          </div>
          <div className="sm:text-right shrink-0">
            <div className="font-bold text-[#0f172a]">PolicyKart Digital Proposal</div>
            <div>APP-{appId}</div>
          </div>
        </div>
      </div>
    </PrintFrame>
  );
}
