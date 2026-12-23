"use client";

import { useEffect, useMemo, useState } from "react";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Pagination, { usePagination } from "@/components/ui/Pagination";

const TABS = ["All", "Pending", "Approved", "Rejected"];

function RequestBadge({ status }) {
  const s = (status || "pending").toLowerCase();
  const cls =
    s === "approved"
      ? "bg-[#d1fae5] text-[#065f46] border border-[#a7f3d0]"
      : s === "rejected"
      ? "bg-[#fee2e2] text-[#991b1b] border border-[#fecaca]"
      : "bg-[#f3e8ff] text-[#6b21a8] border border-[#d8b4fe]";
  return (
    <span className={`pk-badge ${cls}`}>
      {s.charAt(0).toUpperCase() + s.slice(1)}
    </span>
  );
}

export default function AdminCompanyRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("All");
  const [search, setSearch] = useState("");
  const [updatingKey, setUpdatingKey] = useState("");
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [confirmState, setConfirmState] = useState(null);
  const [error, setError] = useState("");

  async function loadRequests() {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/admin/company-requests");
      const data = await res.json();
      if (Array.isArray(data.requests)) setRequests(data.requests);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetch("/api/v1/admin/company-requests")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.requests)) setRequests(data.requests);
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    return requests.filter((r) => {
      const tabMatch =
        activeTab === "All" ||
        (r.status || "").toLowerCase() === activeTab.toLowerCase();
      const q = search.trim().toLowerCase();
      if (!q) return tabMatch;
      return (
        tabMatch &&
        (r.agent_name?.toLowerCase().includes(q) ||
          r.agent_email?.toLowerCase().includes(q) ||
          r.agent_user_code?.toLowerCase().includes(q) ||
          r.company_name?.toLowerCase().includes(q) ||
          r.agent_code?.toLowerCase().includes(q))
      );
    });
  }, [requests, activeTab, search]);

  const { pagedItems: pagedRequests, paginationProps } = usePagination(filtered);

  async function handleDecision(agentId, companyId, status, reason = null) {
    const key = `${agentId}-${companyId}`;
    setUpdatingKey(key);
    setError("");
    try {
      const res = await fetch("/api/v1/admin/company-requests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentId, companyId, status, rejectReason: reason }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Failed to update request.");
        return;
      }
      setRejectTarget(null);
      setRejectReason("");
      await loadRequests();
    } finally {
      setUpdatingKey("");
    }
  }

  return (
    <div className="max-w-[1520px] mx-auto space-y-5 flex-1 flex flex-col">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0f172a]">Agent Company Requests</h1>
          <p className="text-xs text-[#64748b] mt-1">
            Review agent partnership requests for insurance companies and approve or reject them.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex flex-wrap items-center gap-1 bg-[#f1f5f9] p-1 rounded-[10px] border border-[#e2e8f0]">
            {TABS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setActiveTab(t)}
                className={`px-3 py-1.5 rounded-[8px] text-xs font-semibold cursor-pointer ${
                  activeTab === t ? "bg-white text-[#0f766e] shadow-sm" : "text-[#64748b]"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <input
            className="pk-input bg-white text-xs w-full sm:w-56"
            placeholder="Search agent, company, code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {error && (
        <div className="bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] rounded-[9px] px-3.5 py-2.5 text-xs font-medium">
          {error}
        </div>
      )}

      <div className="pk-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse pk-table">
            <thead>
              <tr>
                <th>Agent Details</th>
                <th>IRDAI License</th>
                <th>Requested Company</th>
                <th>Agent Code</th>
                <th>Status</th>
                <th>Requested On</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-[#64748b]">
                    Loading company requests...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-[#64748b]">
                    No company requests found.
                  </td>
                </tr>
              ) : (
                pagedRequests.map((r) => {
                  const key = `${r.agent_id}-${r.company_id}`;
                  const busy = updatingKey === key;
                  return (
                    <tr key={key}>
                      <td>
                        <div className="font-semibold text-[#0f172a]">
                          {r.agent_name}{" "}
                          <span className="text-xs font-normal text-[#0f766e]">({r.agent_user_code})</span>
                        </div>
                        <div className="text-xs text-[#64748b]">
                          {r.agent_email} • {r.agent_mobile || "—"}
                        </div>
                      </td>
                      <td>
                        <div className="text-xs font-medium text-[#0f172a]">{r.agent_license_no || "—"}</div>
                        <div className="text-[11px] text-[#64748b] capitalize">
                          Agent: {r.agent_status || "pending"}
                        </div>
                      </td>
                      <td>
                        <div className="font-semibold text-[#0f172a]">{r.company_name}</div>
                        <div className="text-xs text-[#64748b]">
                          {r.company_short_code} • {r.company_irdai_reg_no}
                        </div>
                      </td>
                      <td className="font-mono text-xs text-[#be185d]">{r.agent_code || "—"}</td>
                      <td>
                        <RequestBadge status={r.status} />
                        {r.status === "rejected" && r.reject_reason && (
                          <div className="text-[11px] text-[#991b1b] mt-1 max-w-[220px] truncate" title={r.reject_reason}>
                            {r.reject_reason}
                          </div>
                        )}
                      </td>
                      <td className="text-xs text-[#64748b]">
                        {r.updated_at ? new Date(r.updated_at).toLocaleDateString("en-IN") : "—"}
                      </td>
                      <td className="text-right">
                        {r.status === "pending" ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                setConfirmState({
                                  title: "Approve Company Request",
                                  message: `Approve "${r.agent_name}"'s partnership request for "${r.company_name}"?`,
                                  confirmText: "Approve",
                                  variant: "primary",
                                  onConfirm: () => handleDecision(r.agent_id, r.company_id, "approved"),
                                })
                              }
                              className="pk-btn pk-btn-sm pk-btn-primary cursor-pointer disabled:opacity-60"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                setRejectTarget(r);
                                setRejectReason("");
                              }}
                              className="pk-btn pk-btn-sm pk-btn-warning cursor-pointer disabled:opacity-60"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-[#64748b] capitalize">{r.status}</span>
                        )}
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

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pk-modal-backdrop">
          <div className="bg-white w-full max-w-md pk-modal overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#e2e8f0]">
              <h3 className="text-base font-bold text-[#0f172a]">Reject Company Request</h3>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="text-[#64748b] hover:text-[#0f172a] text-xl leading-none cursor-pointer"
              >
                ×
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleDecision(rejectTarget.agent_id, rejectTarget.company_id, "rejected", rejectReason);
              }}
              className="p-5 space-y-4"
            >
              <p className="text-xs text-[#475569]">
                Rejecting <strong>{rejectTarget.agent_name}</strong>&apos;s request for{" "}
                <strong>{rejectTarget.company_name}</strong>. The agent will see this reason and can re-apply.
              </p>
              <div>
                <label className="block text-xs font-semibold text-[#1e293b] mb-1.5">
                  Rejection Reason *
                </label>
                <textarea
                  rows={3}
                  className="pk-input w-full"
                  placeholder="Enter reason (e.g. Invalid agent code for this insurer)"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  required
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  className="pk-btn border border-[#cbd5e1] bg-white text-[#475569] px-4 py-2 text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={Boolean(updatingKey)}
                  className="pk-btn pk-btn-warning px-4 py-2 text-xs cursor-pointer disabled:opacity-60"
                >
                  Confirm Reject
                </button>
              </div>
            </form>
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
