"use client";

import { useEffect, useMemo, useState } from "react";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Pagination, { usePagination } from "@/components/ui/Pagination";

function formatTerm(months) {
  const m = Number(months || 12);
  if (m >= 12 && m % 12 === 0) {
    const yrs = m / 12;
    return `${yrs} ${yrs === 1 ? "Year" : "Years"}`;
  }
  return `${m} Months`;
}

export default function AdminPoliciesPage() {
  const [policies, setPolicies] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [companyFilter, setCompanyFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [viewPolicy, setViewPolicy] = useState(null);
  const [viewTab, setViewTab] = useState("Overview");

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editingMeta, setEditingMeta] = useState({ rules: {}, details: {} });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [pageError, setPageError] = useState("");
  const [confirmState, setConfirmState] = useState(null);

  const [form, setForm] = useState({
    company_id: "",
    category_id: "",
    name: "",
    uin: "",
    coverage: "",
    premium: "",
    term_months: "12",
    commission_rate: "15",
    free_look_days: "15",
    benefits: "",
    exclusions: "",
    terms: "",
    minAge: "18",
    maxAge: "65",
    minIncome: "250000",
  });

  async function loadData() {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/admin/policies");
      const d = await res.json();
      if (Array.isArray(d.policies)) setPolicies(d.policies);
      if (Array.isArray(d.companies)) setCompanies(d.companies);
      if (Array.isArray(d.categories)) setCategories(d.categories);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/v1/admin/policies")
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        if (Array.isArray(d.policies)) setPolicies(d.policies);
        if (Array.isArray(d.companies)) setCompanies(d.companies);
        if (Array.isArray(d.categories)) setCategories(d.categories);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    return policies.filter((p) => {
      if (companyFilter !== "all" && String(p.company_id) !== companyFilter) return false;
      if (categoryFilter !== "all" && String(p.category_id) !== categoryFilter) return false;
      if (statusFilter !== "all" && (p.status || "active").toLowerCase() !== statusFilter) return false;
      return true;
    });
  }, [policies, companyFilter, categoryFilter, statusFilter]);

  const { pagedItems: pagedPolicies, paginationProps } = usePagination(filtered);

  function openAdd() {
    setEditingId(null);
    setEditingMeta({ rules: {}, details: {} });
    setFormError("");
    setPageError("");
    setForm({
      company_id: companies[0]?.id ? String(companies[0].id) : "",
      category_id: categories[0]?.id ? String(categories[0].id) : "",
      name: "",
      uin: "",
      coverage: "1000000",
      premium: "12000",
      term_months: "12",
      commission_rate: "15",
      free_look_days: "15",
      benefits: "",
      exclusions: "",
      terms: "",
      minAge: "18",
      maxAge: "65",
      minIncome: "250000",
    });
    setFormOpen(true);
  }

  function openEdit(p, duplicate = false) {
    setEditingId(duplicate ? null : p.id);
    setFormError("");
    setPageError("");
    const rules = p.eligibility_rules || {};
    const details = p.product_details || {};
    setEditingMeta({ rules, details });
    setForm({
      company_id: String(p.company_id),
      category_id: String(p.category_id),
      name: duplicate ? `${p.name} (Copy)` : p.name,
      uin: duplicate ? `${p.uin}-COPY` : p.uin,
      coverage: String(p.coverage ?? ""),
      premium: String(p.premium ?? ""),
      term_months: String(p.term_months ?? "12"),
      commission_rate: String(p.commission_rate ?? "15"),
      free_look_days: String(p.free_look_days ?? "15"),
      benefits: p.benefits || "",
      exclusions: p.exclusions || "",
      terms: p.terms || "",
      minAge: String(rules.minAge ?? 18),
      maxAge: String(rules.maxAge ?? 65),
      minIncome: String(rules.minIncome ?? 0),
    });
    setFormOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!form.company_id) {
      setFormError("Please select an active company.");
      return;
    }
    if (!form.category_id) {
      setFormError("Please select an active category.");
      return;
    }
    setSaving(true);
    setFormError("");
    try {
      const payload = {
        company_id: Number(form.company_id),
        category_id: Number(form.category_id),
        name: form.name.trim(),
        uin: form.uin.trim(),
        coverage: Number(form.coverage),
        premium: Number(form.premium),
        term_months: Number(form.term_months),
        commission_rate: Number(form.commission_rate),
        free_look_days: Number(form.free_look_days),
        benefits: form.benefits.trim(),
        exclusions: form.exclusions.trim(),
        terms: form.terms.trim(),
        eligibility_rules: {
          ...editingMeta.rules,
          minAge: Number(form.minAge || 18),
          maxAge: Number(form.maxAge || 65),
          minIncome: Number(form.minIncome || 0),
        },
        product_details: editingMeta.details || {},
      };

      const url = editingId ? `/api/v1/admin/policies/${editingId}` : "/api/v1/admin/policies";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.message || "Failed to save policy.");
        return;
      }
      setFormOpen(false);
      await loadData();
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(p) {
    setPageError("");
    const nextStatus = p.status === "active" ? "disabled" : "active";
    const res = await fetch(`/api/v1/admin/policies/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setPageError(data.message || "Failed to update policy status.");
      return;
    }
    await loadData();
  }

  async function handleDelete(p) {
    setPageError("");
    const res = await fetch(`/api/v1/admin/policies/${p.id}`, {
      method: "DELETE",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setPageError(data.message || "Failed to delete policy.");
      return;
    }
    if (viewPolicy?.id === p.id) {
      setViewPolicy(null);
    }
    await loadData();
  }

  return (
    <div className="max-w-[1520px] mx-auto space-y-5 flex-1 flex flex-col">
      <div>
        <h1 className="text-xl font-bold text-[#0f172a]">Insurance Policies</h1>
        <p className="text-xs text-[#64748b] mt-1">
          Create, edit, and manage active or disabled policies across partner companies.
        </p>
      </div>
      {/* Top Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1 max-w-3xl">
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1">Company</label>
            <select
              className="pk-input w-full bg-white text-xs"
              value={companyFilter}
              onChange={(e) => setCompanyFilter(e.target.value)}
            >
              <option value="all">All Companies</option>
              {companies.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1">Category</label>
            <select
              className="pk-input w-full bg-white text-xs"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={String(cat.id)}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1">Status</label>
            <select
              className="pk-input w-full bg-white text-xs"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All</option>
              <option value="active">Active</option>
              <option value="disabled">Disabled</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setCompanyFilter("all");
              setCategoryFilter("all");
              setStatusFilter("all");
            }}
            className="pk-btn border border-[#cbd5e1] bg-white hover:bg-[#f8fafc] text-[#475569] px-3.5 py-2 text-xs cursor-pointer"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="pk-btn pk-btn-primary px-4 py-2 text-xs cursor-pointer"
          >
            + Add Policy
          </button>
        </div>
      </div>

      {pageError && (
        <div className="bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] rounded-[9px] px-4 py-2.5 text-xs font-medium">
          {pageError}
        </div>
      )}

      {/* Policies Table */}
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
                <th>Eligibility</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {loading ? (
                <tr>
                  <td colSpan={9} className="text-center py-8 text-[#64748b]">
                    Loading policies...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-8 text-[#64748b]">
                    No policies found.
                  </td>
                </tr>
              ) : (
                pagedPolicies.map((p) => {
                  const rules = p.eligibility_rules || {};
                  const isActive = p.status === "active";
                  return (
                    <tr key={p.id} className={!isActive ? "bg-[#f8fafc] opacity-75" : ""}>
                      <td>
                        <div className="font-semibold text-[#0f172a]">{p.name}</div>
                        <div className="text-xs text-[#64748b]">{formatTerm(p.term_months)}</div>
                      </td>
                      <td className="font-medium text-[#334155]">
                        {p.company_code || p.company_name}
                      </td>
                      <td>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-[6px] text-xs font-medium bg-[#f8fafc] border border-[#e2e8f0] text-[#334155]">
                          {p.category_name.replace(" Insurance", "")}
                        </span>
                      </td>
                      <td className="font-medium text-[#0f172a]">
                        ₹{Number(p.coverage || 0).toLocaleString("en-IN")}
                      </td>
                      <td className="font-semibold text-[#0f172a]">
                        ₹{Number(p.premium || 0).toLocaleString("en-IN")}
                      </td>
                      <td className="font-medium text-[#334155]">{p.commission_rate}%</td>
                      <td className="text-xs text-[#475569]">
                        {rules.minAge || rules.maxAge ? (
                          <>
                            <div>Age {rules.minAge ?? 18}–{rules.maxAge ?? 65}</div>
                            <div>Min ₹{Number(rules.minIncome ?? 0).toLocaleString("en-IN")}</div>
                          </>
                        ) : (
                          <div>{rules.vehicleType || "Standard"}</div>
                        )}
                      </td>
                      <td>
                        <span
                          className={`pk-badge ${isActive
                            ? "bg-[#d1fae5] text-[#065f46] border border-[#a7f3d0]"
                            : "bg-[#e2e8f0] text-[#334155] border border-[#cbd5e1]"
                            }`}
                        >
                          {isActive ? "Active" : "Disabled"}
                        </span>
                      </td>
                      <td className="text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            title="View Details"
                            onClick={() => {
                              setViewPolicy(p);
                              setViewTab("Overview");
                            }}
                            className="pk-btn pk-btn-sm border border-[#cbd5e1] text-[#334155] hover:bg-[#f1f5f9] px-2 cursor-pointer"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            title="Edit Policy"
                            onClick={() => openEdit(p, false)}
                            className="pk-btn pk-btn-sm pk-btn-outline-primary px-2 cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                title: `${isActive ? "Disable" : "Enable"} Policy`,
                                message: `Are you sure you want to ${isActive ? "disable" : "enable"} "${p.name}"?`,
                                confirmText: isActive ? "Disable" : "Enable",
                                variant: isActive ? "warning" : "primary",
                                onConfirm: () => toggleStatus(p),
                              })
                            }
                            className={`pk-btn pk-btn-sm cursor-pointer ${isActive
                              ? "border border-[#fcd34d] text-[#d97706] hover:bg-[#fffbeb]"
                              : "pk-btn-outline-primary"
                              }`}
                          >
                            {isActive ? "Disable" : "Enable"}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                title: "Delete Policy",
                                message: `Are you sure you want to delete "${p.name}"?`,
                                confirmText: "Delete",
                                variant: "danger",
                                onConfirm: () => handleDelete(p),
                              })
                            }
                            title="Delete Policy"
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

      <Pagination {...paginationProps} />

      {/* View Policy Detail Modal */}
      {viewPolicy && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pk-modal-backdrop">
          <div className="bg-white w-full max-w-3xl pk-modal flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e2e8f0]">
              <h2 className="text-lg font-bold text-[#0f172a]">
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

            <div className="p-6 overflow-y-auto space-y-5 text-sm">
              {/* Top Summary Card */}
              <div className="rounded-[12px] bg-[#f0fdfa] border border-[#ccfbf1] p-4 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 mb-2">
                      <span className="px-2 py-0.5 rounded bg-white border border-[#e2e8f0] text-xs font-semibold text-[#0f766e]">
                        {viewPolicy.category_name.replace(" Insurance", "")}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-white border border-[#e2e8f0] text-xs font-mono text-[#334155]">
                        UIN: {viewPolicy.uin}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-white border border-[#e2e8f0] text-xs font-semibold text-[#0f172a]">
                        {viewPolicy.commission_rate}% Comm.
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-[#0f172a]">{viewPolicy.name}</h3>
                    <p className="text-xs text-[#64748b]">{viewPolicy.company_name}</p>
                  </div>
                  <div className="bg-white border border-[#e2e8f0] rounded-[10px] px-4 py-2 text-right">
                    <div className="text-[11px] text-[#64748b]">Sum Insured</div>
                    <div className="text-lg font-extrabold text-[#0f766e]">
                      ₹{Number(viewPolicy.coverage || 0).toLocaleString("en-IN")}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-white rounded-[8px] border border-[#e2e8f0] p-2.5">
                    <div className="text-[11px] text-[#64748b]">Premium</div>
                    <div className="font-bold text-[#0f172a]">
                      ₹{Number(viewPolicy.premium || 0).toLocaleString("en-IN")}/yr
                    </div>
                  </div>
                  <div className="bg-white rounded-[8px] border border-[#e2e8f0] p-2.5">
                    <div className="text-[11px] text-[#64748b]">Policy Term</div>
                    <div className="font-bold text-[#0f172a]">{formatTerm(viewPolicy.term_months)}</div>
                  </div>
                  <div className="bg-white rounded-[8px] border border-[#e2e8f0] p-2.5">
                    <div className="text-[11px] text-[#64748b]">Free-Look</div>
                    <div className="font-bold text-[#0f172a]">{viewPolicy.free_look_days} Days</div>
                  </div>
                  <div className="bg-white rounded-[8px] border border-[#e2e8f0] p-2.5">
                    <div className="text-[11px] text-[#64748b]">Status</div>
                    <div className="font-bold text-[#0f766e] capitalize">{viewPolicy.status}</div>
                  </div>
                </div>
              </div>

              {/* Tabs */}
              <div className="flex items-center gap-2 border-b border-[#e2e8f0] pb-2 overflow-x-auto">
                {["Overview", "Benefits", "Eligibility", "Exclusions", "Terms"].map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setViewTab(tab)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${viewTab === tab
                      ? "bg-[#0f766e] text-white"
                      : "text-[#475569] hover:bg-[#f1f5f9]"
                      }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              {/* Tab Content */}
              {viewTab === "Overview" && (
                <div className="space-y-4">
                  <div className="border border-[#e2e8f0] rounded-[12px] p-4">
                    <h4 className="font-bold text-[#0f172a] mb-2">Before You Buy Checklist</h4>
                    <ol className="list-decimal list-inside space-y-1.5 text-xs text-[#334155]">
                      <li>
                        <strong>What is covered:</strong> ₹{Number(viewPolicy.coverage || 0).toLocaleString("en-IN")} Sum Insured
                      </li>
                      <li>
                        <strong>Premium &amp; Term:</strong> ₹{Number(viewPolicy.premium || 0).toLocaleString("en-IN")}/yr for {formatTerm(viewPolicy.term_months)}
                      </li>
                      <li>
                        <strong>Free-look period:</strong> {viewPolicy.free_look_days} Days to cancel after buying
                      </li>
                      <li>
                        <strong>Brochure:</strong> {viewPolicy.brochure_path || "Standard Policy Brochure"}
                      </li>
                    </ol>
                  </div>
                </div>
              )}

              {viewTab === "Benefits" && (
                <div className="border border-[#e2e8f0] rounded-[12px] p-4 text-xs text-[#334155] leading-relaxed">
                  {viewPolicy.benefits || "No benefits specified."}
                </div>
              )}

              {viewTab === "Eligibility" && (
                <div className="border border-[#e2e8f0] rounded-[12px] p-4 text-xs text-[#334155] space-y-1.5">
                  {Object.entries(viewPolicy.eligibility_rules || {}).map(([k, v]) => (
                    <div key={k} className="flex justify-between border-b border-[#f1f5f9] py-1">
                      <span className="font-semibold capitalize">{k}</span>
                      <span>{String(v)}</span>
                    </div>
                  ))}
                </div>
              )}

              {viewTab === "Exclusions" && (
                <div className="border border-[#fecaca] bg-[#fef2f2]/50 rounded-[12px] p-4 text-xs text-[#991b1b] leading-relaxed">
                  {viewPolicy.exclusions || "Standard exclusions apply."}
                </div>
              )}

              {viewTab === "Terms" && (
                <div className="border border-[#e2e8f0] rounded-[12px] p-4 text-xs text-[#334155] leading-relaxed">
                  {viewPolicy.terms || "Subject to IRDAI standard policy terms."}
                </div>
              )}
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

      {/* Add / Edit Policy Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pk-modal-backdrop">
          <div className="bg-white w-full max-w-3xl pk-modal flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e2e8f0]">
              <h2 className="text-lg font-bold text-[#0f172a]">
                {editingId ? "Edit Policy" : "Add New Policy"}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="text-[#64748b] hover:text-[#0f172a] text-xl leading-none cursor-pointer"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 overflow-y-auto space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1">Company *</label>
                  <select
                    className="pk-input w-full bg-white"
                    value={form.company_id}
                    onChange={(e) => setForm({ ...form, company_id: e.target.value })}
                    required
                  >
                    {companies.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1">Category *</label>
                  <select
                    className="pk-input w-full bg-white"
                    value={form.category_id}
                    onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                    required
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>{cat.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1">Plan Name *</label>
                  <input
                    className="pk-input w-full"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1">IRDAI Product UIN *</label>
                  <input
                    className="pk-input w-full"
                    value={form.uin}
                    onChange={(e) => setForm({ ...form, uin: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1">Sum Insured (₹) *</label>
                  <input
                    type="number"
                    className="pk-input w-full"
                    value={form.coverage}
                    onChange={(e) => setForm({ ...form, coverage: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1">Premium (₹) *</label>
                  <input
                    type="number"
                    className="pk-input w-full"
                    value={form.premium}
                    onChange={(e) => setForm({ ...form, premium: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1">Term (Months) *</label>
                  <input
                    type="number"
                    className="pk-input w-full"
                    value={form.term_months}
                    onChange={(e) => setForm({ ...form, term_months: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1">Commission (%) *</label>
                  <input
                    type="number"
                    step="0.01"
                    className="pk-input w-full"
                    value={form.commission_rate}
                    onChange={(e) => setForm({ ...form, commission_rate: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1">Free-Look (Days)</label>
                  <input
                    type="number"
                    className="pk-input w-full"
                    value={form.free_look_days}
                    onChange={(e) => setForm({ ...form, free_look_days: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1e293b] mb-1">Included Benefits *</label>
                <textarea
                  rows={2}
                  className="pk-input w-full"
                  value={form.benefits}
                  onChange={(e) => setForm({ ...form, benefits: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1">Exclusions *</label>
                  <textarea
                    rows={2}
                    className="pk-input w-full"
                    value={form.exclusions}
                    onChange={(e) => setForm({ ...form, exclusions: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1">Terms &amp; Conditions *</label>
                  <textarea
                    rows={2}
                    className="pk-input w-full"
                    value={form.terms}
                    onChange={(e) => setForm({ ...form, terms: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1">Min Age</label>
                  <input
                    type="number"
                    className="pk-input w-full"
                    value={form.minAge}
                    onChange={(e) => setForm({ ...form, minAge: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1">Max Age</label>
                  <input
                    type="number"
                    className="pk-input w-full"
                    value={form.maxAge}
                    onChange={(e) => setForm({ ...form, maxAge: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1">Min Income (₹)</label>
                  <input
                    type="number"
                    className="pk-input w-full"
                    value={form.minIncome}
                    onChange={(e) => setForm({ ...form, minIncome: e.target.value })}
                  />
                </div>
              </div>

              {formError && (
                <div className="bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] rounded-[9px] px-3 py-2 text-xs">
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="pk-btn bg-[#64748b] hover:bg-[#475569] text-white px-4 py-2 text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="pk-btn pk-btn-primary px-4 py-2 text-xs cursor-pointer disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save Policy"}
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
