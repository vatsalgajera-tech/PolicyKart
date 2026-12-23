"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { normalizeCategoryType } from "@/lib/eligibility";
import Pagination, { usePagination } from "@/components/ui/Pagination";

function formatDateOnly(val) {
  if (!val) return "—";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toISOString().slice(0, 10);
}

function formatDateTime(val) {
  if (!val) return "—";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toISOString().slice(0, 16).replace("T", " ");
}

const CLAIM_STATUS_META = {
  draft: { label: "Saved Draft", cls: "bg-[#f1f5f9] text-[#334155] border border-[#cbd5e1]" },
  submitted: { label: "Claim Submitted", cls: "bg-[#ede9fe] text-[#5b21b6] border border-[#ddd6fe]" },
  pending: { label: "Pending Review", cls: "bg-[#fee2e2] text-[#b91c1c] border border-[#fecaca]" },
  query: { label: "Query Raised", cls: "bg-[#fef3c7] text-[#92400e] border border-[#fde68a]" },
  under_investigation: { label: "Under Investigation", cls: "bg-[#fef3c7] text-[#92400e] border border-[#fde68a]" },
  approved: { label: "Approved", cls: "bg-[#d1fae5] text-[#065f46] border border-[#a7f3d0]" },
  rejected: { label: "Rejected", cls: "bg-[#fee2e2] text-[#991b1b] border border-[#fecaca]" },
  settled: { label: "Settled", cls: "bg-[#d1fae5] text-[#065f46] border border-[#a7f3d0]" },
};

