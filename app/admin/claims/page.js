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

export default function AdminClaimsPage() {
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [docBusyId, setDocBusyId] = useState(null);
  const [confirmState, setConfirmState] = useState(null);

  async function loadClaims() {
    const res = await fetch("/api/v1/admin/claims");
    const d = await res.json();
    if (Array.isArray(d.claims)) setClaims(d.claims);
  }

  async function handleDocVerify(docId, status) {
    setDocBusyId(docId);
    try {
      const res = await fetch("/api/v1/agent/documents", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ documentId: docId, status }),
      });
      if (res.ok) {
        setSelected((prev) =>
          prev
            ? {
                ...prev,
                documents: prev.documents.map((d) => (d.id === docId ? { ...d, status } : d)),
              }
            : null
        );
        await loadClaims();
      }
    } finally {
      setDocBusyId(null);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/v1/admin/claims")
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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return claims.filter((c) => {
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.customer_name?.toLowerCase().includes(q) ||
        c.agent_name?.toLowerCase().includes(q) ||
        c.policy_number?.toLowerCase().includes(q) ||
        `clm-${c.id}`.includes(q)
      );
    });
  }, [claims, statusFilter, search]);

  const { pagedItems: pagedClaims, paginationProps } = usePagination(filtered);

  return (
    <div className="max-w-[1520px] mx-auto space-y-5 flex-1 flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0f172a]">All Claims</h1>
          <p className="text-xs text-[#64748b] mt-1">
            Monitor claim submissions, settlement breakdowns, deductions, and final decisions across the platform.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            className="pk-input bg-white text-xs"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Statuses ({claims.length})</option>
            <option value="submitted">Claim Submitted</option>
            <option value="pending">Pending Review</option>
            <option value="query">Query Raised</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
          <input
            className="pk-input bg-white text-xs w-full sm:w-56"
            placeholder="Search CLM-ID, policy, customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="pk-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse pk-table">
            <thead>
              <tr>
                <th>Claim ID</th>
                <th>Policy No</th>
                <th>Customer</th>
                <th>Agent</th>
                <th>Claimed</th>
                <th>Approved</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="text-xs">
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-[#64748b]">
                    Loading claims...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-[#64748b]">
                    No claims found.
                  </td>
                </tr>
              ) : (
                pagedClaims.map((c) => {
                  const st = CLAIM_STATUS_META[c.status] || CLAIM_STATUS_META.submitted;
                  return (
                    <tr key={c.id}>
                      <td>
                        <div className="font-bold font-mono text-[#0f172a]">CLM-{c.id}</div>
                        <div className="text-[11px] text-[#64748b]">{formatDateOnly(c.incident_date)}</div>
                      </td>
                      <td className="font-mono font-bold text-[#db2777]">{c.policy_number}</td>
                      <td className="font-semibold text-[#0f172a]">{c.customer_name}</td>
                      <td className="text-[#334155]">{c.agent_name}</td>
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
                          onClick={() => setSelected(c)}
                          className="pk-btn pk-btn-sm pk-btn-outline-primary cursor-pointer"
                        >
                          View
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

      {/* VIEW MODAL */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pk-modal-backdrop">
          <div className="bg-white w-full max-w-3xl pk-modal flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e2e8f0] bg-[#f8fafc]">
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
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#f8fafc] border border-[#e2e8f0] rounded-[10px] p-3.5">
                <div>
                  <div className="text-[#64748b]">Policy No</div>
                  <div className="font-mono font-bold text-[#db2777]">{selected.policy_number}</div>
                </div>
                <div>
                  <div className="text-[#64748b]">Category</div>
                  <div className="font-bold">{normalizeCategoryType(selected.category_name)}</div>
                </div>
                <div>
                  <div className="text-[#64748b]">Claimed</div>
                  <div className="font-bold">₹{Number(selected.claim_amount || 0).toLocaleString("en-IN")}</div>
                </div>
                <div>
                  <div className="text-[#64748b]">Approved</div>
                  <div className="font-bold text-[#059669]">₹{Number(selected.approved_amount || 0).toLocaleString("en-IN")}</div>
                </div>
              </div>

              <div className="border border-[#e2e8f0] rounded-[10px] p-3.5">
                <div className="font-bold text-[#0f172a] mb-1">Description</div>
                <p className="text-[#334155]">{selected.description}</p>
                {selected.remarks && (
                  <div className="mt-2 text-[#64748b]">
                    <strong>Remarks:</strong> {selected.remarks}
                  </div>
                )}
              </div>

              <div>
                <h3 className="font-bold text-[#0f172a] mb-2">Uploaded Documents &amp; Verification</h3>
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
                              {d.file_name || "Document"}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPreviewDoc({ ...d, file_path: docUrl })}
                              className="pk-btn pk-btn-sm border border-[#cbd5e1] bg-white hover:bg-[#f1f5f9] text-[#0f172a] cursor-pointer"
                            >
                              View PDF / File
                            </button>
                            <button
                              type="button"
                              disabled={
                                docBusyId === d.id ||
                                d.status === "approved" ||
                                ["approved", "rejected", "settled"].includes(selected.status)
                              }
                              onClick={() =>
                                setConfirmState({
                                  title: "Approve Claim Document",
                                  message: `Verify "${d.document_type}" (${d.file_name || "Document"})?`,
                                  confirmText: "Approve",
                                  variant: "primary",
                                  onConfirm: () => handleDocVerify(d.id, "approved"),
                                })
                              }
                              className="pk-btn pk-btn-sm bg-[#0f766e] hover:bg-[#115e59] text-white cursor-pointer disabled:opacity-45"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              disabled={
                                docBusyId === d.id ||
                                d.status === "rejected" ||
                                ["approved", "rejected", "settled"].includes(selected.status)
                              }
                              onClick={() =>
                                setConfirmState({
                                  title: "Reject Claim Document",
                                  message: `Reject "${d.document_type}" (${d.file_name || "Document"})?`,
                                  confirmText: "Reject",
                                  variant: "danger",
                                  onConfirm: () => handleDocVerify(d.id, "rejected"),
                                })
                              }
                              className="pk-btn pk-btn-sm pk-btn-warning cursor-pointer disabled:opacity-45"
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

              {selected.timeline?.length > 0 && (
                <div>
                  <h3 className="font-bold text-[#0f172a] mb-2">Timeline</h3>
                  <div className="pk-timeline pl-4 space-y-2.5">
                    {selected.timeline.map((t) => (
                      <div key={t.id} className="relative">
                        <div className="pk-timeline-dot absolute -left-[23px] top-1" />
                        <div className="font-bold text-[#0f172a]">{t.remarks || t.event}</div>
                        <div className="text-[#64748b]">{t.actor_name || "System"} • {formatDateOnly(t.created_at)}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end px-6 py-3.5 border-t border-[#e2e8f0] bg-[#f8fafc]">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="pk-btn bg-[#64748b] text-white px-4 py-2 text-xs cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {previewDoc && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 pk-modal-backdrop">
          <div className="bg-white w-full max-w-4xl pk-modal flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#e2e8f0] bg-[#f8fafc]">
              <h3 className="text-sm font-bold text-[#0f172a]">
                {previewDoc.document_type} — {previewDoc.file_name || "Document"}
              </h3>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="text-[#64748b] hover:text-[#0f172a] text-xl leading-none cursor-pointer px-1"
              >
                ×
              </button>
            </div>
            <div className="p-4 bg-[#f1f5f9] flex-1 min-h-[460px] flex items-center justify-center overflow-auto">
              {String(previewDoc.mime_type || "").startsWith("image/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={previewDoc.file_path} alt={previewDoc.document_type} className="max-h-[70vh] max-w-full rounded-lg shadow-sm" />
              ) : (
                <iframe src={previewDoc.file_path} title={previewDoc.document_type} className="w-full h-[70vh] rounded-lg border border-[#cbd5e1] bg-white" />
              )}
            </div>
          </div>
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
