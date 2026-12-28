"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Pagination, { usePagination } from "@/components/ui/Pagination";

const TABS = ["All", "Approved", "Pending", "Rejected"];

export default function AgentCompaniesPage() {
  const [companies, setCompanies] = useState([]);
  const [available, setAvailable] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("All");
  const [search, setSearch] = useState("");

  const [reqOpen, setReqOpen] = useState(false);
  const [companyId, setCompanyId] = useState("");
  const [agentCode, setAgentCode] = useState("");
  const [reqError, setReqError] = useState("");
  const [saving, setSaving] = useState(false);

  async function loadData() {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/agent/companies");
      const d = await res.json();
      if (Array.isArray(d.companies)) setCompanies(d.companies);
      if (Array.isArray(d.availableCompanies)) {
        setAvailable(d.availableCompanies);
        setCompanyId(d.availableCompanies[0]?.id ? String(d.availableCompanies[0].id) : "");
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/v1/agent/companies")
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        if (Array.isArray(d.companies)) setCompanies(d.companies);
        if (Array.isArray(d.availableCompanies)) {
          setAvailable(d.availableCompanies);
          setCompanyId(d.availableCompanies[0]?.id ? String(d.availableCompanies[0].id) : "");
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
    return companies.filter((c) => {
      const tabMatch =
        activeTab === "All" ||
        (c.partnership_status || "").toLowerCase() === activeTab.toLowerCase();
      const q = search.trim().toLowerCase();
      if (!q) return tabMatch;
      return (
        tabMatch &&
        (c.name?.toLowerCase().includes(q) ||
          c.short_code?.toLowerCase().includes(q) ||
          c.agent_code?.toLowerCase().includes(q))
      );
    });
  }, [companies, activeTab, search]);

  const { pagedItems: pagedCompanies, paginationProps } = usePagination(filtered, 9);

  async function handleRequestSubmit(e) {
    e.preventDefault();
    setReqError("");
    setSaving(true);
    try {
      const res = await fetch("/api/v1/agent/companies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ company_id: Number(companyId), agent_code: agentCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReqError(data.message || "Failed to submit request.");
        return;
      }
      setReqOpen(false);
      setAgentCode("");
      await loadData();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-[1520px] mx-auto space-y-5 flex-1 flex flex-col">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0f172a]">Partner Companies</h1>
          <p className="text-xs text-[#64748b] mt-1">
            Track your approved, pending, and rejected insurer partnerships or request a new company.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            className="pk-input bg-white text-xs"
            value={activeTab}
            onChange={(e) => setActiveTab(e.target.value)}
          >
            {TABS.map((tab) => (
              <option key={tab} value={tab}>{tab}</option>
            ))}
          </select>
          <input
            className="pk-input bg-white text-xs w-44"
            placeholder="Company name, code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button
            type="button"
            onClick={() => {
              setActiveTab("All");
              setSearch("");
            }}
            className="pk-btn border border-[#cbd5e1] bg-white hover:bg-[#f8fafc] text-[#475569] px-3 py-2 text-xs cursor-pointer"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => {
              setReqError("");
              setReqOpen(true);
            }}
            className="pk-btn pk-btn-primary px-4 py-2 text-xs w-fit cursor-pointer"
          >
            + Request New Company
          </button>
        </div>
      </div>

      {loading ? (
        <div className="pk-card p-8 text-center text-sm text-[#64748b]">Loading companies...</div>
      ) : filtered.length === 0 ? (
        <div className="pk-card p-8 text-center text-sm text-[#64748b]">
          No companies found in this status.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {pagedCompanies.map((c) => {
            const st = (c.partnership_status || "pending").toLowerCase();
            const badgeCls =
              st === "approved"
                ? "bg-[#d1fae5] text-[#065f46] border border-[#a7f3d0]"
                : st === "rejected"
                  ? "bg-[#fee2e2] text-[#991b1b] border border-[#fecaca]"
                  : "bg-[#f3e8ff] text-[#6b21a8] border border-[#d8b4fe]";
            return (
              <div key={c.id} className="pk-card p-5 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-xs font-bold text-[#334155] bg-[#f8fafc] border border-[#e2e8f0] px-2.5 py-0.5 rounded">
                      {c.short_code || "PARTNER"}
                    </span>
                    <span className={`pk-badge ${badgeCls}`}>
                      {st.charAt(0).toUpperCase() + st.slice(1)}
                    </span>
                  </div>

                  <h2 className="text-base font-bold text-[#0f172a]">{c.name}</h2>
                  <div className="text-xs text-[#64748b] mt-1">
                    Agent Code: <span className="font-mono text-[#be185d]">{c.agent_code}</span>
                  </div>
                  <div className="text-xs text-[#64748b] mt-1">
                    {c.active_policies_count} Active Policies
                  </div>
                </div>

                {st === "approved" ? (
                  <Link
                    href="/agent/policies"
                    className="pk-btn pk-btn-outline-primary w-full py-2 text-xs text-center"
                  >
                    View Policies
                  </Link>
                ) : st === "rejected" ? (
                  <div className="space-y-2">
                    {c.reject_reason && (
                      <div className="text-xs text-[#991b1b] bg-[#fef2f2] border border-[#fecaca] rounded-[9px] px-3 py-2">
                        Reason: {c.reject_reason}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setCompanyId(String(c.id));
                        setAgentCode(c.agent_code || "");
                        setReqError("");
                        setReqOpen(true);
                      }}
                      className="pk-btn pk-btn-primary w-full py-2 text-xs cursor-pointer"
                    >
                      Re-apply
                    </button>
                  </div>
                ) : (
                  <div className="text-center text-xs font-medium text-[#6b21a8] bg-[#f3e8ff]/60 border border-[#d8b4fe] rounded-[9px] py-2">
                    Awaiting Admin Approval
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Pagination {...paginationProps} />

      {/* Request New Company Modal */}
      {reqOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pk-modal-backdrop">
          <div className="bg-white w-full max-w-md pk-modal overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#e2e8f0]">
              <h3 className="text-base font-bold text-[#0f172a]">Request New Company</h3>
              <button
                type="button"
                onClick={() => setReqOpen(false)}
                className="text-[#64748b] hover:text-[#0f172a] text-xl leading-none cursor-pointer"
              >
                ×
              </button>
            </div>
            <form onSubmit={handleRequestSubmit} className="p-5 space-y-4">
              {available.length === 0 ? (
                <p className="text-xs text-[#64748b]">
                  You have already requested or partnered with all active companies.
                </p>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-[#1e293b] mb-1.5">
                      Select Company *
                    </label>
                    <select
                      className="pk-input w-full bg-white"
                      value={companyId}
                      onChange={(e) => setCompanyId(e.target.value)}
                      required
                    >
                      {available.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1e293b] mb-1.5">
                      Your Agent Code for this Company *
                    </label>
                    <input
                      className="pk-input w-full"
                      placeholder="e.g. LIC-MUM-4410"
                      value={agentCode}
                      onChange={(e) => setAgentCode(e.target.value)}
                      required
                    />
                  </div>
                </>
              )}

              {reqError && (
                <div className="bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] rounded-[9px] px-3 py-2 text-xs">
                  {reqError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReqOpen(false)}
                  className="pk-btn border border-[#cbd5e1] bg-white text-[#475569] px-4 py-2 text-xs cursor-pointer"
                >
                  Cancel
                </button>
                {available.length > 0 && (
                  <button
                    type="submit"
                    disabled={saving}
                    className="pk-btn pk-btn-primary px-4 py-2 text-xs cursor-pointer disabled:opacity-60"
                  >
                    {saving ? "Submitting..." : "Submit Request"}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
