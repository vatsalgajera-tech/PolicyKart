"use client";

import { useEffect, useMemo, useState } from "react";

const STATUS_TABS = ["All", "Pending", "Approved", "Rejected", "Suspended"];

function StatusBadge({ status }) {
  const s = (status || "pending").toLowerCase();
  const styles = {
    approved: "bg-[#d1fae5] text-[#065f46] border border-[#a7f3d0]",
    paid: "bg-[#d1fae5] text-[#065f46] border border-[#a7f3d0]",
    success: "bg-[#d1fae5] text-[#065f46] border border-[#a7f3d0]",
    pending: "bg-[#fee2e2] text-[#991b1b] border border-[#fecaca]",
    rejected: "bg-[#fee2e2] text-[#991b1b] border border-[#fecaca]",
    suspended: "bg-[#e2e8f0] text-[#334155] border border-[#cbd5e1]",
  };
  const label = s.charAt(0).toUpperCase() + s.slice(1);
  return (
    <span className={`pk-badge ${styles[s] || styles.pending}`}>
      {label}
    </span>
  );
}

export default function AdminAgentsPage() {
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("All");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [updating, setUpdating] = useState(false);

  async function loadAgents() {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/admin/agents");
      const data = await res.json();
      if (Array.isArray(data.agents)) {
        setAgents(data.agents);
        if (selected) {
          const updated = data.agents.find((a) => a.id === selected.id);
          if (updated) setSelected(updated);
        }
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAgents();
  }, []);

  const filtered = useMemo(() => {
    return agents.filter((a) => {
      const statusMatch =
        activeTab === "All" ||
        (a.agent_status || "").toLowerCase() === activeTab.toLowerCase();
      const q = search.trim().toLowerCase();
      if (!q) return statusMatch;
      const agency = a.basic_details?.agencyName || "";
      return (
        statusMatch &&
        (a.name?.toLowerCase().includes(q) ||
          a.email?.toLowerCase().includes(q) ||
          a.mobile?.toLowerCase().includes(q) ||
          a.license_no?.toLowerCase().includes(q) ||
          agency.toLowerCase().includes(q))
      );
    });
  }, [agents, activeTab, search]);

  async function updateAgent(agentId, payload) {
    setUpdating(true);
    try {
      const res = await fetch(`/api/v1/admin/agents/${agentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        await loadAgents();
      }
    } finally {
      setUpdating(false);
    }
  }

  return (
    <div className="max-w-[1520px] mx-auto space-y-5">
      <h1 className="text-xl font-semibold">Agent Verification</h1>
      {/* Top Filter & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {STATUS_TABS.map((tab) => {
            const active = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`px-3.5 py-1.5 rounded-[8px] text-xs font-semibold transition whitespace-nowrap cursor-pointer ${active
                  ? "bg-[#0f766e] text-white shadow-sm"
                  : "text-[#1e293b] hover:bg-[#f1f5f9]"
                  }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5">
          <input
            className="pk-input w-full md:w-64 text-xs bg-white"
            placeholder="Search name, email, mobile..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Agents Table Card */}
      <div className="pk-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse pk-table">
            <thead>
              <tr>
                <th>Agent</th>
                <th>License / Agency</th>
                <th>Companies</th>
                <th>Reg Fee</th>
                <th>Premium Sold</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-[#64748b]">
                    Loading agents...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-[#64748b]">
                    No agents found.
                  </td>
                </tr>
              ) : (
                filtered.map((a) => {
                  const totalComp = a.companies?.length || 0;
                  const approvedComp =
                    a.companies?.filter((c) => c.status === "approved").length || 0;
                  const agency = a.basic_details?.agencyName || "Independent Advisor";
                  return (
                    <tr key={a.id}>
                      <td>
                        <div className="font-semibold text-[#0f172a]">{a.name}</div>
                        <div className="text-xs text-[#64748b]">
                          {a.email} • {a.mobile || "—"}
                        </div>
                      </td>
                      <td>
                        <div className="font-medium text-[#0f172a]">{a.license_no || "—"}</div>
                        <div className="text-xs text-[#64748b]">{agency}</div>
                      </td>
                      <td>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#f8fafc] border border-[#e2e8f0] text-[#334155]">
                          {approvedComp}/{totalComp} Approved
                        </span>
                      </td>
                      <td>
                        <StatusBadge status={a.reg_fee_status === "success" ? "Success" : "Pending"} />
                      </td>
                      <td className="font-semibold text-[#0f172a]">
                        ₹{Number(a.premium_sold || 0).toLocaleString("en-IN")}
                      </td>
                      <td>
                        <StatusBadge status={a.agent_status || "pending"} />
                      </td>
                      <td className="text-right">
                        <button
                          type="button"
                          onClick={() => setSelected(a)}
                          className="pk-btn pk-btn-sm pk-btn-outline-primary cursor-pointer"
                        >
                          View &amp; Verify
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

      {/* Agent Detail & Verification Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pk-modal-backdrop">
          <div className="bg-white w-full max-w-3xl pk-modal flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e2e8f0]">
              <h2 className="text-lg font-bold text-[#0f172a]">
                {selected.name} ({selected.user_code})
              </h2>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="text-[#64748b] hover:text-[#0f172a] text-xl leading-none cursor-pointer"
              >
                ×
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-5 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <div className="text-xs text-[#64748b] mb-1">Status</div>
                  <StatusBadge status={selected.agent_status || "pending"} />
                </div>
                <div>
                  <div className="text-xs text-[#64748b] mb-1">Email / Mobile</div>
                  <div className="font-semibold text-[#0f172a]">{selected.email}</div>
                  <div className="font-semibold text-[#0f172a]">{selected.mobile || "—"}</div>
                </div>
                <div>
                  <div className="text-xs text-[#64748b] mb-1">IRDAI License</div>
                  <div className="font-semibold text-[#0f172a]">{selected.license_no || "—"}</div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <div className="text-xs text-[#64748b] mb-1">Address</div>
                  <div className="text-[#1e293b]">
                    {selected.basic_details?.address || selected.basic_details?.city || "—"}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#64748b] mb-1">Registration Fee</div>
                  <div className="font-semibold text-[#0f172a]">
                    {selected.reg_fee_status === "success"
                      ? `Paid (₹${Number(selected.reg_fee_amount || 1500).toLocaleString("en-IN")})`
                      : "Pending"}
                  </div>
                </div>
              </div>

              {/* KYC Document Row */}
              <div className="border border-[#e2e8f0] rounded-[12px] px-4 py-3 flex items-center justify-between gap-3 bg-[#f8fafc]">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="font-semibold text-[#0f172a]">License / KYC Document:</span>
                  <span className="text-[#334155]">{selected.kyc_file || "Not uploaded"}</span>
                  <StatusBadge status={selected.kyc_status || "pending"} />
                </div>
              </div>

              {/* Company-by-Company Verification */}
              <div>
                <h3 className="text-sm font-bold text-[#0f172a] mb-2.5">
                  Company-by-Company Verification
                </h3>
                <div className="border border-[#e2e8f0] rounded-[12px] overflow-hidden">
                  <table className="w-full text-left border-collapse pk-table">
                    <thead>
                      <tr>
                        <th>Company</th>
                        <th>Agent Code</th>
                        <th>Status</th>
                        <th className="text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selected.companies?.length ? (
                        selected.companies.map((c) => (
                          <tr key={c.company_id}>
                            <td className="font-semibold text-[#0f172a]">{c.company_name}</td>
                            <td className="font-mono text-xs text-[#be185d]">{c.agent_code}</td>
                            <td>
                              <StatusBadge status={c.status} />
                            </td>
                            <td className="text-right">
                              {c.status === "rejected" ? (
                                <span className="text-xs font-semibold text-[#991b1b]">
                                  Rejected
                                </span>
                              ) : (
                                <div className="inline-flex items-center gap-1.5">
                                  {c.status !== "approved" && (
                                    <button
                                      type="button"
                                      disabled={updating}
                                      onClick={() =>
                                        updateAgent(selected.id, {
                                          companyId: c.company_id,
                                          companyStatus: "approved",
                                        })
                                      }
                                      className="pk-btn pk-btn-sm pk-btn-primary cursor-pointer"
                                    >
                                      Approve
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    disabled={updating}
                                    onClick={() =>
                                      updateAgent(selected.id, {
                                        companyId: c.company_id,
                                        companyStatus: "rejected",
                                      })
                                    }
                                    className="pk-btn pk-btn-sm pk-btn-warning cursor-pointer"
                                  >
                                    Reject
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={4} className="text-center py-4 text-xs text-[#64748b]">
                            No companies selected.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between px-6 py-3.5 border-t border-[#e2e8f0] bg-[#f8fafc]">
              <div className="flex items-center gap-2">
                {selected.agent_status === "rejected" ? (
                  <span className="text-xs font-semibold text-[#991b1b]">
                    Permanently rejected — agent must re-apply.
                  </span>
                ) : (
                  <>
                    {selected.agent_status !== "approved" && (
                      <button
                        type="button"
                        disabled={updating}
                        onClick={() => updateAgent(selected.id, { agentStatus: "approved" })}
                        className="pk-btn pk-btn-primary px-4 py-2 text-xs cursor-pointer"
                      >
                        Approve Agent
                      </button>
                    )}
                    {selected.agent_status !== "suspended" && (
                      <button
                        type="button"
                        disabled={updating}
                        onClick={() => updateAgent(selected.id, { agentStatus: "suspended" })}
                        className="pk-btn pk-btn-warning px-4 py-2 text-xs cursor-pointer"
                      >
                        Suspend
                      </button>
                    )}
                    {selected.agent_status === "pending" && (
                      <button
                        type="button"
                        disabled={updating}
                        onClick={() => updateAgent(selected.id, { agentStatus: "rejected" })}
                        className="pk-btn border border-[#fecaca] bg-[#fef2f2] text-[#991b1b] px-4 py-2 text-xs cursor-pointer"
                      >
                        Reject
                      </button>
                    )}
                  </>
                )}
              </div>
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
      )}
    </div>
  );
}
