"use client";

import { useEffect, useMemo, useState } from "react";
import { getApplicationStatusMeta } from "@/lib/statuses";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Pagination, { usePagination } from "@/components/ui/Pagination";

function formatDateTime(val) {
  if (!val) return "—";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toISOString().slice(0, 16).replace("T", " ");
}

export default function AdminApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [docBusyId, setDocBusyId] = useState(null);
  const [confirmState, setConfirmState] = useState(null);

  async function loadApplications() {
    const res = await fetch("/api/v1/admin/applications");
    const d = await res.json();
    if (Array.isArray(d.applications)) setApplications(d.applications);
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
        await loadApplications();
      }
    } finally {
      setDocBusyId(null);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/v1/admin/applications")
      .then((r) => r.json())
      .then((d) => {
        if (active && Array.isArray(d.applications)) {
          setApplications(d.applications);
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
    return applications.filter((a) => {
      if (tab !== "all" && a.status !== tab) return false;
      if (!q) return true;
      return (
        a.customer_name?.toLowerCase().includes(q) ||
        a.agent_name?.toLowerCase().includes(q) ||
        a.policy_name?.toLowerCase().includes(q) ||
        a.policy_number?.toLowerCase().includes(q) ||
        `app-${a.id}`.includes(q)
      );
    });
  }, [applications, tab, search]);

  const { pagedItems: pagedApps, paginationProps } = usePagination(filtered);

  return (
    <div className="max-w-[1520px] mx-auto space-y-5 flex-1 flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0f172a]">All Applications</h1>
          <p className="text-xs text-[#64748b] mt-1">
            Platform-wide oversight of customer policy applications, documents, payments, and issued policies.
          </p>
        </div>
        <input
          className="pk-input text-xs bg-white w-full sm:w-64"
          placeholder="Search customer, agent, policy, APP-ID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: "all", label: `All (${applications.length})` },
          { key: "pending", label: "Pending Review" },
          { key: "query", label: "Query Raised" },
          { key: "approved", label: "Approved" },
          { key: "rejected", label: "Rejected" },
          { key: "draft", label: "Saved Draft" },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`px-3.5 py-1.5 rounded-[9px] text-xs font-semibold cursor-pointer transition ${
              tab === t.key
                ? "bg-[#0f766e] text-white shadow-sm"
                : "bg-white border border-[#e2e8f0] text-[#334155] hover:bg-[#f8fafc]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="pk-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse pk-table">
            <thead>
              <tr>
                <th>App ID</th>
                <th>Customer</th>
                <th>Agent</th>
                <th>Policy</th>
                <th>Payable</th>
                <th>Status</th>
                <th>Updated</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="text-xs">
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-[#64748b]">
                    Loading applications...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-[#64748b]">
                    No applications found.
                  </td>
                </tr>
              ) : (
                pagedApps.map((a) => {
                  const st = getApplicationStatusMeta(a.status);
                  const isPaid = a.payment_status === "success";
                  return (
                    <tr key={a.id}>
                      <td className="font-bold font-mono text-[#0f172a]">APP-{a.id}</td>
                      <td>
                        <div className="font-semibold text-[#0f172a]">{a.customer_name}</div>
                        <div className="text-[11px] text-[#64748b]">{a.customer_mobile}</div>
                      </td>
                      <td>
                        <div className="font-medium text-[#334155]">{a.agent_name}</div>
                        <div className="text-[11px] text-[#64748b]">{a.agent_code}</div>
                      </td>
                      <td>
                        <div className="font-semibold text-[#0f172a]">{a.policy_name}</div>
                        <div className="text-[11px] text-[#64748b]">
                          {a.company_name}
                          {a.policy_number ? ` • ${a.policy_number}` : ""}
                        </div>
                      </td>
                      <td>
                        <div className="font-bold text-[#0f172a]">
                          ₹{Number(a.payable_amount || 0).toLocaleString("en-IN")}
                        </div>
                        <div className={`text-[11px] font-semibold ${isPaid ? "text-[#059669]" : "text-[#64748b]"}`}>
                          {isPaid ? "Payment Success" : "Unpaid"}
                        </div>
                      </td>
                      <td>
                        <span className={`pk-badge ${st.cls}`}>{st.label}</span>
                      </td>
                      <td className="text-[#64748b]">{formatDateTime(a.updated_at)}</td>
                      <td className="text-right">
                        <button
                          type="button"
                          onClick={() => setSelected(a)}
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
              <div>
                <h2 className="text-base font-bold text-[#0f172a]">
                  Application APP-{selected.id} — {selected.customer_name}
                </h2>
                <p className="text-xs text-[#64748b]">
                  {selected.policy_name} • Advisor: {selected.agent_name}
                </p>
              </div>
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
                  <div className="text-[#64748b]">Status</div>
                  <div className="font-bold mt-0.5">{getApplicationStatusMeta(selected.status).label}</div>
                </div>
                <div>
                  <div className="text-[#64748b]">Policy No</div>
                  <div className="font-mono font-bold text-[#db2777] mt-0.5">{selected.policy_number || "Pending"}</div>
                </div>
                <div>
                  <div className="text-[#64748b]">Sum Insured</div>
                  <div className="font-bold mt-0.5">₹{Number(selected.sum_insured || 0).toLocaleString("en-IN")}</div>
                </div>
                <div>
                  <div className="text-[#64748b]">Payable</div>
                  <div className="font-bold text-[#0f766e] mt-0.5">₹{Number(selected.payable_amount || 0).toLocaleString("en-IN")}</div>
                </div>
              </div>

              <div>
                <h3 className="font-bold text-[#0f172a] text-sm mb-2">Uploaded Documents &amp; Verification</h3>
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
                                ["approved", "rejected"].includes(selected.status)
                              }
                              onClick={() =>
                                setConfirmState({
                                  title: "Approve Document",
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
                                ["approved", "rejected"].includes(selected.status)
                              }
                              onClick={() =>
                                setConfirmState({
                                  title: "Reject Document",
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
                  <h3 className="font-bold text-[#0f172a] text-sm mb-2">Status Timeline</h3>
                  <div className="pk-timeline pl-4 space-y-2.5">
                    {selected.timeline.map((t) => (
                      <div key={t.id} className="relative">
                        <div className="pk-timeline-dot absolute -left-[23px] top-1" />
                        <div className="font-bold text-[#0f172a]">{t.remarks || t.event}</div>
                        <div className="text-[#64748b]">{t.actor_name || "System"} • {formatDateTime(t.created_at)}</div>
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
