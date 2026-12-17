"use client";

import { useEffect, useMemo, useState } from "react";

const TABS = ["All", "Active", "Deactivated", "Pending"];

export default function AdminCompaniesPage() {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("All");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [viewCompany, setViewCompany] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [shortCode, setShortCode] = useState("");
  const [irdaiRegNo, setIrdaiRegNo] = useState("");
  const [typesText, setTypesText] = useState("Life, Health");
  const [saving, setSaving] = useState(false);

  async function loadCompanies() {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/admin/companies");
      const data = await res.json();
      if (Array.isArray(data.companies)) setCompanies(data.companies);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCompanies();
  }, []);

  const filtered = useMemo(() => {
    return companies.filter((c) => {
      const tabMatch =
        activeTab === "All" ||
        (activeTab === "Active" && c.is_active) ||
        (activeTab === "Deactivated" && !c.is_active && c.verification_status === "verified") ||
        (activeTab === "Pending" && c.verification_status === "pending");

      const q = search.trim().toLowerCase();
      if (!q) return tabMatch;
      return (
        tabMatch &&
        (c.name?.toLowerCase().includes(q) ||
          c.short_code?.toLowerCase().includes(q) ||
          c.irdai_reg_no?.toLowerCase().includes(q))
      );
    });
  }, [companies, activeTab, search]);

  async function handleCreate(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const insurance_types = typesText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      const res = await fetch("/api/v1/admin/companies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          short_code: shortCode,
          irdai_reg_no: irdaiRegNo,
          insurance_types,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Failed to add company.");
        return;
      }
      setModalOpen(false);
      setName("");
      setShortCode("");
      setIrdaiRegNo("");
      await loadCompanies();
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(c) {
    setError("");
    await fetch(`/api/v1/admin/companies/${c.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        verification_status: "verified",
        is_active: !c.is_active,
      }),
    });
    await loadCompanies();
  }

  async function handleDelete(c) {
    setError("");
    const res = await fetch(`/api/v1/admin/companies/${c.id}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.message || "Cannot delete company.");
      return;
    }
    await loadCompanies();
  }

  return (
    <div className="max-w-[1520px] mx-auto space-y-5">
      <h1 className="text-xl font-bold">Company Verification</h1>

      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`px-3.5 py-1.5 rounded-[8px] text-xs font-semibold transition whitespace-nowrap cursor-pointer ${activeTab === tab
                  ? "bg-[#0f766e] text-white shadow-sm"
                  : "text-[#1e293b] hover:bg-[#f1f5f9]"
                }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5">
          <input
            className="pk-input w-full md:w-64 text-xs bg-white"
            placeholder="Search company, code, IRDAI..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="pk-btn pk-btn-primary px-4 py-2 text-xs shrink-0 cursor-pointer"
          >
            + Add Company
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] rounded-[9px] px-4 py-2.5 text-xs font-medium">
          {error}
        </div>
      )}

      <div className="pk-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse pk-table">
            <thead>
              <tr>
                <th>Company</th>
                <th>IRDAI Reg No</th>
                <th>Insurance Types</th>
                <th>Policies</th>
                <th>Agents</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-[#64748b]">
                    Loading companies...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-[#64748b]">
                    No companies found.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => {
                  const types = Array.isArray(c.insurance_types)
                    ? c.insurance_types.join(", ")
                    : "—";
                  return (
                    <tr key={c.id} className={!c.is_active ? "bg-[#fff5f5]/50" : ""}>
                      <td>
                        <div className="font-semibold text-[#0f172a]">{c.name}</div>
                        <div className="text-xs text-[#64748b]">{c.short_code || "—"}</div>
                      </td>
                      <td className="font-mono text-xs text-[#334155]">{c.irdai_reg_no}</td>
                      <td className="text-xs text-[#475569]">{types}</td>
                      <td className="font-semibold text-[#0f172a]">{c.policies_count}</td>
                      <td className="font-semibold text-[#0f766e]">{c.agents_count}</td>
                      <td>
                        <span
                          className={`pk-badge ${c.is_active
                              ? "bg-[#d1fae5] text-[#065f46] border border-[#a7f3d0]"
                              : "bg-[#fee2e2] text-[#991b1b] border border-[#fecaca]"
                            }`}
                        >
                          {c.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewCompany(c)}
                            className="pk-btn pk-btn-sm border border-[#cbd5e1] text-[#334155] hover:bg-[#f1f5f9] cursor-pointer"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleActive(c)}
                            className={`pk-btn pk-btn-sm cursor-pointer ${
                              c.is_active
                                ? "border border-[#f59e0b] text-[#d97706] hover:bg-[#fffbeb]"
                                : "border border-[#0f766e] text-[#0f766e] hover:bg-[#f0fdfa]"
                            }`}
                          >
                            {c.is_active ? "Deactivate" : "Activate"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(c)}
                            title="Delete Company"
                            className="pk-btn pk-btn-sm border border-[#fecaca] text-[#dc2626] hover:bg-[#fef2f2] px-2.5 cursor-pointer"
                          >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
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

      {viewCompany && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pk-modal-backdrop">
          <div className="bg-white w-full max-w-lg pk-modal overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e2e8f0]">
              <h3 className="text-base font-bold text-[#0f172a]">
                {viewCompany.name} ({viewCompany.short_code || "—"})
              </h3>
              <button
                type="button"
                onClick={() => setViewCompany(null)}
                className="text-[#64748b] hover:text-[#0f172a] text-xl leading-none cursor-pointer"
              >
                ×
              </button>
            </div>
            <div className="p-6 space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-[#64748b]">IRDAI Reg No</div>
                  <div className="font-mono font-semibold text-[#0f172a]">{viewCompany.irdai_reg_no}</div>
                </div>
                <div>
                  <div className="text-xs text-[#64748b]">Status</div>
                  <span
                    className={`pk-badge mt-0.5 ${
                      viewCompany.is_active
                        ? "bg-[#d1fae5] text-[#065f46] border border-[#a7f3d0]"
                        : "bg-[#fee2e2] text-[#991b1b] border border-[#fecaca]"
                    }`}
                  >
                    {viewCompany.is_active ? "Active" : "Inactive"}
                  </span>
                </div>
                <div className="col-span-2">
                  <div className="text-xs text-[#64748b]">Insurance Types</div>
                  <div className="font-medium text-[#1e293b]">
                    {Array.isArray(viewCompany.insurance_types) ? viewCompany.insurance_types.join(", ") : "—"}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#64748b]">Linked Policies</div>
                  <div className="font-semibold text-[#0f172a]">{viewCompany.policies_count}</div>
                </div>
                <div>
                  <div className="text-xs text-[#64748b]">Linked Agents</div>
                  <div className="font-semibold text-[#0f766e]">{viewCompany.agents_count}</div>
                </div>
                {viewCompany.deactivation_reason && (
                  <div className="col-span-2">
                    <div className="text-xs text-[#64748b]">Deactivation Reason</div>
                    <div className="text-xs text-[#991b1b]">{viewCompany.deactivation_reason}</div>
                  </div>
                )}
              </div>
            </div>
            <div className="flex justify-end px-6 py-3.5 border-t border-[#e2e8f0] bg-[#f8fafc]">
              <button
                type="button"
                onClick={() => setViewCompany(null)}
                className="pk-btn bg-[#64748b] hover:bg-[#475569] text-white px-4 py-2 text-xs cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pk-modal-backdrop">
          <div className="bg-white w-full max-w-md pk-modal overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#e2e8f0]">
              <h3 className="text-base font-bold text-[#0f172a]">Add Insurance Company</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-[#64748b] hover:text-[#0f172a] text-xl leading-none cursor-pointer"
              >
                ×
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#1e293b] mb-1.5">
                  Company Name <span className="text-[#dc2626]">*</span>
                </label>
                <input
                  className="pk-input w-full"
                  placeholder="e.g. LIC of India"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1.5">
                    Short Code
                  </label>
                  <input
                    className="pk-input w-full"
                    placeholder="e.g. LIC"
                    value={shortCode}
                    onChange={(e) => setShortCode(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1.5">
                    IRDAI Reg No <span className="text-[#dc2626]">*</span>
                  </label>
                  <input
                    className="pk-input w-full"
                    placeholder="e.g. IRDAI-512"
                    value={irdaiRegNo}
                    onChange={(e) => setIrdaiRegNo(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1e293b] mb-1.5">
                  Insurance Types (comma-separated)
                </label>
                <input
                  className="pk-input w-full"
                  placeholder="Life, Vehicle, Health"
                  value={typesText}
                  onChange={(e) => setTypesText(e.target.value)}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="pk-btn border border-[#cbd5e1] bg-white hover:bg-[#f8fafc] text-[#475569] px-4 py-2 text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="pk-btn pk-btn-primary px-4 py-2 text-xs cursor-pointer disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Add Company"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
