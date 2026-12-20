"use client";

import { useEffect, useMemo, useState } from "react";
import { getApplicationStatusMeta } from "@/lib/statuses";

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

export default function AgentApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");

  const [selected, setSelected] = useState(null);
  const [pdfApp, setPdfApp] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [docBusyId, setDocBusyId] = useState(null);
  const [actionMode, setActionMode] = useState("");
  const [noteText, setNoteText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  async function loadApplications() {
    try {
      const res = await fetch("/api/v1/agent/applications");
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
    fetch("/api/v1/agent/applications")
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
        a.policy_name?.toLowerCase().includes(q) ||
        `app-${a.id}`.includes(q)
      );
    });
  }, [applications, tab, search]);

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

  async function handleReviewAction(action) {
    if (!selected) return;
    setError("");
    if (action === "query" && !noteText.trim()) {
      setError("Please enter a query message for the customer.");
      return;
    }
    if (action === "reject" && !noteText.trim()) {
      setError("Please enter a rejection reason.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/v1/agent/applications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          applicationId: selected.id,
          action,
          message: action === "query" ? noteText.trim() : undefined,
          reason: action === "reject" ? noteText.trim() : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Failed to update application.");
        return;
      }
      setSelected(null);
      setActionMode("");
      setNoteText("");
      const msg =
        action === "query"
          ? "Query sent to customer!"
          : action === "approve"
            ? "Application approved & policy issued!"
            : "Application rejected!";
      setToast(msg);
      setTimeout(() => setToast(""), 3500);
      await loadApplications();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-[1520px] mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0f172a]">Customer Applications</h1>
          <p className="text-xs text-[#64748b] mt-1">
            Review submitted proposals, verify documents, raise queries, or approve and issue policies.
          </p>
        </div>
      </div>

      {/* Filter Tabs & Search */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: "all", label: "All" },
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
              className={`px-3.5 py-1.5 rounded-[9px] text-xs font-semibold cursor-pointer transition ${tab === t.key
                ? "bg-[#0f766e] text-white shadow-sm"
                : "bg-white border border-[#e2e8f0] text-[#334155] hover:bg-[#f8fafc]"
                }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <input
          className="pk-input text-xs bg-white w-full sm:w-64"
          placeholder="Search customer, policy, APP-ID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="pk-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse pk-table">
            <thead>
              <tr>
                <th>App ID</th>
                <th>Customer</th>
                <th>Policy</th>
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
                filtered.map((a) => {
                  const st = getApplicationStatusMeta(a.status);
                  const isPaid = a.payment_status === "success";
                  return (
                    <tr key={a.id}>
                      <td className="font-bold text-[#0f172a] font-mono">APP-{a.id}</td>
                      <td>
                        <div className="font-semibold text-[#0f172a]">{a.customer_name}</div>
                        <div className="text-xs text-[#64748b]">{a.customer_mobile}</div>
                      </td>
                      <td>
                        <div className="font-semibold text-[#0f172a]">{a.policy_name}</div>
                        <div className="text-xs text-[#64748b]">
                          {a.company_name}
                          {a.policy_number ? ` • ${a.policy_number}` : ""}
                        </div>
                      </td>
                      <td>
                        <div className="font-bold text-[#0f172a]">
                          ₹{Number(a.payable_amount || 0).toLocaleString("en-IN")}
                        </div>
                        <div className={`text-[11px] font-semibold ${isPaid ? "text-[#059669]" : "text-[#64748b]"}`}>
                          {isPaid ? "Success" : "Unpaid"}
                        </div>
                      </td>
                      <td>
                        <span className={`pk-badge ${st.cls}`}>{st.label}</span>
                      </td>
                      <td className="text-xs text-[#64748b]">{formatDateTime(a.updated_at)}</td>
                      <td className="text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSelected(a);
                              setActionMode("");
                              setNoteText("");
                              setError("");
                            }}
                            className="pk-btn pk-btn-sm pk-btn-primary cursor-pointer"
                          >
                            Review
                          </button>
                          <button
                            type="button"
                            title="Generate Application PDF"
                            onClick={() => setPdfApp(a)}
                            className="pk-btn pk-btn-sm border border-[#cbd5e1] bg-white hover:bg-[#f8fafc] text-[#334155] cursor-pointer"
                          >
                            PDF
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

      {/* AGENT REVIEW MODAL */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pk-modal-backdrop">
          <div className="bg-white w-full max-w-3xl pk-modal flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e2e8f0] bg-[#f8fafc]">
              <div>
                <h2 className="text-base font-bold text-[#0f172a]">
                  Review APP-{selected.id} — {selected.customer_name}
                </h2>
                <p className="text-xs text-[#64748b]">
                  {selected.policy_name} • {selected.company_name}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPdfApp(selected)}
                  className="pk-btn pk-btn-sm border border-[#cbd5e1] bg-white hover:bg-[#f1f5f9] text-[#0f172a] cursor-pointer"
                >
                  🖨 Generate Application PDF
                </button>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="text-[#64748b] hover:text-[#0f172a] text-xl leading-none cursor-pointer px-1"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#f8fafc] border border-[#e2e8f0] rounded-[10px] p-3.5">
                <div>
                  <div className="text-[#64748b]">Status</div>
                  <div className="font-bold mt-0.5">{getApplicationStatusMeta(selected.status).label}</div>
                </div>
                <div>
                  <div className="text-[#64748b]">Sum Insured</div>
                  <div className="font-bold mt-0.5">₹{Number(selected.sum_insured || 0).toLocaleString("en-IN")}</div>
                </div>
                <div>
                  <div className="text-[#64748b]">Payable</div>
                  <div className="font-bold text-[#0f766e] mt-0.5">₹{Number(selected.payable_amount || 0).toLocaleString("en-IN")}</div>
                </div>
                <div>
                  <div className="text-[#64748b]">Payment</div>
                  <div className="font-bold mt-0.5">{selected.payment_status === "success" ? "Paid" : "Unpaid"}</div>
                </div>
              </div>

              <div>
                <h3 className="font-bold text-[#0f172a] text-sm mb-2">Proposal Summary</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 border border-[#e2e8f0] rounded-[10px] p-3.5">
                  <div><span className="text-[#64748b]">Name:</span> <strong>{selected.form_data?.firstName} {selected.form_data?.lastName}</strong></div>
                  <div><span className="text-[#64748b]">PAN:</span> <strong>{selected.form_data?.pan || "—"}</strong></div>
                  <div><span className="text-[#64748b]">Aadhaar:</span> <strong>{selected.form_data?.aadhaar || "—"}</strong></div>
                  <div><span className="text-[#64748b]">Income:</span> <strong>₹{Number(selected.form_data?.annualIncome || 0).toLocaleString("en-IN")}</strong></div>
                  <div><span className="text-[#64748b]">Nominee:</span> <strong>{selected.form_data?.nomineeName || "—"}</strong></div>
                  <div><span className="text-[#64748b]">City:</span> <strong>{selected.form_data?.city || "—"}</strong></div>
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
                              {d.file_name || getFileName(d.file_path)}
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
                            <button
                              type="button"
                              disabled={docBusyId === d.id || d.status === "approved"}
                              onClick={() => handleDocVerify(d.id, "approved")}
                              className="pk-btn pk-btn-sm bg-[#0f766e] hover:bg-[#115e59] text-white cursor-pointer disabled:opacity-45"
                            >
                              Verify
                            </button>
                            <button
                              type="button"
                              disabled={docBusyId === d.id || d.status === "rejected"}
                              onClick={() => handleDocVerify(d.id, "rejected")}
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

              {selected.timeline?.length > 0 && (
                <div className="border border-[#e2e8f0] rounded-[10px] p-4 space-y-3">
                  <h3 className="font-bold text-[#0f172a] text-sm">
                    Application &amp; Query Tracking
                  </h3>
                  <div className="pk-timeline pl-4 space-y-3">
                    {selected.timeline.map((t) => (
                      <div key={t.id} className="relative">
                        <div className="pk-timeline-dot absolute -left-[23px] top-1" />
                        <div className="font-bold text-[#0f172a]">{t.remarks || t.event}</div>
                        <div className="text-[#64748b] mt-0.5">
                          {t.actor_name || "System"} • {formatDateTime(t.created_at)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selected.queries?.length > 0 && (
                <div className="border border-[#fde68a] bg-[#fffbeb]/40 rounded-[10px] p-4 space-y-2">
                  <h3 className="font-bold text-[#0f172a] text-sm">Query &amp; Clarification Tracking</h3>
                  <div className="space-y-2">
                    {selected.queries.map((q) => (
                      <div key={q.id} className="border border-[#e2e8f0] rounded-[8px] p-2.5 bg-white flex items-center justify-between gap-2">
                        <div>
                          <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold mr-2 ${q.sender_role === "agent"
                            ? "bg-[#fee2e2] text-[#b91c1c]"
                            : "bg-[#d1fae5] text-[#065f46]"
                            }`}>
                            {q.sender_role === "agent" ? "Agent Query" : "Customer Reply"}
                          </span>
                          <span className="font-bold text-[#0f172a]">{q.sender_name}:</span>{" "}
                          <span className="text-[#334155]">{q.message}</span>
                        </div>
                        <span className="text-[11px] text-[#64748b] shrink-0">{formatDateTime(q.created_at)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {(actionMode === "query" || actionMode === "reject") && (
                <div className="space-y-2">
                  <label className="block font-bold text-[#0f172a]">
                    {actionMode === "query" ? "Query Message to Customer *" : "Rejection Reason *"}
                  </label>
                  <textarea
                    rows={2}
                    className="pk-input w-full"
                    placeholder={
                      actionMode === "query"
                        ? "e.g. Please upload a clearer copy of your PAN card..."
                        : "e.g. Eligibility criteria not met..."
                    }
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                  />
                </div>
              )}

              {error && (
                <div className="bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] rounded-[9px] px-3 py-2">
                  {error}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 px-6 py-3.5 border-t border-[#e2e8f0] bg-[#f8fafc]">
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="pk-btn border border-[#cbd5e1] bg-white text-[#334155] px-4 py-2 text-xs cursor-pointer"
              >
                Close
              </button>

              {selected.status !== "approved" && selected.status !== "rejected" && (
                <>
                  {actionMode === "query" ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleReviewAction("query")}
                      className="pk-btn bg-[#d97706] hover:bg-[#b45309] text-white px-4 py-2 text-xs cursor-pointer disabled:opacity-50"
                    >
                      {busy ? "Sending..." : "Send Query"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setActionMode("query");
                        setNoteText("");
                        setError("");
                      }}
                      className="pk-btn border border-[#fcd34d] bg-[#fffbeb] text-[#92400e] px-4 py-2 text-xs cursor-pointer"
                    >
                      Raise Query
                    </button>
                  )}

                  {actionMode === "reject" ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleReviewAction("reject")}
                      className="pk-btn pk-btn-warning px-4 py-2 text-xs cursor-pointer disabled:opacity-50"
                    >
                      {busy ? "Rejecting..." : "Confirm Reject"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setActionMode("reject");
                        setNoteText("");
                        setError("");
                      }}
                      className="pk-btn border border-[#fecaca] bg-[#fef2f2] text-[#dc2626] px-4 py-2 text-xs cursor-pointer"
                    >
                      Reject
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleReviewAction("approve")}
                    className="pk-btn pk-btn-primary px-4 py-2 text-xs cursor-pointer disabled:opacity-50"
                  >
                    {busy ? "Approving..." : "Approve & Issue Policy"}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SUBMITTED APPLICATION PDF MODAL */}
      {pdfApp && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 pk-modal-backdrop">
          <div className="bg-white w-full max-w-3xl pk-modal flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e2e8f0] pk-no-print">
              <div className="flex items-center gap-2 text-base font-bold text-[#0f172a]">
                <span className="text-[#dc2626]">📄</span>
                <span>Submitted Application PDF — APP-{pdfApp.id}</span>
              </div>
              <button
                type="button"
                onClick={() => setPdfApp(null)}
                className="text-[#64748b] hover:text-[#0f172a] text-xl leading-none cursor-pointer"
              >
                ×
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              <div>
                <h4 className="font-bold text-[#0f766e] text-sm border-b border-[#e2e8f0] pb-1.5 mb-3">
                  1. Personal Details
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div><div className="text-[#64748b]">Title</div><div className="font-bold">{pdfApp.form_data?.title || "—"}</div></div>
                  <div><div className="text-[#64748b]">First name</div><div className="font-bold">{pdfApp.form_data?.firstName || "—"}</div></div>
                  <div><div className="text-[#64748b]">Last name</div><div className="font-bold">{pdfApp.form_data?.lastName || "—"}</div></div>
                  <div><div className="text-[#64748b]">Father&apos;s / Spouse&apos;s name</div><div className="font-bold">{pdfApp.form_data?.fatherOrSpouseName || "—"}</div></div>
                  <div><div className="text-[#64748b]">Date of birth</div><div className="font-bold">{pdfApp.form_data?.dob || "—"}</div></div>
                  <div><div className="text-[#64748b]">Age / Gender</div><div className="font-bold">{pdfApp.form_data?.age || "—"} / {pdfApp.form_data?.gender || "—"}</div></div>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-[#0f766e] text-sm border-b border-[#e2e8f0] pb-1.5 mb-3">
                  2. Contact Details
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div><div className="text-[#64748b]">Mobile number</div><div className="font-bold">{pdfApp.form_data?.mobile || pdfApp.customer_mobile || "—"}</div></div>
                  <div><div className="text-[#64748b]">Email ID</div><div className="font-bold">{pdfApp.form_data?.email || pdfApp.customer_email || "—"}</div></div>
                  <div><div className="text-[#64748b]">Address</div><div className="font-bold">{pdfApp.form_data?.address || "—"}</div></div>
                  <div><div className="text-[#64748b]">City / State</div><div className="font-bold">{pdfApp.form_data?.city || "—"}, {pdfApp.form_data?.state || "—"}</div></div>
                  <div><div className="text-[#64748b]">PIN code</div><div className="font-bold">{pdfApp.form_data?.pinCode || "—"}</div></div>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-[#0f766e] text-sm border-b border-[#e2e8f0] pb-1.5 mb-3">
                  3. KYC, Occupation &amp; Policy Summary
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div><div className="text-[#64748b]">PAN number</div><div className="font-bold">{pdfApp.form_data?.pan || "—"}</div></div>
                  <div><div className="text-[#64748b]">Aadhaar number</div><div className="font-bold">{pdfApp.form_data?.aadhaar || "—"}</div></div>
                  <div><div className="text-[#64748b]">Occupation / Income</div><div className="font-bold">{pdfApp.form_data?.occupationType || "—"} (₹{Number(pdfApp.form_data?.annualIncome || 0).toLocaleString("en-IN")})</div></div>
                  <div><div className="text-[#64748b]">Nominee</div><div className="font-bold">{pdfApp.form_data?.nomineeName || "—"} ({pdfApp.form_data?.nomineeRelation || "—"})</div></div>
                  <div><div className="text-[#64748b]">Policy</div><div className="font-bold">{pdfApp.policy_name}</div></div>
                  <div><div className="text-[#64748b]">Status</div><div className="font-bold">{getApplicationStatusMeta(pdfApp.status).label}</div></div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 px-6 py-3.5 border-t border-[#e2e8f0] bg-[#f8fafc] pk-no-print">
              <button
                type="button"
                onClick={() => setPdfApp(null)}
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

      {/* DOCUMENT PREVIEW MODAL */}
      {previewDoc && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 pk-modal-backdrop">
          <div className="bg-white w-full max-w-4xl pk-modal flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#e2e8f0] bg-[#f8fafc]">
              <div>
                <h3 className="text-sm font-bold text-[#0f172a]">
                  {previewDoc.document_type} — {previewDoc.file_name || getFileName(previewDoc.file_path)}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={`${previewDoc.url}?download=1`}
                  className="pk-btn pk-btn-sm border border-[#cbd5e1] bg-white text-[#0f172a]"
                >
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
                <img
                  src={previewDoc.url}
                  alt={previewDoc.document_type}
                  className="max-h-[70vh] max-w-full rounded-lg shadow-sm"
                />
              ) : (
                <iframe
                  src={previewDoc.url}
                  title={previewDoc.document_type}
                  className="w-full h-[70vh] rounded-lg border border-[#cbd5e1] bg-white"
                />
              )}
            </div>
          </div>
        </div>
      )}
      {toast && (
        <div className="fixed bottom-5 right-5 z-[70] rounded-[10px] bg-[#f59e0b] text-[#0f172a] font-bold text-xs px-4 py-3 shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
