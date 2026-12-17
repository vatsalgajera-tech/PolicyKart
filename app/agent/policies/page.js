"use client";

import { useEffect, useMemo, useState } from "react";

export default function AgentPoliciesPage() {
  const [policies, setPolicies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [companyFilter, setCompanyFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [commissionFilter, setCommissionFilter] = useState("all");
  const [premiumFilter, setPremiumFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [viewPolicy, setViewPolicy] = useState(null);

  useEffect(() => {
    fetch("/api/v1/agent/policies")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.policies)) setPolicies(d.policies);
      })
      .finally(() => setLoading(false));
  }, []);

  const companies = useMemo(() => {
    const map = new Map();
    for (const p of policies) map.set(String(p.company_id), p.company_name);
    return Array.from(map.entries());
  }, [policies]);

  const categories = useMemo(() => {
    const map = new Map();
    for (const p of policies) map.set(String(p.category_id), p.category_name);
    return Array.from(map.entries());
  }, [policies]);

  const filtered = useMemo(() => {
    const list = policies.filter((p) => {
      if (companyFilter !== "all" && String(p.company_id) !== companyFilter) return false;
      if (categoryFilter !== "all" && String(p.category_id) !== categoryFilter) return false;
      const comm = Number(p.commission_rate || 0);
      if (commissionFilter === "10+" && comm < 10) return false;
      if (commissionFilter === "15+" && comm < 15) return false;
      if (commissionFilter === "18+" && comm < 18) return false;
      const prem = Number(p.premium || 0);
      if (premiumFilter === "under10k" && prem >= 10000) return false;
      if (premiumFilter === "10k-25k" && (prem < 10000 || prem > 25000)) return false;
      if (premiumFilter === "above25k" && prem <= 25000) return false;
      return true;
    });
    if (sortBy === "prem-asc") return [...list].sort((a, b) => Number(a.premium) - Number(b.premium));
    if (sortBy === "prem-desc") return [...list].sort((a, b) => Number(b.premium) - Number(a.premium));
    if (sortBy === "comm-desc") return [...list].sort((a, b) => Number(b.commission_rate) - Number(a.commission_rate));
    return list;
  }, [policies, companyFilter, categoryFilter, commissionFilter, premiumFilter, sortBy]);

  return (
    <div className="max-w-[1520px] mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0f172a]">Available Policies</h1>
          <p className="text-xs text-[#64748b] mt-1">
            Enabled policies from your approved &amp; active partner companies.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            className="pk-input bg-white text-xs"
            value={companyFilter}
            onChange={(e) => setCompanyFilter(e.target.value)}
          >
            <option value="all">All Companies</option>
            {companies.map(([id, name]) => (
              <option key={id} value={id}>{name}</option>
            ))}
          </select>
          <select
            className="pk-input bg-white text-xs"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="all">All Categories</option>
            {categories.map(([id, name]) => (
              <option key={id} value={id}>{name}</option>
            ))}
          </select>
          <select
            className="pk-input bg-white text-xs"
            value={commissionFilter}
            onChange={(e) => setCommissionFilter(e.target.value)}
          >
            <option value="all">All Commissions</option>
            <option value="10+">10%+ Commission</option>
            <option value="15+">15%+ Commission</option>
            <option value="18+">18%+ Commission</option>
          </select>
          <select
            className="pk-input bg-white text-xs"
            value={premiumFilter}
            onChange={(e) => setPremiumFilter(e.target.value)}
          >
            <option value="all">All Premiums</option>
            <option value="under10k">Under ₹10,000</option>
            <option value="10k-25k">₹10,000 – ₹25,000</option>
            <option value="above25k">Above ₹25,000</option>
          </select>
          <select
            className="pk-input bg-white text-xs"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="newest">Sort: Newest</option>
            <option value="prem-asc">Premium: Low to High</option>
            <option value="prem-desc">Premium: High to Low</option>
            <option value="comm-desc">Commission: High to Low</option>
          </select>
          <button
            type="button"
            onClick={() => {
              setCompanyFilter("all");
              setCategoryFilter("all");
              setCommissionFilter("all");
              setPremiumFilter("all");
              setSortBy("newest");
            }}
            className="pk-btn border border-[#cbd5e1] bg-white hover:bg-[#f8fafc] text-[#475569] px-3 py-2 text-xs cursor-pointer"
          >
            Clear
          </button>
        </div>
      </div>

      <div className="pk-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse pk-table">
            <thead>
              <tr>
                <th>Plan Name</th>
                <th>Company</th>
                <th>Category</th>
                <th>Coverage</th>
                <th>Premium</th>
                <th>Commission</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-[#64748b]">Loading policies...</td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-[#64748b]">No active policies available.</td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="font-semibold text-[#0f172a]">{p.name}</div>
                      <div className="text-xs text-[#64748b]">{p.uin}</div>
                    </td>
                    <td className="font-medium text-[#334155]">{p.company_code || p.company_name}</td>
                    <td>
                      <span className="px-2 py-0.5 rounded bg-[#f8fafc] border border-[#e2e8f0] text-xs font-medium text-[#334155]">
                        {p.category_name.replace(" Insurance", "")}
                      </span>
                    </td>
                    <td>₹{Number(p.coverage || 0).toLocaleString("en-IN")}</td>
                    <td className="font-semibold">₹{Number(p.premium || 0).toLocaleString("en-IN")}</td>
                    <td className="font-semibold text-[#0f766e]">{p.commission_rate}%</td>
                    <td className="text-right">
                      <button
                        type="button"
                        onClick={() => setViewPolicy(p)}
                        className="pk-btn pk-btn-sm pk-btn-outline-primary cursor-pointer"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {viewPolicy && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pk-modal-backdrop">
          <div className="bg-white w-full max-w-xl pk-modal overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e2e8f0]">
              <h2 className="text-base font-bold text-[#0f172a]">
                {viewPolicy.name} — {viewPolicy.company_name}
              </h2>
              <button
                type="button"
                onClick={() => setViewPolicy(null)}
                className="text-[#64748b] hover:text-[#0f172a] text-xl leading-none cursor-pointer"
              >
                ×
              </button>
            </div>
            <div className="p-6 space-y-3 text-xs text-[#334155]">
              <div><strong>UIN:</strong> {viewPolicy.uin}</div>
              <div><strong>Coverage:</strong> ₹{Number(viewPolicy.coverage || 0).toLocaleString("en-IN")}</div>
              <div><strong>Annual Premium:</strong> ₹{Number(viewPolicy.premium || 0).toLocaleString("en-IN")}</div>
              <div><strong>Commission Rate:</strong> {viewPolicy.commission_rate}%</div>
              <div><strong>Benefits:</strong> {viewPolicy.benefits}</div>
              <div><strong>Exclusions:</strong> {viewPolicy.exclusions}</div>
            </div>
            <div className="flex justify-end px-6 py-3.5 border-t border-[#e2e8f0] bg-[#f8fafc]">
              <button
                type="button"
                onClick={() => setViewPolicy(null)}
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
