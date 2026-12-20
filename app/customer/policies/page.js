"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { normalizeCategoryType } from "@/lib/eligibility";

function formatDateOnly(val) {
  if (!val) return "—";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toISOString().slice(0, 10);
}

function getValidityEnd(validFrom, termMonths) {
  if (!validFrom) return "—";
  const d = new Date(validFrom);
  if (Number.isNaN(d.getTime())) return "—";
  d.setMonth(d.getMonth() + Number(termMonths || 12));
  return d.toISOString().slice(0, 10);
}

function splitLines(text) {
  if (!text) return [];
  if (text.includes("\n")) return text.split("\n").map((s) => s.trim()).filter(Boolean);
  return text.split(/;\s+|\.\s+/).map((s) => s.trim().replace(/\.$/, "")).filter(Boolean);
}

export default function CustomerPoliciesPage() {
  const [activePolicies, setActivePolicies] = useState([]);
  const [loading, setLoading] = useState(true);

  const [detailPol, setDetailPol] = useState(null);
  const [detailTab, setDetailTab] = useState("Overview");
  const [certPol, setCertPol] = useState(null);

  useEffect(() => {
    let active = true;
    fetch("/api/v1/customer/policies")
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        if (Array.isArray(d.activePolicies)) setActivePolicies(d.activePolicies);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="max-w-[1520px] mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#0f172a]">My Policies</h1>
        <p className="text-xs text-[#64748b] mt-1">
          View your active insurance policies, coverage details, and policy certificates.
        </p>
      </div>

      {loading ? (
        <div className="pk-card p-8 text-center text-xs text-[#64748b]">Loading policies...</div>
      ) : activePolicies.length === 0 ? (
        <div className="pk-card p-8 text-center text-xs text-[#64748b]">
          No active policies issued yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {activePolicies.map((p) => {
              const cat = normalizeCategoryType(p.category_name);
              const validityEnd = getValidityEnd(p.valid_from || p.approved_at, p.term_months);
              return (
                <div key={p.application_id} className="pk-card p-5 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-block px-2.5 py-0.5 rounded bg-[#d1fae5] text-[#065f46] text-[11px] font-bold">
                        {cat}
                      </span>
                      <h2 className="text-base font-bold text-[#0f172a] mt-2">{p.policy_name}</h2>
                      <p className="text-xs text-[#64748b] mt-0.5">
                        Application: <strong className="text-[#334155]">APP-{p.application_id}</strong> • Advisor:{" "}
                        <strong className="text-[#334155]">{p.agent_name}</strong>
                      </p>
                    </div>
                    <span className="font-mono text-xs font-bold text-[#db2777]">
                      {p.policy_number}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-3 bg-[#f8fafc] border border-[#f1f5f9] rounded-[10px] p-3.5 text-xs">
                    <div>
                      <div className="text-[#64748b]">Coverage</div>
                      <div className="font-bold text-[#0f172a] mt-0.5">
                        ₹{Number(p.sum_insured || 0).toLocaleString("en-IN")}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#64748b]">Annual Premium</div>
                      <div className="font-bold text-[#0f172a] mt-0.5">
                        ₹{Number(p.premium_amount || 0).toLocaleString("en-IN")}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#64748b]">Validity</div>
                      <div className="font-bold text-[#0f172a] mt-0.5">{validityEnd}</div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setDetailTab("Overview");
                          setDetailPol(p);
                        }}
                        className="pk-btn pk-btn-sm border border-[#99f6e4] bg-white hover:bg-[#f0fdfa] text-[#0f766e] cursor-pointer"
                      >
                        View Details
                      </button>
                      <button
                        type="button"
                        onClick={() => setCertPol(p)}
                        className="pk-btn pk-btn-sm border border-[#cbd5e1] bg-white hover:bg-[#f8fafc] text-[#334155] cursor-pointer"
                      >
                        📄 Policy PDF
                      </button>
                    </div>
                    {p.claim_id ? (
                      <Link
                        href="/customer/claims"
                        className="pk-btn pk-btn-sm border border-[#fde68a] bg-[#fffbeb] text-[#92400e]"
                      >
                        🔒 Claim Submitted (CLM-{p.claim_id})
                      </Link>
                    ) : (
                      <Link
                        href={`/customer/claims?applyPolicy=${p.application_id}`}
                        className="pk-btn pk-btn-sm pk-btn-warning"
                      >
                        Raise Claim
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
        </div>
      )}

      {/* POLICY DETAILS MODAL */}
      {detailPol && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pk-modal-backdrop">
          <div className="bg-white w-full max-w-3xl pk-modal flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e2e8f0]">
              <h3 className="text-base font-bold text-[#0f172a]">
                Policy Details — {detailPol.policy_number}
              </h3>
              <button
                type="button"
                onClick={() => setDetailPol(null)}
                className="text-[#64748b] hover:text-[#0f172a] text-xl leading-none cursor-pointer"
              >
                ×
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="rounded-[12px] border border-[#ccfbf1] bg-[#f0fdfa]/50 p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <span className="px-2 py-0.5 rounded bg-[#d1fae5] text-[#065f46] text-[10px] font-bold">
                        {normalizeCategoryType(detailPol.category_name)}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-white border border-[#e2e8f0] text-[10px] font-mono text-[#334155]">
                        UIN: {detailPol.uin}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-white border border-[#e2e8f0] text-[10px] text-[#334155]">
                        {detailPol.product_details?.coverType || "Individual"}
                      </span>
                    </div>
                    <h4 className="text-base font-bold text-[#0f172a]">{detailPol.policy_name}</h4>
                    <p className="text-[#64748b]">
                      {detailPol.company_name} • Claim Settlement Ratio:{" "}
                      <strong className="text-[#0f766e]">
                        {detailPol.product_details?.csr || "98.5%"}
                      </strong>
                    </p>
                  </div>
                  <div className="bg-white border border-[#e2e8f0] rounded-[10px] px-4 py-2 text-right">
                    <div className="text-[11px] text-[#64748b]">Sum Insured</div>
                    <div className="text-base font-extrabold text-[#0f766e]">
                      ₹{Number(detailPol.sum_insured || 0).toLocaleString("en-IN")}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="bg-white border border-[#e2e8f0] rounded-[8px] p-2.5">
                    <div className="text-[11px] text-[#64748b]">Premium</div>
                    <div className="font-bold text-[#0f172a]">
                      ₹{Number(detailPol.premium_amount || 0).toLocaleString("en-IN")}/yr
                    </div>
                  </div>
                  <div className="bg-white border border-[#e2e8f0] rounded-[8px] p-2.5">
                    <div className="text-[11px] text-[#64748b]">Policy Term</div>
                    <div className="font-bold text-[#0f172a]">
                      {Math.round(Number(detailPol.term_months || 12) / 12)} Year
                    </div>
                  </div>
                  <div className="bg-white border border-[#e2e8f0] rounded-[8px] p-2.5">
                    <div className="text-[11px] text-[#64748b]">Frequency</div>
                    <div className="font-bold text-[#0f172a] capitalize">
                      {detailPol.payment_frequency || "Yearly"}
                    </div>
                  </div>
                  <div className="bg-white border border-[#e2e8f0] rounded-[8px] p-2.5">
                    <div className="text-[11px] text-[#64748b]">Free-Look</div>
                    <div className="font-bold text-[#0f172a]">
                      {detailPol.free_look_days || 15} Days
                    </div>
                  </div>
                </div>
              </div>

              {/* Tabs */}
              <div className="flex flex-wrap items-center gap-2">
                {["Overview", "Benefits", "Eligibility", "Exclusions", "Claims"].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setDetailTab(t)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                      detailTab === t
                        ? "bg-[#0f766e] text-white"
                        : "bg-[#f8fafc] text-[#475569] hover:bg-[#f1f5f9]"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              {detailTab === "Overview" && (
                <div className="space-y-3">
                  <div className="border border-[#e2e8f0] rounded-[10px] p-4">
                    <div className="font-bold text-[#0f172a] mb-1.5">Plan Highlights</div>
                    <div className="text-[#334155]">
                      ✓ {detailPol.product_details?.summary || detailPol.terms}
                    </div>
                  </div>
                  <div className="border border-[#e2e8f0] rounded-[10px] p-4 space-y-1.5 text-[#334155]">
                    <div className="font-bold text-[#0f766e] mb-1">Before You Buy Checklist</div>
                    <div>
                      <strong>1. Who can buy:</strong> Age {detailPol.eligibility_rules?.minAge ?? 18}–
                      {detailPol.eligibility_rules?.maxAge ?? 65} yrs, Min Income ₹
                      {Number(detailPol.eligibility_rules?.minIncome || 0).toLocaleString("en-IN")}
                    </div>
                    <div>
                      <strong>2. What is covered:</strong> ₹
                      {Number(detailPol.sum_insured || 0).toLocaleString("en-IN")} (
                      {detailPol.product_details?.coverType || "Individual"})
                    </div>
                    <div>
                      <strong>3. What is not covered:</strong> See Exclusions tab &amp; waiting periods
                    </div>
                    <div>
                      <strong>4. How much &amp; how long:</strong> ₹
                      {Number(detailPol.premium_amount || 0).toLocaleString("en-IN")} (
                      {detailPol.payment_frequency || "Yearly"}) +{" "}
                      {detailPol.product_details?.gstPercent ?? 18}% GST
                    </div>
                    <div>
                      <strong>5. Free-look period:</strong> {detailPol.free_look_days || 15} Days to cancel after buying
                    </div>
                  </div>
                </div>
              )}

              {detailTab === "Benefits" && (
                <div className="border border-[#e2e8f0] rounded-[10px] p-4 space-y-1.5">
                  {splitLines(detailPol.benefits).map((b, i) => (
                    <div key={i} className="text-[#334155]">✓ {b}</div>
                  ))}
                </div>
              )}

              {detailTab === "Eligibility" && (
                <div className="border border-[#e2e8f0] rounded-[10px] p-4 space-y-1.5 text-[#334155]">
                  {Object.entries(detailPol.eligibility_rules || {}).map(([k, v]) => (
                    <div key={k}>
                      <strong>{k}:</strong> {String(v)}
                    </div>
                  ))}
                </div>
              )}

              {detailTab === "Exclusions" && (
                <div className="border border-[#e2e8f0] rounded-[10px] p-4 space-y-1.5">
                  {splitLines(detailPol.exclusions).map((ex, i) => (
                    <div key={i} className="text-[#475569]">• {ex}</div>
                  ))}
                </div>
              )}

              {detailTab === "Claims" && (
                <div className="border border-[#e2e8f0] rounded-[10px] p-4 text-[#334155]">
                  {detailPol.product_details?.claimProcess ||
                    "Submit claim documents online via Customer Portal for cashless or reimbursement settlement."}
                </div>
              )}
            </div>

            <div className="flex justify-end px-6 py-3.5 border-t border-[#e2e8f0] bg-[#f8fafc]">
              <button
                type="button"
                onClick={() => setDetailPol(null)}
                className="pk-btn bg-[#64748b] hover:bg-[#475569] text-white px-4 py-2 text-xs cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* POLICY CERTIFICATE PDF MODAL */}
      {certPol && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pk-modal-backdrop">
          <div className="bg-white w-full max-w-2xl pk-modal overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e2e8f0] pk-no-print">
              <div className="flex items-center gap-2 text-base font-bold text-[#0f172a]">
                <span className="text-[#dc2626]">📄</span>
                <span>Policy Certificate — {certPol.policy_number}</span>
              </div>
              <button
                type="button"
                onClick={() => setCertPol(null)}
                className="text-[#64748b] hover:text-[#0f172a] text-xl leading-none cursor-pointer"
              >
                ×
              </button>
            </div>

            <div className="p-6">
              <div className="border border-[#e2e8f0] rounded-[12px] p-6 space-y-3 text-xs">
                <h3 className="text-lg font-extrabold text-[#15803d] border-b border-[#e2e8f0] pb-2">
                  PolicyKart Policy Certificate
                </h3>
                <div><strong>Policy Number:</strong> {certPol.policy_number}</div>
                <div><strong>Application ID:</strong> APP-{certPol.application_id}</div>
                <div><strong>Insured:</strong> {certPol.customer_name} ({certPol.customer_code})</div>
                <div><strong>Plan:</strong> {certPol.policy_name} (UIN: {certPol.uin})</div>
                <div><strong>Sum Insured:</strong> ₹{Number(certPol.sum_insured || 0).toLocaleString("en-IN")}</div>
                <div>
                  <strong>Validity:</strong> {formatDateOnly(certPol.valid_from || certPol.approved_at)} to{" "}
                  {getValidityEnd(certPol.valid_from || certPol.approved_at, certPol.term_months)}
                </div>
                <div>
                  <strong>Application Total Paid:</strong> ₹
                  {(Number(certPol.premium_amount || 0) + Number(certPol.tax_fee_amount || 0)).toLocaleString("en-IN")}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 px-6 py-3.5 border-t border-[#e2e8f0] bg-[#f8fafc] pk-no-print">
              <button
                type="button"
                onClick={() => setCertPol(null)}
                className="pk-btn border border-[#cbd5e1] bg-white text-[#334155] px-4 py-2 text-xs cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="pk-btn pk-btn-primary px-4 py-2 text-xs cursor-pointer"
              >
                🖨 Print / Save PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
