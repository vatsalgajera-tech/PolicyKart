"use client";

import { useEffect, useMemo, useState } from "react";
import { normalizeCategoryType } from "@/lib/eligibility";
import ConfirmModal from "@/components/ui/ConfirmModal";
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

function getFileName(path) {
  if (!path) return "Document";
  const parts = String(path).split("/");
  return parts[parts.length - 1] || path;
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

export default function AgentClaimsPage() {
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");
  const [search, setSearch] = useState("");

  const [selected, setSelected] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [docBusyId, setDocBusyId] = useState(null);

  const [assessed, setAssessed] = useState("");
  const [depreciation, setDepreciation] = useState("0");
  const [deductible, setDeductible] = useState("1000");
  const [deductionReason, setDeductionReason] = useState("Standard parts depreciation & compulsory deductible");

  const [actionMode, setActionMode] = useState("");
  const [noteText, setNoteText] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmState, setConfirmState] = useState(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  async function loadClaims() {
    try {
      const res = await fetch("/api/v1/agent/claims");
      const d = await res.json();
      if (Array.isArray(d.claims)) {
        setClaims(d.claims);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/v1/agent/claims")
      .then((r) => r.json())
      .then((d) => {
        if (active && Array.isArray(d.claims)) {
          setClaims(d.claims);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const newClaims = useMemo(
    () => claims.filter((c) => c.status === "submitted" || c.status === "pending"),
    [claims]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return claims.filter((c) => {
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      if (dateFilter && formatDateOnly(c.incident_date) !== dateFilter) return false;
      if (!q) return true;
      return (
        `clm-${c.id}`.includes(q) ||
        c.customer_name?.toLowerCase().includes(q) ||
        c.policy_number?.toLowerCase().includes(q) ||
        c.policy_name?.toLowerCase().includes(q)
      );
    });
  }, [claims, statusFilter, dateFilter, search]);

  const { pagedItems: pagedClaims, paginationProps } = usePagination(filtered);

  function openClaim(c) {
    setSelected(c);
    setAssessed(String(c.settlement_details?.assessed ?? c.claim_amount ?? 0));
    setDepreciation(String(c.settlement_details?.depreciation ?? 0));
    setDeductible(String(c.settlement_details?.deductible ?? 1000));
    setDeductionReason(
      c.settlement_details?.deductionReason || "Standard parts depreciation & compulsory deductible"
    );
    setActionMode("");
    setNoteText("");
    setError("");
  }

  const netApproved = useMemo(() => {
    const a = Number(assessed || 0);
    const dep = Number(depreciation || 0);
    const ded = Number(deductible || 0);
    return Math.max(0, a - dep - ded);
  }, [assessed, depreciation, deductible]);

  async function handleDocVerify(docId, status) {
    setDocBusyId(docId);
    setError("");
    try {
      const res = await fetch("/api/v1/agent/documents", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ documentId: docId, status }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Failed to update document.");
        return;
      }
      setSelected((prev) =>
        prev
          ? {
              ...prev,
              documents: prev.documents.map((d) => (d.id === docId ? { ...d, status } : d)),
            }
          : null
      );
      await loadClaims();
    } finally {
      setDocBusyId(null);
    }
  }

  function confirmDecision(action) {
    if (!selected) return;
    setError("");
    if (action === "query" && !noteText.trim()) {
      setError("Please enter a query message.");
      return;
    }
    if (action === "reject" && !noteText.trim()) {
      setError("Please enter a rejection reason.");
      return;
    }
    const config = {
      approve: {
        title: "Record Claim Approval",
        message: `Approve claim CLM-${selected.id} for "${selected.customer_name}" with net payout ₹${Number(netApproved || 0).toLocaleString("en-IN")}?`,
        confirmText: "Approve Claim",
        variant: "primary",
      },
      reject: {
        title: "Record Claim Rejection",
        message: `Are you sure you want to reject claim CLM-${selected.id} for "${selected.customer_name}"?`,
        confirmText: "Reject Claim",
        variant: "danger",
      },
      query: {
        title: "Send Claim Query",
        message: `Move CLM-${selected.id} to Query Raised and request details from "${selected.customer_name}"?`,
        confirmText: "Send Query",
        variant: "warning",
      },
    }[action];
    setConfirmState({
      ...config,
      onConfirm: () => handleDecision(action),
    });
  }

  async function handleDecision(action) {
    if (!selected) return;
    setError("");
    if (action === "query" && !noteText.trim()) {
      setError("Please enter a query message.");
      return;
    }
    if (action === "reject" && !noteText.trim()) {
      setError("Please enter a rejection reason.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/v1/agent/claims", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          claimId: selected.id,
          action,
          assessed: Number(assessed || 0),
          depreciation: Number(depreciation || 0),
          deductible: Number(deductible || 0),
          deductionReason,
          message: action === "query" ? noteText.trim() : undefined,
          reason: action === "reject" ? noteText.trim() : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Failed to update claim.");
        return;
      }
      setSelected(null);
      setToast(
        action === "approve"
          ? "Insurer approval recorded!"
          : action === "query"
            ? "Query sent to customer!"
            : "Claim rejection recorded!"
      );
      setTimeout(() => setToast(""), 3500);
      await loadClaims();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-[1520px] mx-auto space-y-5 flex-1 flex flex-col">
      <div>
        <h1 className="text-xl font-bold text-[#0f172a]">Client Claims</h1>
        <p className="text-xs text-[#64748b] mt-1">
          Verify submitted claim documents, record insurer settlement decisions, or raise queries.
        </p>
      </div>

      {/* New Claim Notifications Banner */}
      {newClaims.length > 0 && (
        <div className="rounded-[12px] border border-[#fecaca] bg-[#fef2f2] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-semibold text-[#b91c1c]">
            🔔 {newClaims.length} New Claim Notification(s):{" "}
            <span className="font-normal text-[#7f1d1d]">
              {newClaims
                .slice(0, 4)
                .map((c) => `${c.customer_name} (${c.policy_number})`)
                .join(", ")}
            </span>
          </div>
          <button
            type="button"
            onClick={() => openClaim(newClaims[0])}
            className="pk-btn pk-btn-sm bg-[#dc2626] hover:bg-[#b91c1c] text-white px-3.5 py-1.5 text-xs cursor-pointer"
          >
            Review Latest Claim
          </button>
        </div>
      )}

      {/* Filter Bar */}
      <div className="pk-card p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <select
            className="pk-input text-xs bg-white"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Statuses</option>
            <option value="submitted">Claim Submitted</option>
            <option value="pending">Pending Review</option>
            <option value="query">Query Raised</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
          <input
            type="date"
            className="pk-input text-xs bg-white"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          />
          {(statusFilter !== "all" || dateFilter || search) && (
            <button
              type="button"
              onClick={() => {
                setStatusFilter("all");
                setDateFilter("");
                setSearch("");
              }}
              className="pk-btn border border-[#cbd5e1] bg-white hover:bg-[#f8fafc] text-[#475569] px-3 py-2 text-xs cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
        <input
          type="text"
          className="pk-input text-xs bg-white w-full sm:w-64"
          placeholder="Search customer, policy, CLM-ID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Claims Table */}
      <div className="pk-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse pk-table">
            <thead>
              <tr>
                <th>Claim ID</th>
                <th>Policy No</th>
                <th>Customer</th>
                <th>Claimed</th>
                <th>Approved</th>
                <th>Status</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-[#64748b]">
                    Loading claims...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-[#64748b]">
                    No claims found.
                  </td>
                </tr>
              ) : (
                pagedClaims.map((c) => {
                  const st = CLAIM_STATUS_META[c.status] || CLAIM_STATUS_META.submitted;
                  return (
                    <tr key={c.id}>
                      <td>
                        <div className="font-bold text-[#0f172a] font-mono">CLM-{c.id}</div>
                        <div className="text-xs text-[#64748b]">{formatDateOnly(c.incident_date)}</div>
                      </td>
                      <td className="font-mono text-xs font-bold text-[#db2777]">
                        {c.policy_number}
                      </td>
                      <td className="font-medium text-[#0f172a]">{c.customer_name}</td>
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
                          onClick={() => openClaim(c)}
                          className="pk-btn pk-btn-sm pk-btn-primary cursor-pointer"
                        >
                          View &amp; Decide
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

      {/* CLAIM REVIEW MODAL */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pk-modal-backdrop">
          <div className="bg-white w-full max-w-4xl pk-modal flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e2e8f0]">
              <h2 className="text-base font-bold text-[#0f172a]">
                Claim CLM-{selected.id} — {selected.customer_name}
              </h2>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="text-[#64748b] hover:text-[#0f172a] text-xl leading-none cursor-pointer"
              >
                ×
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="rounded-[10px] border border-[#ccfbf1] bg-[#f0fdfa] px-4 py-2.5 text-[#0f766e]">
                <strong>ⓘ Agent Review Step:</strong> Verify submitted documents and record the insurer&apos;s decision. Final claim settlement is determined by the insurance company.
              </div>

              {/* Summary Table */}
              <div className="border border-[#e2e8f0] rounded-[10px] overflow-x-auto">
                <table className="w-full border-collapse text-left min-w-[540px]">
                  <tbody className="divide-y divide-[#e2e8f0]">
                    <tr>
                      <td className="p-2.5 font-bold bg-[#f8fafc] w-36 border-r border-[#e2e8f0]">Claim ID</td>
                      <td className="p-2.5 font-bold font-mono border-r border-[#e2e8f0]">CLM-{selected.id}</td>
                      <td className="p-2.5 font-bold bg-[#f8fafc] w-36 border-r border-[#e2e8f0]">Status</td>
                      <td className="p-2.5">
                        <span className={`pk-badge ${(CLAIM_STATUS_META[selected.status] || CLAIM_STATUS_META.submitted).cls}`}>
                          {(CLAIM_STATUS_META[selected.status] || CLAIM_STATUS_META.submitted).label}
                        </span>
                      </td>
                    </tr>
                    <tr>
                      <td className="p-2.5 font-bold bg-[#f8fafc] border-r border-[#e2e8f0]">Policy Number</td>
                      <td className="p-2.5 font-mono text-[#db2777] border-r border-[#e2e8f0]">{selected.policy_number}</td>
                      <td className="p-2.5 font-bold bg-[#f8fafc] border-r border-[#e2e8f0]">Category / Type</td>
                      <td className="p-2.5">{normalizeCategoryType(selected.category_name)} • {selected.claim_type}</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 font-bold bg-[#f8fafc] border-r border-[#e2e8f0]">Claimant</td>
                      <td className="p-2.5 border-r border-[#e2e8f0]">
                        {selected.customer_name} ({selected.settlement_details?.relationship || "Self"})
                      </td>
                      <td className="p-2.5 font-bold bg-[#f8fafc] border-r border-[#e2e8f0]">Incident Date &amp; Place</td>
                      <td className="p-2.5">
                        {formatDateOnly(selected.incident_date)} • {selected.settlement_details?.incidentPlace || "—"}
                      </td>
                    </tr>
                    <tr>
                      <td className="p-2.5 font-bold bg-[#f8fafc] border-r border-[#e2e8f0]">Claimed Amount</td>
                      <td className="p-2.5 font-bold border-r border-[#e2e8f0]">₹{Number(selected.claim_amount || 0).toLocaleString("en-IN")}</td>
                      <td className="p-2.5 font-bold bg-[#f8fafc] border-r border-[#e2e8f0]">Deductions</td>
                      <td className="p-2.5 font-bold text-[#dc2626]">₹{Number(selected.deduction_amount || 0).toLocaleString("en-IN")}</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 font-bold bg-[#f8fafc] border-r border-[#e2e8f0]">Insurer Approved</td>
                      <td className="p-2.5 font-bold text-[#059669] border-r border-[#e2e8f0]">₹{Number(selected.approved_amount || 0).toLocaleString("en-IN")}</td>
                      <td className="p-2.5 font-bold bg-[#f8fafc] border-r border-[#e2e8f0]">Insurer Ref No</td>
                      <td className="p-2.5 font-mono text-[#db2777]">{selected.insurer_ref_no || "Pending"}</td>
                    </tr>
                    <tr>
                      <td className="p-2.5 font-bold bg-[#f8fafc] border-r border-[#e2e8f0]">Description</td>
                      <td colSpan={3} className="p-2.5">{selected.description}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Settlement Breakdown */}
              <div className="border border-[#e2e8f0] rounded-[11px] p-4 space-y-3 bg-[#f8fafc]/50">
                <div className="font-bold text-[#0f766e] text-sm">
                  🧮 {normalizeCategoryType(selected.category_name)} Claim Settlement Breakdown (Max Cover: ₹
                  {Number(selected.sum_insured || 0).toLocaleString("en-IN")})
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Surveyor Assessed (₹)</label>
                    <input type="number" className="pk-input w-full bg-white" value={assessed} onChange={(e) => setAssessed(e.target.value)} />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Depreciation (₹)</label>
                    <input type="number" className="pk-input w-full bg-white" value={depreciation} onChange={(e) => setDepreciation(e.target.value)} />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Compulsory Deductible (₹)</label>
                    <input type="number" className="pk-input w-full bg-white" value={deductible} onChange={(e) => setDeductible(e.target.value)} />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Deduction Reason</label>
                    <input className="pk-input w-full bg-white" value={deductionReason} onChange={(e) => setDeductionReason(e.target.value)} />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#059669] mb-1">Net Approved Payout (₹)</label>
                    <input readOnly className="pk-input w-full bg-white font-bold text-[#059669]" value={netApproved} />
                  </div>
                </div>
              </div>

              {/* Uploaded Documents */}
              <div className="border border-[#e2e8f0] rounded-[11px] p-4 space-y-2">
                <div className="font-bold text-[#0f172a]">📎 Uploaded Documents &amp; Verification</div>
                {selected.documents?.length === 0 ? (
                  <p className="text-[#64748b]">No documents uploaded.</p>
                ) : (
                  <div className="space-y-2">
                    {selected.documents.map((d) => {
                      const docUrl = d.file_path?.startsWith("/api/v1/documents/")
                        ? d.file_path
                        : `/api/v1/documents/${d.id}`;
                      const docStatusCls =
                        d.status === "approved"
                          ? "bg-[#d1fae5] text-[#065f46] border border-[#a7f3d0]"
                          : d.status === "rejected"
                            ? "bg-[#fee2e2] text-[#991b1b] border border-[#fecaca]"
                            : "bg-[#fef3c7] text-[#92400e] border border-[#fde68a]";
                      const isLocked = ["approved", "rejected", "settled"].includes(selected.status);
                      return (
                        <div
                          key={d.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[#e2e8f0] bg-[#f8fafc] px-3.5 py-2.5"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-[#0f172a]">{d.document_type}</span>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold capitalize ${docStatusCls}`}>
                                {d.status === "approved" ? "Verified" : d.status}
                              </span>
                            </div>
                            <div className="text-[11px] text-[#64748b] truncate mt-0.5">
                              {d.file_name || getFileName(d.file_path)}
                              {d.created_at ? ` • Uploaded ${formatDateTime(d.created_at)}` : ""}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPreviewDoc({ ...d, url: docUrl })}
                              className="pk-btn pk-btn-sm border border-[#cbd5e1] bg-white hover:bg-[#f1f5f9] text-[#0f172a] cursor-pointer"
                            >
                              View PDF / File
                            </button>
                            <a
                              href={`${docUrl}?download=1`}
                              className="pk-btn pk-btn-sm border border-[#cbd5e1] bg-white hover:bg-[#f1f5f9] text-[#334155]"
                            >
                              ↓
                            </a>
                            <button
                              type="button"
                              disabled={docBusyId === d.id || d.status === "approved" || isLocked}
                              onClick={() =>
                                setConfirmState({
                                  title: "Verify Claim Document",
                                  message: `Verify "${d.document_type}" (${d.file_name || getFileName(d.file_path)})?`,
                                  confirmText: "Verify",
                                  variant: "primary",
                                  onConfirm: () => handleDocVerify(d.id, "approved"),
                                })
                              }
                              className="pk-btn pk-btn-sm bg-[#0f766e] hover:bg-[#115e59] text-white cursor-pointer disabled:opacity-45"
                            >
                              Verify
                            </button>
                            <button
                              type="button"
                              disabled={docBusyId === d.id || d.status === "rejected" || isLocked}
                              onClick={() =>
                                setConfirmState({
                                  title: "Reject Claim Document",
                                  message: `Reject "${d.document_type}" (${d.file_name || getFileName(d.file_path)})?`,
                                  confirmText: "Reject",
                                  variant: "danger",
                                  onConfirm: () => handleDocVerify(d.id, "rejected"),
                                })
                              }
                              className="pk-btn pk-btn-sm border border-[#fecaca] bg-white hover:bg-[#fef2f2] text-[#dc2626] cursor-pointer disabled:opacity-45"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Query & Clarification Thread */}
              {selected.queries?.length > 0 && (
                <div className="border border-[#e2e8f0] rounded-[11px] p-4 space-y-2">
                  <div className="font-bold text-[#0f172a]">💬 Query &amp; Clarification Thread</div>
                  <div className="space-y-2">
                    {selected.queries.map((q) => (
                      <div
                        key={q.id}
                        className="border border-[#e2e8f0] rounded-[8px] p-2.5 bg-[#f8fafc] flex flex-wrap items-center justify-between gap-2"
                      >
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
                          <span className="font-bold text-[#0f172a]">{q.sender_name}:</span>{" "}
                          <span className="text-[#334155]">{q.message}</span>
                        </div>
                        <span className="text-[11px] text-[#64748b] shrink-0">
                          {formatDateOnly(q.created_at)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Timeline */}
              {selected.timeline?.length > 0 && (
                <div className="border border-[#e2e8f0] rounded-[11px] p-4 space-y-2">
                  <div className="font-bold text-[#0f172a]">🕒 Timeline &amp; Reviewer Comments</div>
                  <div className="pk-timeline pl-4 space-y-2.5">
                    {selected.timeline.map((t) => (
                      <div key={t.id} className="relative">
                        <div className="pk-timeline-dot absolute -left-[23px] top-1" />
                        <div className="font-bold text-[#0f172a]">{t.actor_name || "System"}</div>
                        <div className="text-[#334155]">{t.remarks || t.event}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>

            <div className="px-6 py-3.5 border-t border-[#e2e8f0] bg-[#f8fafc] space-y-3 text-xs">
              {(actionMode === "query" || actionMode === "reject") && (
                <div className="space-y-1.5">
                  <label className="block font-bold text-[#0f172a]">
                    {actionMode === "query" ? "Query Message *" : "Rejection Reason *"}
                  </label>
                  <textarea
                    rows={2}
                    autoFocus
                    className="pk-input w-full bg-white"
                    placeholder={
                      actionMode === "query"
                        ? "Explain what additional details or documents are needed..."
                        : "Enter the reason for rejecting this claim..."
                    }
                    value={noteText}
                    onChange={(e) => {
                      setNoteText(e.target.value);
                      if (error) setError("");
                    }}
                  />
                </div>
              )}

              {error && (
                <div className="bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] rounded-[9px] px-3 py-2 font-medium">
                  {error}
                </div>
              )}

              {!["approved", "rejected", "settled"].includes(selected.status) &&
                (!selected.documents?.length ||
                  selected.documents.some((d) => d.status !== "approved")) && (
                  <div className="bg-[#fffbeb] border border-[#fde68a] text-[#92400e] rounded-[9px] px-3 py-2 font-medium">
                    Verify all uploaded claim documents before recording insurer approval.
                  </div>
                )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                {["approved", "rejected", "settled"].includes(selected.status) ? (
                  <div className="text-xs font-semibold text-[#475569]">
                    {selected.status === "rejected"
                      ? `Claim rejected${selected.remarks ? `: ${selected.remarks}` : "."}`
                      : `Claim ${selected.status}${selected.insurer_ref_no ? ` (${selected.insurer_ref_no})` : "."}`}
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={
                        busy ||
                        !selected.documents?.length ||
                        selected.documents.some((d) => d.status !== "approved")
                      }
                      title="All claim documents must be verified before approving"
                      onClick={() => confirmDecision("approve")}
                      className="pk-btn bg-[#15803d] hover:bg-[#166534] text-white px-4 py-2 text-xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {busy && actionMode === "" ? "Saving..." : "Record Insurer Approval"}
                    </button>
                    {actionMode === "query" ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => confirmDecision("query")}
                        className="pk-btn bg-[#d97706] hover:bg-[#b45309] text-white px-4 py-2 text-xs cursor-pointer disabled:opacity-50"
                      >
                        {busy ? "Sending..." : "Send Query"}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          setActionMode("query");
                          setNoteText("");
                          setError("");
                        }}
                        className="pk-btn bg-[#d97706] hover:bg-[#b45309] text-white px-4 py-2 text-xs cursor-pointer disabled:opacity-50"
                      >
                        Raise Query
                      </button>
                    )}
                    {actionMode === "reject" ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => confirmDecision("reject")}
                        className="pk-btn bg-[#dc2626] hover:bg-[#b91c1c] text-white px-4 py-2 text-xs cursor-pointer disabled:opacity-50"
                      >
                        {busy ? "Rejecting..." : "Confirm Rejection"}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          setActionMode("reject");
                          setNoteText("");
                          setError("");
                        }}
                        className="pk-btn bg-[#dc2626] hover:bg-[#b91c1c] text-white px-4 py-2 text-xs cursor-pointer disabled:opacity-50"
                      >
                        Record Rejection
                      </button>
                    )}
                    {(actionMode === "query" || actionMode === "reject") && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          setActionMode("");
                          setNoteText("");
                          setError("");
                        }}
                        className="pk-btn border border-[#cbd5e1] bg-white text-[#475569] px-3 py-2 text-xs cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="pk-btn bg-[#64748b] hover:bg-[#475569] text-white px-4 py-2 text-xs cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DOCUMENT PREVIEW MODAL */}
      {previewDoc && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 pk-modal-backdrop">
          <div className="bg-white w-full max-w-4xl pk-modal flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#e2e8f0] bg-[#f8fafc]">
              <h3 className="text-sm font-bold text-[#0f172a]">
                {previewDoc.document_type} — {previewDoc.file_name || "Document"}
              </h3>
              <div className="flex items-center gap-2">
                <a href={`${previewDoc.url || previewDoc.file_path}?download=1`} className="pk-btn pk-btn-sm border border-[#cbd5e1] bg-white text-[#0f172a]">
                  Download
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  className="text-[#64748b] hover:text-[#0f172a] text-xl leading-none cursor-pointer px-1"
                >
                  ×
                </button>
              </div>
            </div>
            <div className="p-4 bg-[#f1f5f9] flex-1 min-h-[460px] flex items-center justify-center overflow-auto">
              {String(previewDoc.mime_type || "").startsWith("image/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={previewDoc.url || previewDoc.file_path} alt={previewDoc.document_type} className="max-h-[70vh] max-w-full rounded-lg shadow-sm" />
              ) : (
                <iframe src={previewDoc.url || previewDoc.file_path} title={previewDoc.document_type} className="w-full h-[70vh] rounded-lg border border-[#cbd5e1] bg-white" />
              )}
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 right-5 z-[70] rounded-[10px] bg-[#15803d] text-white font-bold text-xs px-4 py-3 shadow-lg">
          {toast}
        </div>
      )}

      <ConfirmModal
        open={Boolean(confirmState)}
        title={confirmState?.title}
        message={confirmState?.message}
        confirmText={confirmState?.confirmText}
        variant={confirmState?.variant}
        onCancel={() => setConfirmState(null)}
        onConfirm={async () => {
          const fn = confirmState?.onConfirm;
          setConfirmState(null);
          if (fn) await fn();
        }}
      />
    </div>
  );
}
