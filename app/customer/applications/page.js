"use client";

import { useEffect, useMemo, useState } from "react";
import { getApplicationStatusMeta } from "@/lib/statuses";
import ConfirmModal from "@/components/ui/ConfirmModal";
import ApplicationPdfModal from "@/components/documents/ApplicationPdfModal";
import Pagination, { usePagination } from "@/components/ui/Pagination";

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

export default function CustomerApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("all");

  const [payApp, setPayApp] = useState(null);
  const [payMethod, setPayMethod] = useState("UPI (Google Pay / PhonePe)");
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState("");

  const [trackApp, setTrackApp] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [replyDocType, setReplyDocType] = useState("Query Supporting Document");
  const [replyDocs, setReplyDocs] = useState([]);
  const [replyUploading, setReplyUploading] = useState(false);
  const [replyError, setReplyError] = useState("");
  const [replying, setReplying] = useState(false);

  const [pdfApp, setPdfApp] = useState(null);
  const [confirmRemove, setConfirmRemove] = useState(null);

  async function loadApplications() {
    try {
      const res = await fetch("/api/v1/customer/applications");
      const d = await res.json();
      if (Array.isArray(d.applications)) {
        setApplications(d.applications);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/v1/customer/applications")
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
    if (tab === "all") return applications;
    return applications.filter((a) => a.status === tab);
  }, [applications, tab]);

  const { pagedItems: pagedApps, paginationProps } = usePagination(filtered);

  async function handleSimulatePay(outcome) {
    if (!payApp) return;
    setPaying(true);
    setPayError("");
    try {
      const res = await fetch("/api/v1/customer/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "pay",
          applicationId: payApp.id,
          method: payMethod,
          outcome,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPayError(data.message || "Payment failed.");
        return;
      }
      setPayApp(null);
      await loadApplications();
    } finally {
      setPaying(false);
    }
  }

  async function handleRemoveDraft(appId) {
    const res = await fetch(`/api/v1/customer/applications?applicationId=${appId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await loadApplications();
    }
  }

  function openTrackModal(app) {
    setTrackApp(app);
    setReplyText("");
    setReplyDocType("Query Supporting Document");
    setReplyDocs([]);
    setReplyError("");
  }

  async function handleReplyFileUpload(e) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setReplyUploading(true);
    setReplyError("");
    try {
      for (const f of files) {
        const fd = new FormData();
        fd.append("file", f);
        fd.append("documentType", replyDocType.trim() || "Query Supporting Document");
        const res = await fetch("/api/v1/public/upload", { method: "POST", body: fd });
        const data = await res.json();
        if (res.ok && data.documentId) {
          setReplyDocs((prev) => [
            ...prev,
            {
              id: data.documentId,
              file_name: data.fileName || f.name,
              document_type: replyDocType.trim() || "Query Supporting Document",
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
    if (!trackApp) return;
    if (!replyText.trim() && replyDocs.length === 0) {
      setReplyError("Please enter a reply message or attach at least one document.");
      return;
    }
    setReplying(true);
    setReplyError("");
    try {
      const res = await fetch("/api/v1/customer/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reply_query",
          applicationId: trackApp.id,
          message: replyText.trim(),
          documentIds: replyDocs.map((d) => d.id),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReplyError(data.message || "Failed to submit reply.");
        return;
      }
      setReplyText("");
      setReplyDocs([]);
      await loadApplications();
      setTrackApp(null);
    } catch {
      setReplyError("Failed to submit reply. Please try again.");
    } finally {
      setReplying(false);
    }
  }

  return (
    <div className="max-w-[1520px] mx-auto space-y-5 flex-1 flex flex-col">
      <div>
        <h1 className="text-xl font-bold text-[#0f172a]">My Applications</h1>
        <p className="text-xs text-[#64748b] mt-1">
          Track the status of your insurance applications, complete pending payments, and download submitted proposals.
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: "all", label: "All" },
          { key: "pending", label: "Pending" },
          { key: "query", label: "Query" },
          { key: "approved", label: "Approved" },
          { key: "rejected", label: "Rejected" },
          { key: "draft", label: "Draft" },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`px-3.5 py-1.5 rounded-[9px] text-xs font-semibold cursor-pointer transition ${tab === t.key
                ? "bg-[#0f766e] text-white shadow-sm"
                : "bg-white border border-[#e2e8f0] text-[#334155] hover:bg-[#f8fafc]"
              }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Applications Table */}
      <div className="pk-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse pk-table">
            <thead>
              <tr>
                <th>App ID</th>
                <th>Policies</th>
                <th>Agent</th>
                <th>Payable</th>
                <th>Status</th>
                <th>Updated</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-[#64748b]">
                    Loading applications...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-[#64748b]">
                    No applications found.
                  </td>
                </tr>
              ) : (
                pagedApps.map((a) => {
                  const st = getApplicationStatusMeta(a.status);
                  const isPaid = a.payment_status === "success";
                  return (
                    <tr key={a.id}>
                      <td className="font-bold text-[#0f172a] font-mono">APP-{a.id}</td>
                      <td>
                        <div className="font-semibold text-[#0f172a]">{a.policy_name}</div>
                        <div className="text-xs text-[#64748b]">
                          {a.company_name}
                          {a.policy_number ? ` • Policy #${a.policy_number}` : ""}
                        </div>
                      </td>
                      <td className="text-xs text-[#334155]">{a.agent_name}</td>
                      <td>
                        <div className="font-bold text-[#0f172a]">
                          ₹{Number(a.payable_amount || 0).toLocaleString("en-IN")}
                        </div>
                        {isPaid ? (
                          <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full bg-[#d1fae5] text-[#065f46] text-[10px] font-semibold">
                            Success
                          </span>
                        ) : (
                          <div className="text-[11px] font-semibold text-[#475569]">Unpaid</div>
                        )}
                      </td>
                      <td>
                        <span className={`pk-badge ${st.cls}`}>{st.label}</span>
                      </td>
                      <td className="text-xs text-[#64748b]">{formatDateTime(a.updated_at)}</td>
                      <td className="text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openTrackModal(a)}
                            className="pk-btn pk-btn-sm border border-[#99f6e4] bg-white hover:bg-[#f0fdfa] text-[#0f766e] cursor-pointer"
                          >
                            View / Track
                          </button>
                          {a.status === "query" && (
                            <button
                              type="button"
                              onClick={() => openTrackModal(a)}
                              className="pk-btn pk-btn-sm bg-[#dc2626] hover:bg-[#b91c1c] text-white cursor-pointer"
                            >
                              Respond to Query
                            </button>
                          )}
                          {a.status === "draft" && !isPaid && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setPayError("");
                                  setPayApp(a);
                                }}
                                className="pk-btn pk-btn-sm pk-btn-primary cursor-pointer"
                              >
                                Pay Now (₹{Number(a.payable_amount || 0).toLocaleString("en-IN")})
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmRemove(a)}
                                className="pk-btn pk-btn-sm border border-[#fecaca] bg-white hover:bg-[#fef2f2] text-[#dc2626] cursor-pointer"
                              >
                                Remove
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            title="View Submitted Application PDF"
                            onClick={() => setPdfApp(a)}
                            className="pk-btn pk-btn-sm border border-[#cbd5e1] bg-white hover:bg-[#f8fafc] text-[#475569] px-2 cursor-pointer"
                          >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                            </svg>
                          </button>
                        </div>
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

      {/* SIMULATED PAYMENT GATEWAY MODAL */}
      {payApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pk-modal-backdrop">
          <div className="bg-white w-full max-w-md pk-modal overflow-y-auto">
            <div className="bg-[#0f172a] text-white px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold">
                <span>🛡</span>
                <span>Simulated Payment Gateway</span>
              </div>
              <button
                type="button"
                onClick={() => setPayApp(null)}
                className="text-white/70 hover:text-white text-xl leading-none cursor-pointer"
              >
                ×
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="text-center space-y-1">
                <div className="text-xs text-[#64748b]">
                  APP-{payApp.id} • {payApp.category_name}
                </div>
                <div className="text-3xl font-extrabold text-[#0f766e]">
                  ₹{Number(payApp.payable_amount || 0).toLocaleString("en-IN")}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1e293b] mb-1.5">
                  Payment Method
                </label>
                <select
                  className="pk-input w-full bg-white text-xs"
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value)}
                >
                  <option>UPI (Google Pay / PhonePe)</option>
                  <option>Credit / Debit Card</option>
                  <option>NetBanking</option>
                </select>
              </div>

              {payError && (
                <div className="bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] rounded-[9px] px-3 py-2 text-xs">
                  {payError}
                </div>
              )}

              <div className="space-y-2.5 pt-1">
                <button
                  type="button"
                  disabled={paying}
                  onClick={() => handleSimulatePay("success")}
                  className="w-full pk-btn bg-[#15803d] hover:bg-[#166534] text-white py-2.5 text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {paying ? "Processing..." : "✓ Simulate Payment Success"}
                </button>
                <button
                  type="button"
                  disabled={paying}
                  onClick={() => handleSimulatePay("failure")}
                  className="w-full pk-btn border border-[#fecaca] bg-white hover:bg-[#fef2f2] text-[#dc2626] py-2.5 text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  ⊗ Simulate Payment Failure
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TRACK APPLICATION MODAL */}
      {trackApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pk-modal-backdrop">
          <div className="bg-white w-full max-w-3xl pk-modal flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e2e8f0]">
              <h3 className="text-base font-bold text-[#0f172a]">
                Track Application APP-{trackApp.id} ({getApplicationStatusMeta(trackApp.status).label})
              </h3>
              <button
                type="button"
                onClick={() => setTrackApp(null)}
                className="text-[#64748b] hover:text-[#0f172a] text-xl leading-none cursor-pointer"
              >
                ×
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              <div>
                <h4 className="font-bold text-[#0f172a] text-sm mb-3">Status Timeline</h4>
                {trackApp.timeline?.length === 0 ? (
                  <p className="text-[#64748b]">No timeline events yet.</p>
                ) : (
                  <div className="pk-timeline pl-4 space-y-4">
                    {trackApp.timeline.map((t) => (
                      <div key={t.id} className="relative">
                        <div className="pk-timeline-dot absolute -left-[23px] top-1" />
                        <div className="font-bold text-[#0f172a]">
                          {t.remarks || t.event}
                        </div>
                        <div className="text-[#64748b] mt-0.5">
                          {t.actor_name || "System"} • {formatDateTime(t.created_at)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h4 className="font-bold text-[#0f172a] text-sm mb-2">Uploaded Documents</h4>
                {trackApp.documents?.length === 0 ? (
                  <p className="text-[#64748b]">No documents uploaded.</p>
                ) : (
                  <div className="space-y-2">
                    {trackApp.documents.map((d) => {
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
                              {d.file_name || getFileName(d.file_path)}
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

              {trackApp.queries?.length > 0 && (
                <div className="border border-[#e2e8f0] rounded-[10px] p-4 space-y-2">
                  <h4 className="font-bold text-[#0f172a] text-sm">Query &amp; Clarification Tracking</h4>
                  <div className="space-y-2">
                    {trackApp.queries.map((q) => (
                      <div key={q.id} className="border border-[#e2e8f0] rounded-[8px] p-2.5 bg-[#f8fafc] flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold mr-2 ${q.sender_role === "agent"
                              ? "bg-[#fee2e2] text-[#b91c1c]"
                              : "bg-[#d1fae5] text-[#065f46]"
                            }`}>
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

              {trackApp.status === "query" && (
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
                        <option value="Query Supporting Document">Query Supporting Document</option>
                        <option value="PAN Card">PAN Card</option>
                        <option value="Aadhaar / ID Proof">Aadhaar / ID Proof</option>
                        <option value="Income Proof">Income Proof</option>
                        <option value="Bank Cancelled Cheque">Bank Cancelled Cheque</option>
                        <option value="Address Proof">Address Proof</option>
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

              {trackApp.status === "rejected" && trackApp.reject_reason && (
                <div className="border border-[#fecaca] bg-[#fef2f2] rounded-[10px] p-3.5 text-[#991b1b]">
                  <strong>Rejection Reason:</strong> {trackApp.reject_reason}
                </div>
              )}
            </div>

            <div className="flex justify-end px-6 py-3.5 border-t border-[#e2e8f0] bg-[#f8fafc]">
              <button
                type="button"
                onClick={() => setTrackApp(null)}
                className="pk-btn bg-[#64748b] hover:bg-[#475569] text-white px-4 py-2 text-xs cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      <ApplicationPdfModal
        application={pdfApp}
        onClose={() => setPdfApp(null)}
      />
      <ConfirmModal
        open={Boolean(confirmRemove)}
        title="Remove Draft Application"
        message={
          confirmRemove
            ? `Are you sure you want to remove draft application APP-${confirmRemove.id} (${confirmRemove.policy_name})?`
            : ""
        }
        confirmText="Remove"
        variant="danger"
        onCancel={() => setConfirmRemove(null)}
        onConfirm={async () => {
          const id = confirmRemove?.id;
          setConfirmRemove(null);
          if (id) await handleRemoveDraft(id);
        }}
      />
    </div>
  );
}