function CustomerClaimsContent() {
  const searchParams = useSearchParams();
  const applyPolicyParam = searchParams.get("applyPolicy");

  const [customerName, setCustomerName] = useState("");
  const [activePolicies, setActivePolicies] = useState([]);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [trackClaim, setTrackClaim] = useState(null);

  const [form, setForm] = useState({
    applicationId: "",
    incidentDate: new Date().toISOString().slice(0, 10),
    claimAmount: "",
    claimantName: "",
    relationship: "Self",
    incidentPlace: "",
    claimType: "Own Damage",
    vehicleRegNo: "",
    driverDl: "",
    garageOrFir: "",
    hospitalName: "",
    admissionType: "Cashless",
    description: "",
    settlementMode: "Bank Account (NEFT/IMPS)",
    bankAccount: "",
    ifscCode: "",
    declare: false,
  });
  const [uploadedDocs, setUploadedDocs] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [replyText, setReplyText] = useState("");
  const [replying, setReplying] = useState(false);
  const [replyDocType, setReplyDocType] = useState("Claim Query Supporting Document");
  const [replyDocs, setReplyDocs] = useState([]);
  const [replyUploading, setReplyUploading] = useState(false);
  const [replyError, setReplyError] = useState("");

  async function handleReplyFileUpload(e) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setReplyUploading(true);
    setReplyError("");
    try {
      const label = replyDocType.trim() || "Claim Query Supporting Document";
      for (const f of files) {
        const fd = new FormData();
        fd.append("file", f);
        fd.append("documentType", label);
        const res = await fetch("/api/v1/public/upload", { method: "POST", body: fd });
        const data = await res.json();
        if (res.ok && data.documentId) {
          setReplyDocs((prev) => [
            ...prev,
            {
              id: data.documentId,
              file_name: data.fileName || f.name,
              document_type: label,
              file_path: data.filePath,
            },
          ]);
        } else {
          setReplyError(data.message || "Failed to upload document.");
        }
      }
    } catch {
      setReplyError("Failed to upload document. Please try again.");
    } finally {
      setReplyUploading(false);
      e.target.value = "";
    }
  }

  async function handleReplyQuery(e) {
    e.preventDefault();
    if (!trackClaim) return;
    if (!replyText.trim() && replyDocs.length === 0) {
      setReplyError("Please enter a reply message or attach at least one document.");
      return;
    }
    setReplying(true);
    setReplyError("");
    try {
      const res = await fetch("/api/v1/customer/claims", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reply_query",
          claimId: trackClaim.id,
          message: replyText.trim(),
          documentIds: replyDocs.map((d) => d.id),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReplyError(data.message || "Failed to send reply.");
        return;
      }
      setReplyText("");
      setReplyDocs([]);
      await loadClaims();
      setTrackClaim(null);
    } catch {
      setReplyError("Failed to send reply. Please try again.");
    } finally {
      setReplying(false);
    }
  }

  async function loadClaims() {
    try {
      const res = await fetch("/api/v1/customer/claims");
      const d = await res.json();
      if (d.customerName) setCustomerName(d.customerName);
      if (Array.isArray(d.activePolicies)) setActivePolicies(d.activePolicies);
      if (Array.isArray(d.claims)) setClaims(d.claims);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/v1/customer/claims")
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        if (d.customerName) setCustomerName(d.customerName);
        const pols = Array.isArray(d.activePolicies) ? d.activePolicies : [];
        setActivePolicies(pols);
        if (Array.isArray(d.claims)) setClaims(d.claims);

        const targetPol =
          (applyPolicyParam &&
            pols.find(
              (p) =>
                String(p.application_id) === String(applyPolicyParam) &&
                !(Array.isArray(d.claims) ? d.claims : []).some(
                  (c) => Number(c.application_id) === Number(p.application_id)
                )
            )) ||
          pols.find(
            (p) =>
              !(Array.isArray(d.claims) ? d.claims : []).some(
                (c) => Number(c.application_id) === Number(p.application_id)
              )
          );
        if (targetPol) {
          setForm((prev) => ({
            ...prev,
            applicationId: String(targetPol.application_id),
            claimantName: d.customerName || "",
          }));
        }
        if (applyPolicyParam && targetPol) {
          setModalOpen(true);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applyPolicyParam]);

  const claimablePolicies = useMemo(
    () =>
      activePolicies.filter(
        (p) => !claims.some((c) => Number(c.application_id) === Number(p.application_id))
      ),
    [activePolicies, claims]
  );

  const selectedPolicy = useMemo(
    () => claimablePolicies.find((p) => String(p.application_id) === String(form.applicationId)) || null,
    [claimablePolicies, form.applicationId]
  );

  const selectedCategory = normalizeCategoryType(selectedPolicy?.category_name);

  const { pagedItems: pagedClaims, paginationProps } = usePagination(claims);

  async function handleFileUpload(e) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploading(true);
    try {
      const added = [];
      for (const file of files) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("documentType", `${selectedCategory} Claim Document`);
        const res = await fetch("/api/v1/public/upload", { method: "POST", body: fd });
        const data = await res.json();
        if (res.ok && data.documentId) {
          added.push(data);
        }
      }
      setUploadedDocs((prev) => [...prev, ...added]);
    } finally {
      setUploading(false);
    }
  }

  async function submitClaim(isDraft) {
    setError("");
    if (!form.applicationId || !form.incidentDate || !form.claimAmount || !form.description.trim()) {
      setError("Please fill all required fields (Policy, Incident Date, Claim Amount, Description).");
      return;
    }
    if (!isDraft && uploadedDocs.length === 0) {
      setError("Please upload at least one supporting document before submitting.");
      return;
    }
    if (!isDraft && !form.declare) {
      setError("Please accept the declaration before submitting.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/v1/customer/claims", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          applicationId: Number(form.applicationId),
          incidentDate: form.incidentDate,
          claimAmount: Number(form.claimAmount),
          claimType: form.claimType,
          description: form.description.trim(),
          isDraft,
          documentIds: uploadedDocs.map((d) => d.documentId),
          details: {
            claimantName: form.claimantName,
            relationship: form.relationship,
            incidentPlace: form.incidentPlace,
            vehicleRegNo: form.vehicleRegNo,
            driverDl: form.driverDl,
            garageOrFir: form.garageOrFir,
            hospitalName: form.hospitalName,
            admissionType: form.admissionType,
            settlementMode: form.settlementMode,
            bankAccount: form.bankAccount,
            ifscCode: form.ifscCode,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Failed to submit claim.");
        return;
      }
      setModalOpen(false);
      setUploadedDocs([]);
      await loadClaims();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-[1520px] mx-auto space-y-5 flex-1 flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0f172a]">My Claims</h1>
          <p className="text-xs text-[#64748b] mt-1">
            Claimable Active Policies &amp; Submitted Claims
          </p>
        </div>
        <button
          type="button"
          disabled={claimablePolicies.length === 0}
          onClick={() => {
            setError("");
            setForm((prev) => ({
              ...prev,
              applicationId: String(claimablePolicies[0]?.application_id || ""),
              claimantName: prev.claimantName || customerName,
            }));
            setModalOpen(true);
          }}
          className="pk-btn pk-btn-primary px-4 py-2 text-xs w-fit cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {claimablePolicies.length === 0 && activePolicies.length > 0
            ? "Claim Submitted"
            : "Apply for Claim"}
        </button>
      </div>

      {/* Claimable Active Policies */}
      {activePolicies.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {activePolicies.map((p) => {
            const existingClaim = claims.find(
              (c) => Number(c.application_id) === Number(p.application_id) && c.status !== "rejected"
            );
            return (
              <div
                key={p.application_id}
                className={`rounded-[14px] border p-4 space-y-2 transition ${
                  existingClaim
                    ? "bg-[#f8fafc] border-dashed border-[#cbd5e1] opacity-75 select-none"
                    : "pk-card"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-mono text-xs font-bold ${existingClaim ? "text-[#94a3b8]" : "text-[#db2777]"}`}>
                    {p.policy_number}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#d1fae5] text-[#065f46] text-[10px] font-bold">
                    {normalizeCategoryType(p.category_name)}
                  </span>
                </div>
                <div className={`text-sm font-bold ${existingClaim ? "text-[#64748b]" : "text-[#0f172a]"}`}>
                  {p.policy_name}
                </div>
                <div className="text-xs text-[#64748b]">
                  Claimable Balance:{" "}
                  <strong className={existingClaim ? "text-[#64748b]" : "text-[#0f766e]"}>
                    ₹{Number(p.sum_insured || 0).toLocaleString("en-IN")}
                  </strong>
                </div>
                {existingClaim && (
                  <div className="inline-block px-2.5 py-1 rounded bg-[#fef3c7] border border-[#fde68a] text-[11px] font-semibold text-[#92400e]">
                    🔒 Claim Already Submitted (CLM-{existingClaim.id})
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Submitted Claims Table */}
      <div className="pk-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse pk-table">
            <thead>
              <tr>
                <th>Claim ID</th>
                <th>Policy No</th>
                <th>Incident Date</th>
                <th>Claimed</th>
                <th>Approved</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-[#64748b]">
                    Loading claims...
                  </td>
                </tr>
              ) : claims.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-[#64748b]">
                    No claims submitted yet.
                  </td>
                </tr>
              ) : (
                pagedClaims.map((c) => {
                  const st = CLAIM_STATUS_META[c.status] || CLAIM_STATUS_META.submitted;
                  return (
                    <tr key={c.id}>
                      <td className="font-bold text-[#0f172a] font-mono">CLM-{c.id}</td>
                      <td className="font-mono text-xs font-bold text-[#db2777]">
                        {c.policy_number}
                      </td>
                      <td className="text-xs text-[#334155]">
                        {formatDateOnly(c.incident_date)}
                      </td>
                      <td className="font-bold text-[#0f172a]">
                        ₹{Number(c.claim_amount || 0).toLocaleString("en-IN")}
                      </td>
                      <td className="font-bold text-[#059669]">
                        {Number(c.approved_amount || 0) > 0
                          ? `₹${Number(c.approved_amount).toLocaleString("en-IN")}`
                          : "—"}
                      </td>
                      <td>
                        <span className={`pk-badge ${st.cls}`}>{st.label}</span>
                      </td>
                      <td className="text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setTrackClaim(c);
                            setReplyText("");
                            setReplyDocType("Claim Query Supporting Document");
                            setReplyDocs([]);
                            setReplyError("");
                          }}
                          className={`pk-btn pk-btn-sm cursor-pointer ${
                            c.status === "query"
                              ? "border border-[#fde68a] bg-[#fffbeb] hover:bg-[#fef3c7] text-[#92400e]"
                              : "border border-[#99f6e4] bg-white hover:bg-[#f0fdfa] text-[#0f766e]"
                          }`}
                        >
                          {c.status === "query" ? "Reply Query" : "Track"}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination {...paginationProps} />

      {/* APPLY FOR INSURANCE CLAIM MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pk-modal-backdrop">
          <div className="bg-white w-full max-w-4xl pk-modal flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e2e8f0]">
              <h2 className="text-base font-bold text-[#0f172a]">Apply for Insurance Claim</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-[#64748b] hover:text-[#0f172a] text-xl leading-none cursor-pointer"
              >
                ×
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[#1e293b] mb-1">Select Active Policy *</label>
                  <select
                    className="pk-input w-full bg-white"
                    value={form.applicationId}
                    onChange={(e) => setForm({ ...form, applicationId: e.target.value })}
                  >
                    {claimablePolicies.map((p) => (
                      <option key={p.application_id} value={p.application_id}>
                        {p.policy_number} — {p.policy_name} (Bal: ₹
                        {Number(p.sum_insured || 0).toLocaleString("en-IN")})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#1e293b] mb-1">Incident Date *</label>
                  <input
                    type="date"
                    className="pk-input w-full"
                    value={form.incidentDate}
                    onChange={(e) => setForm({ ...form, incidentDate: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#1e293b] mb-1">Claim Amount (₹) *</label>
                  <input
                    type="number"
                    min={1}
                    className="pk-input w-full"
                    value={form.claimAmount}
                    onChange={(e) => setForm({ ...form, claimAmount: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold text-[#1e293b] mb-1">Claimant Name *</label>
                  <input
                    className="pk-input w-full"
                    value={form.claimantName}
                    onChange={(e) => setForm({ ...form, claimantName: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#1e293b] mb-1">Relationship to Policyholder *</label>
                  <select
                    className="pk-input w-full bg-white"
                    value={form.relationship}
                    onChange={(e) => setForm({ ...form, relationship: e.target.value })}
                  >
                    <option>Self</option><option>Spouse</option><option>Parent</option><option>Child</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#1e293b] mb-1">Incident Place / City *</label>
                  <input
                    className="pk-input w-full"
                    placeholder="e.g. Mumbai"
                    value={form.incidentPlace}
                    onChange={(e) => setForm({ ...form, incidentPlace: e.target.value })}
                  />
                </div>
              </div>

              {selectedCategory === "Vehicle" && (
                <div className="border border-[#e2e8f0] rounded-[10px] p-3.5 space-y-2.5 bg-[#f8fafc]/60">
                  <div className="font-bold text-[#0f766e]">🚗 Vehicle Claim Details</div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">Claim Type</label>
                      <select className="pk-input w-full bg-white" value={form.claimType} onChange={(e) => setForm({ ...form, claimType: e.target.value })}>
                        <option>Own Damage</option><option>Third-Party</option><option>Theft</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Vehicle Reg. Number *</label>
                      <input className="pk-input w-full bg-white" placeholder="e.g. MH12AB4521" value={form.vehicleRegNo} onChange={(e) => setForm({ ...form, vehicleRegNo: e.target.value })} />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Driver Name &amp; DL No *</label>
                      <input className="pk-input w-full bg-white" placeholder="Name / DL No" value={form.driverDl} onChange={(e) => setForm({ ...form, driverDl: e.target.value })} />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Preferred Garage / FIR No</label>
                      <input className="pk-input w-full bg-white" placeholder="Garage name / FIR if any" value={form.garageOrFir} onChange={(e) => setForm({ ...form, garageOrFir: e.target.value })} />
                    </div>
                  </div>
                </div>
              )}

              {selectedCategory === "Health" && (
                <div className="border border-[#e2e8f0] rounded-[10px] p-3.5 space-y-2.5 bg-[#f8fafc]/60">
                  <div className="font-bold text-[#0f766e]">🏥 Health Claim Details</div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-semibold mb-1">Claim Type</label>
                      <select className="pk-input w-full bg-white" value={form.claimType} onChange={(e) => setForm({ ...form, claimType: e.target.value })}>
                        <option>Cashless Hospitalization</option><option>Reimbursement</option><option>Daycare</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Hospital Name *</label>
                      <input className="pk-input w-full bg-white" value={form.hospitalName} onChange={(e) => setForm({ ...form, hospitalName: e.target.value })} />
                    </div>
                    <div>
                      <label className="block font-semibold mb-1">Admission Type</label>
                      <select className="pk-input w-full bg-white" value={form.admissionType} onChange={(e) => setForm({ ...form, admissionType: e.target.value })}>
                        <option>Cashless</option><option>Emergency</option><option>Planned</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="block font-semibold text-[#1e293b] mb-1">Incident Description *</label>
                <textarea
                  rows={2}
                  className="pk-input w-full"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block font-semibold mb-1">Settlement Mode</label>
                  <select className="pk-input w-full bg-white" value={form.settlementMode} onChange={(e) => setForm({ ...form, settlementMode: e.target.value })}>
                    <option>Bank Account (NEFT/IMPS)</option><option>Direct Garage / Hospital</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Bank Account Number</label>
                  <input className="pk-input w-full" placeholder="Account Number" value={form.bankAccount} onChange={(e) => setForm({ ...form, bankAccount: e.target.value })} />
                </div>
                <div>
                  <label className="block font-semibold mb-1">IFSC Code</label>
                  <input className="pk-input w-full uppercase" placeholder="e.g. HDFC0000123" value={form.ifscCode} onChange={(e) => setForm({ ...form, ifscCode: e.target.value })} />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#1e293b] mb-1">
                  Upload Supporting Documents (PDF/JPG/PNG) *
                </label>
                <input
                  type="file"
                  multiple
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleFileUpload}
                  className="block w-full text-xs text-[#475569] file:mr-3 file:py-1.5 file:px-3 file:rounded-[7px] file:border file:border-[#cbd5e1] file:text-xs file:font-semibold file:bg-[#f8fafc] border border-[#cbd5e1] rounded-[9px] p-1"
                />
                <div className="text-[11px] text-[#059669] mt-1">
                  {uploading
                    ? "Uploading..."
                    : uploadedDocs.length > 0
                      ? `Attached: ${uploadedDocs.map((d) => d.fileName).join(", ")}`
                      : "Accepted formats: PDF, JPG, PNG"}
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-[#334155] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.declare}
                  onChange={(e) => setForm({ ...form, declare: e.target.checked })}
                  className="accent-[#0f766e]"
                />
                <span>
                  I declare that the above claim details and uploaded documents are true and accurate.
                </span>
              </label>

              {error && (
                <div className="bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] rounded-[9px] px-3 py-2">
                  {error}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 px-6 py-3.5 border-t border-[#e2e8f0] bg-[#f8fafc]">
              <button
                type="button"
                disabled={saving}
                onClick={() => submitClaim(true)}
                className="pk-btn border border-[#cbd5e1] bg-white text-[#334155] px-4 py-2 text-xs cursor-pointer disabled:opacity-50"
              >
                Save Draft
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => submitClaim(false)}
                className="pk-btn pk-btn-primary px-5 py-2 text-xs cursor-pointer disabled:opacity-50"
              >
                {saving ? "Submitting..." : "Submit Claim"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TRACK CLAIM MODAL */}
      {trackClaim && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pk-modal-backdrop">
          <div className="bg-white w-full max-w-2xl pk-modal flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e2e8f0]">
              <h3 className="text-base font-bold text-[#0f172a]">
                Track Claim CLM-{trackClaim.id} ({trackClaim.policy_number})
              </h3>
              <button
                type="button"
                onClick={() => setTrackClaim(null)}
                className="text-[#64748b] hover:text-[#0f172a] text-xl leading-none cursor-pointer"
              >
                ×
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              <div>
                <h4 className="font-bold text-[#0f172a] mb-2">Timeline</h4>
                <div className="pk-timeline pl-4 space-y-3">
                  {trackClaim.timeline?.map((t) => (
                    <div key={t.id} className="relative">
                      <div className="pk-timeline-dot absolute -left-[23px] top-1" />
                      <div className="font-bold text-[#0f172a]">{t.remarks || t.event}</div>
                      <div className="text-[#64748b]">{formatDateOnly(t.created_at)}</div>
                    </div>
                  ))}
                </div>
              </div>
              {trackClaim.queries?.length > 0 && (
                <div className="border border-[#e2e8f0] rounded-[10px] p-4 space-y-2">
                  <h4 className="font-bold text-[#0f172a] text-sm">Query &amp; Clarification Tracking</h4>
                  <div className="space-y-2">
                    {trackClaim.queries.map((q) => (
                      <div key={q.id} className="border border-[#e2e8f0] rounded-[8px] p-2.5 bg-[#f8fafc] flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold mr-2 ${
                              q.sender_role === "agent"
                                ? "bg-[#fee2e2] text-[#b91c1c]"
                                : "bg-[#d1fae5] text-[#065f46]"
                            }`}
                          >
                            {q.sender_role === "agent" ? "Agent Query" : "Customer Reply"}
                          </span>
                          <span className="font-bold">{q.sender_name}:</span> {q.message}
                        </div>
                        <span className="text-[11px] text-[#64748b] shrink-0">{formatDateTime(q.created_at)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {trackClaim.status === "query" && (
                <form onSubmit={handleReplyQuery} className="border border-[#fde68a] bg-[#fffbeb] rounded-[10px] p-4 space-y-3">
                  <div className="font-bold text-[#92400e]">Agent Query — Reply &amp; Document Upload</div>
                  <textarea
                    rows={2}
                    className="pk-input w-full bg-white"
                    placeholder="Type your response to the advisor..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block font-semibold text-[#92400e] mb-1">
                        Document Label
                      </label>
                      <select
                        className="pk-input w-full bg-white"
                        value={replyDocType}
                        onChange={(e) => setReplyDocType(e.target.value)}
                      >
                        <option value="Claim Query Supporting Document">Claim Query Supporting Document</option>
                        <option value="Hospital / Medical Bill">Hospital / Medical Bill</option>
                        <option value="Discharge Summary">Discharge Summary</option>
                        <option value="FIR / Police Report">FIR / Police Report</option>
                        <option value="Repair Estimate">Repair Estimate</option>
                        <option value="PAN / ID Proof">PAN / ID Proof</option>
                        <option value="Bank Cancelled Cheque">Bank Cancelled Cheque</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-[#92400e] mb-1">
                        Attach Supporting Document(s) (PDF, JPG, PNG)
                      </label>
                      <input
                        type="file"
                        multiple
                        accept=".pdf,.jpg,.jpeg,.png"
                        onChange={handleReplyFileUpload}
                        className="pk-input w-full bg-white"
                      />
                    </div>
                  </div>
                  {replyUploading && (
                    <div className="text-[11px] text-[#0f766e] font-medium">Uploading document...</div>
                  )}
                  {replyDocs.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {replyDocs.map((d) => (
                        <span
                          key={d.id}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#ecfdf5] border border-[#a7f3d0] text-[#065f46] text-[11px] font-medium"
                        >
                          <span>
                            {d.document_type}: {d.file_name}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setReplyDocs((prev) => prev.filter((item) => item.id !== d.id))
                            }
                            className="text-[#065f46] hover:text-[#dc2626] font-bold cursor-pointer"
                            aria-label={`Remove ${d.file_name}`}
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                  {replyError && (
                    <div className="bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] rounded-[8px] px-3 py-1.5">
                      {replyError}
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={replying || replyUploading}
                    className="pk-btn pk-btn-sm pk-btn-primary cursor-pointer disabled:opacity-50"
                  >
                    {replying ? "Sending..." : "Submit Reply"}
                  </button>
                </form>
              )}

              {trackClaim.status === "rejected" && trackClaim.remarks && (
                <div className="border border-[#fecaca] bg-[#fef2f2] rounded-[10px] p-3.5 text-[#991b1b]">
                  <strong>Rejection Reason:</strong> {trackClaim.remarks}
                </div>
              )}

              <div>
                <h4 className="font-bold text-[#0f172a] text-sm mb-2">Uploaded Claim Documents</h4>
                {!trackClaim.documents?.length ? (
                  <p className="text-[#64748b]">No documents uploaded.</p>
                ) : (
                  <div className="space-y-2">
                    {trackClaim.documents.map((d) => {
                      const docUrl = d.file_path?.startsWith("/api/v1/documents/")
                        ? d.file_path
                        : `/api/v1/documents/${d.id}`;
                      const stCls =
                        d.status === "approved"
                          ? "bg-[#d1fae5] text-[#065f46] border border-[#a7f3d0]"
                          : d.status === "rejected"
                            ? "bg-[#fee2e2] text-[#991b1b] border border-[#fecaca]"
                            : "bg-[#fef3c7] text-[#92400e] border border-[#fde68a]";
                      return (
                        <div
                          key={d.id}
                          className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-[8px] border border-[#e2e8f0] bg-[#f8fafc]"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-[#0f172a]">{d.document_type}</span>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${stCls}`}>
                                {d.status === "approved" ? "Verified" : d.status}
                              </span>
                            </div>
                            <div className="text-[11px] text-[#64748b] truncate">
                              {d.file_name || "Document"}
                              {d.created_at ? ` • ${formatDateTime(d.created_at)}` : ""}
                            </div>
                          </div>
                          <a
                            href={docUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="pk-btn pk-btn-sm border border-[#cbd5e1] bg-white hover:bg-[#f0fdfa] text-[#0f766e]"
                          >
                            View / Download
                          </a>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
            <div className="flex justify-end px-6 py-3.5 border-t border-[#e2e8f0] bg-[#f8fafc]">
              <button
                type="button"
                onClick={() => setTrackClaim(null)}
                className="pk-btn bg-[#64748b] text-white px-4 py-2 text-xs cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CustomerClaimsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-xs text-[#64748b]">Loading claims...</div>}>
      <CustomerClaimsContent />
    </Suspense>
  );
}
