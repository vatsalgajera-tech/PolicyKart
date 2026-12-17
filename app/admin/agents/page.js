"use client";

import { useEffect, useMemo, useState } from "react";
import ConfirmModal from "@/components/ui/ConfirmModal";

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
  const [companyFilter, setCompanyFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [modalMode, setModalMode] = useState("verify");
  const [updating, setUpdating] = useState(false);
  const [confirmState, setConfirmState] = useState(null);

  const [addOpen, setAddOpen] = useState(false);
  const [companies, setCompanies] = useState([]);
  const [regFee, setRegFee] = useState(1500);
  const [selectedCompanies, setSelectedCompanies] = useState({});
  const [agName, setAgName] = useState("");
  const [agEmail, setAgEmail] = useState("");
  const [agMobile, setAgMobile] = useState("");
  const [agLicense, setAgLicense] = useState("");
  const [agAgency, setAgAgency] = useState("");
  const [agAddress, setAgAddress] = useState("");
  const [agPassword, setAgPassword] = useState("");
  const [agKycFile, setAgKycFile] = useState(null);
  const [addError, setAddError] = useState("");
  const [addSaving, setAddSaving] = useState(false);
  const [consent, setConsent] = useState(false);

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
    fetch("/api/v1/public/onboarding-meta")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.companies)) setCompanies(d.companies);
        if (d.registrationFee) setRegFee(d.registrationFee);
      })
      .catch(() => { });
  }, []);

  function openAddAgent() {
    setAgName("");
    setAgEmail("");
    setAgMobile("");
    setAgLicense("");
    setAgAgency("");
    setConsent(false);
    setAgAddress("");
    setAgPassword("");
    setAgKycFile(null);
    setSelectedCompanies({});
    setAddError("");
    setAddOpen(true);
  }

  function handleAutofillAgent() {
    const rand = Math.floor(1000 + Math.random() * 9000);
    setAgName("Rohan Sharma");
    setAgEmail(`rohan.sharma${rand}@agency.com`);
    setAgMobile(`98${Math.floor(10000000 + Math.random() * 89999999)}`);
    setAgLicense(`IRDAI-AGT-${rand}1`);
    setAgAgency("Sharma FinServe Advisory");
    setAgAddress("304, Titanium Business Park, SG Highway, Ahmedabad - 380054");
    setAgPassword("Agent@123");
    const demo = {};
    companies.slice(0, 2).forEach((c, idx) => {
      demo[c.id] = `PK-${c.id}-${rand + idx}`;
    });
    setSelectedCompanies(demo);
    setAddError("");
  }

  async function handleAddAgentSubmit(e) {
    e.preventDefault();
    setAddError("");
    const chosen = Object.entries(selectedCompanies).map(([companyId, agentCode]) => ({
      companyId: Number(companyId),
      agentCode: agentCode.trim(),
    }));
    if (chosen.length === 0) {
      setAddError("Please select at least one insurance company.");
      return;
    }
    setAddSaving(true);
    try {
      const fd = new FormData();
      fd.append("name", agName);
      fd.append("email", agEmail);
      fd.append("mobile", agMobile);
      fd.append("licenseNo", agLicense);
      fd.append("agencyName", agAgency);
      fd.append("address", agAddress);
      fd.append("password", agPassword);
      if (agKycFile) fd.append("kycFile", agKycFile);
      fd.append("companies", JSON.stringify(chosen));

      const res = await fetch("/api/v1/auth/register", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setAddError(data.message || "Failed to add agent.");
        return;
      }
      setAddOpen(false);
      await loadAgents();
    } finally {
      setAddSaving(false);
    }
  }

  const filtered = useMemo(() => {
    return agents.filter((a) => {
      const statusMatch =
        activeTab === "All" ||
        (a.agent_status || "").toLowerCase() === activeTab.toLowerCase();
      const compMatch =
        companyFilter === "all" ||
        a.companies?.some((c) => String(c.company_id) === companyFilter);

      const q = search.trim().toLowerCase();
      if (!q) return statusMatch && compMatch;
      const agency = a.basic_details?.agencyName || "";
      return (
        statusMatch &&
        compMatch &&
        (a.name?.toLowerCase().includes(q) ||
          a.email?.toLowerCase().includes(q) ||
          a.mobile?.toLowerCase().includes(q) ||
          a.license_no?.toLowerCase().includes(q) ||
          agency.toLowerCase().includes(q))
      );
    });
  }, [agents, activeTab, companyFilter, search]);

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
      <div>
        <h1 className="text-xl font-bold text-[#0f172a]">Agent Verification</h1>
        <p className="text-xs text-[#64748b] mt-1">
          Review IRDAI licenses, KYC documents, and company partnerships for onboarding agents.
        </p>
      </div>
      {/* Top Filter & Search Bar */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1 max-w-3xl">
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1">Status</label>
            <select
              className="pk-input w-full bg-white text-xs"
              value={activeTab}
              onChange={(e) => setActiveTab(e.target.value)}
            >
              {STATUS_TABS.map((tab) => (
                <option key={tab} value={tab}>{tab}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1">Company</label>
            <select
              className="pk-input w-full bg-white text-xs"
              value={companyFilter}
              onChange={(e) => setCompanyFilter(e.target.value)}
            >
              <option value="all">All Companies</option>
              {companies.map((c) => (
                <option key={c.id} value={String(c.id)}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1">Search</label>
            <input
              className="pk-input w-full text-xs bg-white"
              placeholder="Name, email, mobile..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveTab("All");
              setCompanyFilter("all");
              setSearch("");
            }}
            className="pk-btn border border-[#cbd5e1] bg-white hover:bg-[#f8fafc] text-[#475569] px-3.5 py-2 text-xs cursor-pointer"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={openAddAgent}
            className="pk-btn pk-btn-primary px-4 py-2 text-xs shrink-0 cursor-pointer"
          >
            + Add Agent
          </button>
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
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-[#64748b]">
                    Loading agents...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-[#64748b]">
                    No agents found.
                  </td>
                </tr>
              ) : (
                filtered.map((a) => {
                  const totalComp = a.companies?.length || 0;
                  const approvedComp =
                    a.companies?.filter((c) => c.status === "approved").length || 0;
                  const totalDocs = 1 + totalComp;
                  const approvedDocs = (a.kyc_status === "approved" ? 1 : 0) + approvedComp;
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
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${a.agent_status === "rejected"
                            ? "bg-[#fee2e2] border-[#fecaca] text-[#991b1b]"
                            : "bg-[#f8fafc] border-[#e2e8f0] text-[#334155]"
                            }`}
                        >
                          {approvedDocs}/{totalDocs} Approved
                        </span>
                      </td>
                      <td>
                        <StatusBadge status={a.reg_fee_status === "success" ? "Success" : "Pending"} />
                      </td>
                      <td>
                        <StatusBadge status={a.agent_status || "pending"} />
                      </td>
                      <td className="text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setModalMode("view");
                              setSelected(a);
                            }}
                            className="pk-btn pk-btn-sm border border-[#cbd5e1] text-[#334155] hover:bg-[#f1f5f9] cursor-pointer"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setModalMode("verify");
                              setSelected(a);
                            }}
                            className="pk-btn pk-btn-sm pk-btn-outline-primary cursor-pointer"
                          >
                            Verify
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
              {modalMode === "view" && (
                <>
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
                </>
              )}

              {/* KYC Document Row */}
              <div className="border border-[#e2e8f0] rounded-[12px] px-4 py-3 flex flex-wrap items-center justify-between gap-3 bg-[#f8fafc]">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="font-semibold text-[#0f172a]">License / KYC Document:</span>
                  <span className="text-[#334155]">{selected.kyc_file || "Not uploaded"}</span>
                  <StatusBadge status={selected.kyc_status || "pending"} />
                </div>
                {modalMode === "verify" && selected.kyc_status === "pending" && selected.agent_status !== "rejected" && (
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={updating}
                      onClick={() => updateAgent(selected.id, { kycStatus: "approved" })}
                      className="pk-btn pk-btn-sm pk-btn-primary cursor-pointer"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={updating}
                      onClick={() => updateAgent(selected.id, { kycStatus: "rejected" })}
                      className="pk-btn pk-btn-sm pk-btn-warning cursor-pointer"
                    >
                      Reject
                    </button>
                  </div>
                )}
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
                              {c.status === "approved" ? (
                                <span className="text-xs font-semibold text-[#065f46]">
                                  Approved
                                </span>
                              ) : c.status === "rejected" ? (
                                <span className="text-xs font-semibold text-[#991b1b]">
                                  Rejected
                                </span>
                              ) : selected.agent_status === "rejected" ? (
                                <span className="text-xs text-[#64748b]">—</span>
                              ) : modalMode === "view" ? (
                                <span className="text-xs text-[#64748b] capitalize">{c.status}</span>
                              ) : (
                                <div className="inline-flex items-center gap-1.5">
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
                {modalMode === "view" ? null : selected.agent_status === "rejected" ? (
                  <span className="text-s font-semibold text-[#991b1b]">
                    Registration application is rejected.
                  </span>
                ) : selected.agent_status === "approved" ? (
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() =>
                      setConfirmState({
                        title: "Suspend Agent",
                        message: `Are you sure you want to suspend "${selected.name}"?`,
                        confirmText: "Suspend",
                        variant: "danger",
                        onConfirm: () => updateAgent(selected.id, { agentStatus: "suspended" }),
                      })
                    }
                    className="pk-btn pk-btn-warning px-4 py-2 text-xs cursor-pointer"
                  >
                    Suspend
                  </button>
                ) : selected.agent_status === "suspended" ? (
                  <button
                    type="button"
                    disabled={updating}
                    onClick={() =>
                      setConfirmState({
                        title: "Reactivate Agent",
                        message: `Are you sure you want to reactivate "${selected.name}"?`,
                        confirmText: "Reactivate",
                        variant: "primary",
                        onConfirm: () => updateAgent(selected.id, { agentStatus: "approved" }),
                      })
                    }
                    className="pk-btn pk-btn-primary px-4 py-2 text-xs cursor-pointer"
                  >
                    Reactivate
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={
                        updating ||
                        selected.reg_fee_status !== "success" ||
                        selected.kyc_status !== "approved" ||
                        !selected.companies?.length ||
                        !selected.companies.every((c) => c.status === "approved")
                      }
                      title="Requires paid registration fee, approved KYC, and all companies approved"
                      onClick={() => updateAgent(selected.id, { agentStatus: "approved" })}
                      className="pk-btn pk-btn-primary px-4 py-2 text-xs cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Approve Agent
                    </button>
                    <button
                      type="button"
                      disabled={updating}
                      onClick={() => updateAgent(selected.id, { agentStatus: "rejected" })}
                      className="pk-btn border border-[#fecaca] bg-[#fef2f2] text-[#991b1b] px-4 py-2 text-xs cursor-pointer"
                    >
                      Reject
                    </button>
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

      {/* Add Agent Modal */}
      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pk-modal-backdrop">
          <div className="bg-white w-full max-w-3xl pk-modal flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e2e8f0]">
              <h2 className="text-lg font-bold text-[#0f172a]">Add New Agent</h2>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="text-[#64748b] hover:text-[#0f172a] text-xl leading-none cursor-pointer"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleAddAgentSubmit} className="p-6 overflow-y-auto space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1">Full Name *</label>
                  <input className="pk-input w-full" value={agName} onChange={(e) => setAgName(e.target.value)} required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1">Email ID *</label>
                  <input type="email" className="pk-input w-full" value={agEmail} onChange={(e) => setAgEmail(e.target.value)} required />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1">Mobile *</label>
                  <input className="pk-input w-full" value={agMobile} onChange={(e) => setAgMobile(e.target.value)} required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1">IRDAI License *</label>
                  <input className="pk-input w-full" value={agLicense} onChange={(e) => setAgLicense(e.target.value)} required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1">Agency Name</label>
                  <input className="pk-input w-full" value={agAgency} onChange={(e) => setAgAgency(e.target.value)} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1">Office Address *</label>
                  <input className="pk-input w-full" value={agAddress} onChange={(e) => setAgAddress(e.target.value)} required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1">Password *</label>
                  <input type="password" className="pk-input w-full" value={agPassword} onChange={(e) => setAgPassword(e.target.value)} required />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1e293b] mb-1">License / KYC Document (PDF/JPG/PNG) *</label>
                <input
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={(e) => setAgKycFile(e.target.files?.[0] || null)}
                  className="block w-full text-xs text-[#64748b] border border-[#cbd5e1] rounded-[9px] file:mr-3 file:py-2 file:px-3 file:border-0 file:border-r file:border-[#cbd5e1] file:bg-[#f8fafc] file:text-[#0f172a] file:font-medium cursor-pointer"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1e293b] mb-2">Select Insurance Companies &amp; Agent Code *</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {companies.map((c) => {
                    const checked = selectedCompanies[c.id] !== undefined;
                    return (
                      <div key={c.id} className={`rounded-[10px] border p-3 ${checked ? "border-[#0f766e] bg-[#f0fdfa]/50" : "border-[#e2e8f0]"}`}>
                        <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#0f172a]">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSelectedCompanies((prev) => {
                                const next = { ...prev };
                                if (next[c.id] !== undefined) delete next[c.id];
                                else next[c.id] = "";
                                return next;
                              })
                            }
                            className="w-4 h-4 accent-[#0f766e]"
                          />
                          <span>{c.name}</span>
                        </label>
                        {checked && (
                          <input
                            className="pk-input w-full mt-2 text-xs"
                            placeholder="Agent Code"
                            value={selectedCompanies[c.id]}
                            onChange={(e) => setSelectedCompanies((prev) => ({ ...prev, [c.id]: e.target.value }))}
                            required
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
              {/* Declaration & Consent */}
              <label className="flex items-start gap-2.5 text-xs text-[#334155] cursor-pointer select-none bg-[#f8fafc] border border-[#e2e8f0] rounded-[10px] p-3.5">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-[#cbd5e1] accent-[#0f766e]"
                  required
                />
                <span>
                  I hereby declare that all personal details, IRDAI license information, and KYC documents submitted are true and accurate. I agree to PolicyKart&apos;s onboarding terms and verification policy.
                </span>
              </label>


              {addError && (
                <div className="bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] rounded-[9px] px-3 py-2 text-xs">
                  {addError}
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={handleAutofillAgent}
                  className="pk-btn border border-[#0f766e] bg-[#f0fdfa] hover:bg-[#ccfbf1] text-[#0f766e] px-4 py-2 text-xs cursor-pointer"
                >
                  Autofill Demo
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAddOpen(false)}
                    className="pk-btn bg-[#64748b] hover:bg-[#475569] text-white px-4 py-2 text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={addSaving}
                    className="pk-btn pk-btn-primary px-4 py-2 text-xs cursor-pointer disabled:opacity-60"
                  >
                    {addSaving ? "Saving..." : `Pay ₹${regFee.toLocaleString("en-IN")} & Add Agent`}
                  </button>
                </div>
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
