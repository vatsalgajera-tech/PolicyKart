"use client";

import { useEffect, useMemo, useState } from "react";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Pagination, { usePagination } from "@/components/ui/Pagination";

const TABS = ["All", "Active", "Deactivated", "Pending"];
const INSURANCE_TYPE_OPTIONS = [
  "Life",
  "General",
  "Health",
  "Standalone Health",
  "Vehicle",
  "Crop/Agriculture",
  "Pet",
  "Other",
];
const FORM_TABS = [
  "1. Identity & IRDAI",
  "2. Legal, Tax & Address",
  "3. Contacts & Signatory",
  "4. Financials & Bank",
  "5. Compliance & Verification",
];

const EMPTY_FORM = {
  legalName: "",
  name: "",
  short_code: "",
  estYear: "",
  companyType: "Private",
  website: "",
  description: "",
  insurance_types: ["Life", "Health"],
  irdai_reg_no: "",
  irdaiClass: "Life",
  irdaiStatus: "Active",
  irdaiDate: "",
  irdaiValidTill: "",
  cin: "",
  pan: "",
  gst: "",
  regAddr1: "",
  city: "Mumbai",
  regState: "Maharashtra",
  regPin: "",
  contactEmail: "",
  contactPhone: "",
  tollFree: "",
  claimsPhone: "",
  claimsEmail: "",
  grievName: "",
  grievEmail: "",
  sigName: "",
  sigDesig: "",
  csr: "",
  csrYear: "",
  solvency: "",
  hospitals: "",
  garages: "",
  tieUp: "Direct",
  payoutFreq: "Monthly",
  bankName: "",
  bankIfsc: "",
  apiAvail: "No",
  apiUrl: "",
  verification_status: "verified",
  irdaiChecked: "Yes",
  riskFlag: "Low",
  adminRemarks: "",
};

export default function AdminCompaniesPage() {
  const [companies, setCompanies] = useState([]);
  const [dbCategories, setDbCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("All");
  const [typeFilter, setTypeFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [viewData, setViewData] = useState(null);
  const [viewLoading, setViewLoading] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formTab, setFormTab] = useState(0);
  const [form, setForm] = useState(EMPTY_FORM);
  const [declAccepted, setDeclAccepted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmState, setConfirmState] = useState(null);

  async function loadCompanies() {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/admin/companies");
      const data = await res.json();
      if (Array.isArray(data.companies)) setCompanies(data.companies);
      if (Array.isArray(data.categories)) setDbCategories(data.categories);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/v1/admin/companies")
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        if (Array.isArray(data.companies)) setCompanies(data.companies);
        if (Array.isArray(data.categories)) setDbCategories(data.categories);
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
        (activeTab === "Active" && c.is_active) ||
        (activeTab === "Deactivated" && !c.is_active && c.verification_status === "verified") ||
        (activeTab === "Pending" && c.verification_status === "pending");

      const typeMatch =
        typeFilter === "all" ||
        (Array.isArray(c.insurance_types) &&
          c.insurance_types.some((t) => t.toLowerCase().includes(typeFilter)));

      const q = search.trim().toLowerCase();
      if (!q) return tabMatch && typeMatch;
      return (
        tabMatch &&
        typeMatch &&
        (c.name?.toLowerCase().includes(q) ||
          c.short_code?.toLowerCase().includes(q) ||
          c.irdai_reg_no?.toLowerCase().includes(q))
      );
    });
  }, [companies, activeTab, typeFilter, search]);

  const { pagedItems: pagedCompanies, paginationProps } = usePagination(filtered);

  function openAdd() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setDeclAccepted(false);
    setFormTab(0);
    setError("");
    setModalOpen(true);
  }

  function handleAutofillCompany() {
    const rand = Math.floor(100 + Math.random() * 900);
    setForm({
      ...EMPTY_FORM,
      legalName: `Bharat Suraksha Insurance Co. Ltd. (${rand})`,
      name: `Bharat Suraksha ${rand}`,
      short_code: `BSI${rand}`,
      estYear: "2008",
      companyType: "Private",
      website: "https://bharatsuraksha.example.com",
      description: "IRDAI-licensed insurer offering Life, Health, and Vehicle protection.",
      insurance_types: ["Life", "Health", "Vehicle"],
      irdai_reg_no: `IRDAI-${rand}`,
      irdaiClass: "General",
      irdaiStatus: "Active",
      cin: `U66010MH2008PLC${rand}123`,
      pan: `AAACB${rand}1A`,
      gst: `27AAACB${rand}1A1Z5`,
      regAddr1: "12th Floor, One BKC, Bandra Kurla Complex",
      city: "Mumbai",
      regState: "Maharashtra",
      regPin: "400051",
      contactEmail: `partners${rand}@bharatsuraksha.example.com`,
      contactPhone: "022-66123456",
      tollFree: "1800-209-1234",
      claimsEmail: `claims${rand}@bharatsuraksha.example.com`,
      grievName: "Suresh Kulkarni",
      grievEmail: `grievance${rand}@bharatsuraksha.example.com`,
      sigName: "Rajeev Verma",
      sigDesig: "Chief Compliance Officer",
      csr: "98.4%",
      solvency: "1.92",
      bankName: "HDFC Bank",
      bankIfsc: "HDFC0000001",
      verification_status: "verified",
      riskFlag: "Low",
    });
    setDeclAccepted(true);
    setError("");
  }

  function openEdit(c) {
    const det = c.details || {};
    const con = c.contact || {};
    setEditingId(c.id);
    setForm({
      ...EMPTY_FORM,
      legalName: det.legalName || c.name || "",
      name: c.name || "",
      short_code: c.short_code || "",
      estYear: det.estYear || "",
      companyType: det.companyType || "Private",
      website: con.website || det.website || "",
      description: det.description || "",
      insurance_types: Array.isArray(c.insurance_types) ? c.insurance_types : [],
      irdai_reg_no: c.irdai_reg_no || "",
      irdaiClass: det.irdaiClass || "Life",
      irdaiStatus: det.irdaiStatus || "Active",
      irdaiDate: det.irdaiDate || "",
      irdaiValidTill: det.irdaiValidTill || "",
      cin: det.cin || "",
      pan: det.pan || "",
      gst: det.gst || "",
      regAddr1: det.regAddr1 || "",
      city: det.city || "Mumbai",
      regState: det.regState || "Maharashtra",
      regPin: det.regPin || "",
      contactEmail: con.email || "",
      contactPhone: con.phone || "",
      tollFree: con.tollFree || "",
      claimsPhone: con.claimsPhone || "",
      claimsEmail: con.claimsEmail || "",
      grievName: con.grievName || "",
      grievEmail: con.grievEmail || "",
      sigName: det.sigName || "",
      sigDesig: det.sigDesig || "",
      csr: det.csr || "",
      csrYear: det.csrYear || "",
      solvency: det.solvency || "",
      hospitals: det.hospitals || "",
      garages: det.garages || "",
      tieUp: det.tieUp || "Direct",
      payoutFreq: det.payoutFreq || "Monthly",
      bankName: det.bankName || "",
      bankIfsc: det.bankIfsc || "",
      apiAvail: det.apiAvail || "No",
      apiUrl: det.apiUrl || "",
      verification_status: c.verification_status || "verified",
      irdaiChecked: det.irdaiChecked || "Yes",
      riskFlag: det.riskFlag || "Low",
      adminRemarks: det.adminRemarks || "",
    });
    setFormTab(0);
    setError("");
    setModalOpen(true);
  }

  function toggleType(t) {
    setForm((prev) => {
      const exists = prev.insurance_types.includes(t);
      return {
        ...prev,
        insurance_types: exists
          ? prev.insurance_types.filter((x) => x !== t)
          : [...prev.insurance_types, t],
      };
    });
  }

  async function handleSave(e) {
    e.preventDefault();
    if (form.insurance_types.length === 0) {
      setError("Select at least one insurance type.");
      return;
    }
    if (!declAccepted) {
      setError("Please accept the declaration before saving.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const payload = {
        name: form.name,
        short_code: form.short_code,
        irdai_reg_no: form.irdai_reg_no,
        insurance_types: form.insurance_types,
        verification_status: form.verification_status,
        is_active: form.verification_status === "verified",
        contact: {
          email: form.contactEmail,
          phone: form.contactPhone,
          tollFree: form.tollFree,
          claimsPhone: form.claimsPhone,
          claimsEmail: form.claimsEmail,
          grievName: form.grievName,
          grievEmail: form.grievEmail,
          website: form.website,
        },
        details: {
          legalName: form.legalName,
          estYear: form.estYear,
          companyType: form.companyType,
          description: form.description,
          irdaiClass: form.irdaiClass,
          irdaiStatus: form.irdaiStatus,
          irdaiDate: form.irdaiDate,
          irdaiValidTill: form.irdaiValidTill,
          cin: form.cin,
          pan: form.pan,
          gst: form.gst,
          regAddr1: form.regAddr1,
          city: form.city,
          regState: form.regState,
          regPin: form.regPin,
          sigName: form.sigName,
          sigDesig: form.sigDesig,
          csr: form.csr,
          csrYear: form.csrYear,
          solvency: form.solvency,
          hospitals: form.hospitals,
          garages: form.garages,
          tieUp: form.tieUp,
          payoutFreq: form.payoutFreq,
          bankName: form.bankName,
          bankIfsc: form.bankIfsc,
          apiAvail: form.apiAvail,
          apiUrl: form.apiUrl,
          irdaiChecked: form.irdaiChecked,
          riskFlag: form.riskFlag,
          adminRemarks: form.adminRemarks,
        },
      };

      const url = editingId ? `/api/v1/admin/companies/${editingId}` : "/api/v1/admin/companies";
      const method = editingId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Failed to save company.");
        return;
      }
      setModalOpen(false);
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
    const res = await fetch(`/api/v1/admin/companies/${c.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setError(data.message || "Cannot delete company.");
      return;
    }
    await loadCompanies();
  }

  return (
    <div className="max-w-[1520px] mx-auto space-y-5 flex-1 flex flex-col">
      <div>
        <h1 className="text-xl font-bold text-[#0f172a]">Company Verification</h1>
        <p className="text-xs text-[#64748b] mt-1">
          Manage insurer registrations, IRDAI details, and active or deactivated partner status.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1 max-w-3xl">
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1">Status</label>
            <select
              className="pk-input w-full bg-white text-xs"
              value={activeTab}
              onChange={(e) => setActiveTab(e.target.value)}
            >
              {TABS.map((tab) => (
                <option key={tab} value={tab}>{tab}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1">Insurance Type</label>
            <select
              className="pk-input w-full bg-white text-xs"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="all">All Types</option>
              <option value="life">Life</option>
              <option value="vehicle">Vehicle</option>
              <option value="health">Health</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#475569] mb-1">Search</label>
            <input
              className="pk-input w-full text-xs bg-white"
              placeholder="Company, code, IRDAI..."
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
              setTypeFilter("all");
              setSearch("");
            }}
            className="pk-btn border border-[#cbd5e1] bg-white hover:bg-[#f8fafc] text-[#475569] px-3.5 py-2 text-xs cursor-pointer"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={openAdd}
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

      {/* Companies Table */}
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
                pagedCompanies.map((c) => {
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
                          className={`pk-badge ${
                            c.is_active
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
                            onClick={async () => {
                              setViewLoading(true);
                              setViewData({ company: c, policies: [], agents: [] });
                              try {
                                const r = await fetch(`/api/v1/admin/companies/${c.id}`);
                                const d = await r.json();
                                if (d.company) setViewData(d);
                              } finally {
                                setViewLoading(false);
                              }
                            }}
                            className="pk-btn pk-btn-sm border border-[#cbd5e1] text-[#334155] hover:bg-[#f1f5f9] cursor-pointer"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(c)}
                            className="pk-btn pk-btn-sm pk-btn-outline-primary cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                title: `${c.is_active ? "Deactivate" : "Activate"} Company`,
                                message: c.is_active
                                  ? `Deactivating "${c.name}" will automatically disable all its policies.`
                                  : `Activate "${c.name}" and re-enable its policies?`,
                                confirmText: c.is_active ? "Deactivate" : "Activate",
                                variant: c.is_active ? "warning" : "primary",
                                onConfirm: () => toggleActive(c),
                              })
                            }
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
                            onClick={() =>
                              setConfirmState({
                                title: "Delete Company",
                                message: `Are you sure you want to permanently delete "${c.name}"?`,
                                confirmText: "Delete",
                                variant: "danger",
                                onConfirm: () => handleDelete(c),
                              })
                            }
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

      <Pagination {...paginationProps} />

      {/* View Company Modal */}
      {viewData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pk-modal-backdrop">
          <div className="bg-white w-full max-w-4xl pk-modal flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e2e8f0]">
              <h3 className="text-base font-bold text-[#0f172a]">
                {viewData.company.name} ({viewData.company.short_code || "—"})
              </h3>
              <button
                type="button"
                onClick={() => setViewData(null)}
                className="text-[#64748b] hover:text-[#0f172a] text-xl leading-none cursor-pointer"
              >
                ×
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-5 text-sm">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-[10px] p-2.5 text-center">
                  <div className="text-[11px] text-[#64748b]">IRDAI Reg No.</div>
                  <div className="font-bold text-[#0f172a]">{viewData.company.irdai_reg_no || "—"}</div>
                </div>
                <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-[10px] p-2.5 text-center">
                  <div className="text-[11px] text-[#64748b]">Claim Settlement</div>
                  <div className="font-bold text-[#065f46]">{viewData.company.details?.csr || "—"}</div>
                </div>
                <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-[10px] p-2.5 text-center">
                  <div className="text-[11px] text-[#64748b]">Established</div>
                  <div className="font-bold text-[#0f172a]">{viewData.company.details?.estYear || "—"}</div>
                </div>
                <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-[10px] p-2.5 text-center">
                  <div className="text-[11px] text-[#64748b]">Policies</div>
                  <div className="font-bold text-[#0f766e]">{viewData.policies.length}</div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="border border-[#e2e8f0] rounded-[10px] p-3 space-y-1">
                  <div className="font-bold text-[#0f766e] mb-1">Contact &amp; Support</div>
                  <div><strong>Partner Email:</strong> {viewData.company.contact?.email || "—"}</div>
                  <div><strong>Phone:</strong> {viewData.company.contact?.phone || "—"}</div>
                  <div><strong>Grievance Email:</strong> {viewData.company.contact?.grievEmail || "—"}</div>
                  <div><strong>Website:</strong> {viewData.company.contact?.website || "—"}</div>
                </div>
                <div className="border border-[#e2e8f0] rounded-[10px] p-3 space-y-1">
                  <div className="font-bold text-[#0f766e] mb-1">Registered Office</div>
                  <div><strong>Headquarters:</strong> {viewData.company.details?.city || "—"}</div>
                  <div><strong>Address:</strong> {viewData.company.details?.regAddr1 || (viewData.company.details?.city ? `${viewData.company.details.city}, India` : "—")}</div>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-[#0f172a] mb-2">
                  Policies Underwritten ({viewData.policies.length})
                </h4>
                <div className="border border-[#e2e8f0] rounded-[10px] overflow-x-auto">
                  <table className="w-full text-left border-collapse pk-table">
                    <thead>
                      <tr>
                        <th>Plan</th>
                        <th>Category</th>
                        <th>Cover</th>
                        <th>Premium</th>
                        <th>Comm.</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody className="text-xs">
                      {viewLoading ? (
                        <tr><td colSpan={6} className="text-center py-4 text-[#64748b]">Loading...</td></tr>
                      ) : viewData.policies.length === 0 ? (
                        <tr><td colSpan={6} className="text-center py-4 text-[#64748b]">No policies configured.</td></tr>
                      ) : (
                        viewData.policies.map((p) => (
                          <tr key={p.id}>
                            <td className="font-semibold text-[#0f172a]">{p.name}</td>
                            <td>{p.category_name.replace(" Insurance", "")}</td>
                            <td>₹{Number(p.coverage || 0).toLocaleString("en-IN")}</td>
                            <td className="font-semibold">₹{Number(p.premium || 0).toLocaleString("en-IN")}</td>
                            <td>{p.commission_rate}%</td>
                            <td className="capitalize">{p.status}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-[#0f172a] mb-2">
                  Approved Agents ({viewData.agents.length})
                </h4>
                <div className="border border-[#e2e8f0] rounded-[10px] overflow-x-auto">
                  <table className="w-full text-left border-collapse pk-table">
                    <thead>
                      <tr>
                        <th>Agent</th>
                        <th>Insurer Code</th>
                        <th>Contact</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody className="text-xs">
                      {viewLoading ? (
                        <tr><td colSpan={4} className="text-center py-4 text-[#64748b]">Loading...</td></tr>
                      ) : viewData.agents.length === 0 ? (
                        <tr><td colSpan={4} className="text-center py-4 text-[#64748b]">No approved agents yet.</td></tr>
                      ) : (
                        viewData.agents.map((a) => (
                          <tr key={a.id}>
                            <td>
                              <div className="font-semibold text-[#0f172a]">{a.name}</div>
                              <div className="text-[#64748b]">{a.basic_details?.agencyName || "Individual Advisor"}</div>
                            </td>
                            <td className="font-mono text-[#be185d]">{a.agent_code}</td>
                            <td>
                              <div>{a.email}</div>
                              <div className="text-[#64748b]">{a.mobile}</div>
                            </td>
                            <td className="capitalize">{a.company_status}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
            <div className="flex justify-end px-6 py-3.5 border-t border-[#e2e8f0] bg-[#f8fafc]">
              <button
                type="button"
                onClick={() => setViewData(null)}
                className="pk-btn bg-[#64748b] hover:bg-[#475569] text-white px-4 py-2 text-xs cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5-Tab Add / Edit Company Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pk-modal-backdrop">
          <div className="bg-white w-full max-w-4xl pk-modal flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e2e8f0]">
              <div>
                <h3 className="text-base font-bold text-[#0f172a]">
                  {editingId ? `Edit & Verify Company — ${form.name}` : "Add / Register Insurance Company"}
                </h3>
                <p className="text-xs text-[#64748b]">
                  Complete all statutory, IRDAI, financial, and compliance details for verification.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-[#64748b] hover:text-[#0f172a] text-xl leading-none cursor-pointer"
              >
                ×
              </button>
            </div>

            {/* Form Tabs */}
            <div className="flex items-center gap-1.5 px-6 pt-3 border-b border-[#e2e8f0] overflow-x-auto">
              {FORM_TABS.map((label, idx) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setFormTab(idx)}
                  className={`px-3 py-2 text-xs font-semibold border-b-2 whitespace-nowrap cursor-pointer ${
                    formTab === idx
                      ? "border-[#0f766e] text-[#0f766e]"
                      : "border-transparent text-[#64748b] hover:text-[#0f172a]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSave} className="p-6 overflow-y-auto space-y-4 text-sm">
              {formTab === 0 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#1e293b] mb-1">Company Legal Name</label>
                      <input className="pk-input w-full" value={form.legalName} onChange={(e) => setForm({ ...form, legalName: e.target.value })} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#1e293b] mb-1">Brand / Display Name *</label>
                      <input className="pk-input w-full" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#1e293b] mb-1">Short Code *</label>
                      <input className="pk-input w-full" placeholder="e.g. LIC, HDFC" value={form.short_code} onChange={(e) => setForm({ ...form, short_code: e.target.value.toUpperCase() })} required />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#1e293b] mb-1">IRDAI Registration Number *</label>
                      <input className="pk-input w-full" placeholder="e.g. IRDAI-512" value={form.irdai_reg_no} onChange={(e) => setForm({ ...form, irdai_reg_no: e.target.value })} required />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#1e293b] mb-1">Company Type</label>
                      <select className="pk-input w-full bg-white" value={form.companyType} onChange={(e) => setForm({ ...form, companyType: e.target.value })}>
                        <option>Private</option><option>Public</option><option>Government</option><option>Foreign</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#1e293b] mb-1">Website URL</label>
                      <input type="url" className="pk-input w-full" placeholder="https://..." value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1e293b] mb-1.5">Insurance Types *</label>
                    <div className="flex flex-wrap gap-3">
                      {(dbCategories.length > 0
                        ? dbCategories.map((cat) => cat.name.replace(" Insurance", ""))
                        : INSURANCE_TYPE_OPTIONS
                      ).map((t) => (
                        <label key={t} className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                          <input type="checkbox" checked={form.insurance_types.includes(t)} onChange={() => toggleType(t)} className="accent-[#0f766e]" />
                          <span>{t}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {formTab === 1 && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div><label className="block text-xs font-semibold mb-1">CIN</label><input className="pk-input w-full" value={form.cin} onChange={(e) => setForm({ ...form, cin: e.target.value })} /></div>
                  <div><label className="block text-xs font-semibold mb-1">PAN</label><input className="pk-input w-full" value={form.pan} onChange={(e) => setForm({ ...form, pan: e.target.value })} /></div>
                  <div><label className="block text-xs font-semibold mb-1">GST Number</label><input className="pk-input w-full" value={form.gst} onChange={(e) => setForm({ ...form, gst: e.target.value })} /></div>
                  <div className="sm:col-span-3"><label className="block text-xs font-semibold mb-1">Registered Address</label><input className="pk-input w-full" value={form.regAddr1} onChange={(e) => setForm({ ...form, regAddr1: e.target.value })} /></div>
                  <div><label className="block text-xs font-semibold mb-1">City</label><input className="pk-input w-full" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
                  <div><label className="block text-xs font-semibold mb-1">State</label><input className="pk-input w-full" value={form.regState} onChange={(e) => setForm({ ...form, regState: e.target.value })} /></div>
                  <div><label className="block text-xs font-semibold mb-1">PIN Code</label><input className="pk-input w-full" value={form.regPin} onChange={(e) => setForm({ ...form, regPin: e.target.value })} /></div>
                </div>
              )}

              {formTab === 2 && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div><label className="block text-xs font-semibold mb-1">Company Email</label><input type="email" className="pk-input w-full" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} /></div>
                  <div><label className="block text-xs font-semibold mb-1">Company Phone</label><input className="pk-input w-full" value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} /></div>
                  <div><label className="block text-xs font-semibold mb-1">Toll-Free</label><input className="pk-input w-full" value={form.tollFree} onChange={(e) => setForm({ ...form, tollFree: e.target.value })} /></div>
                  <div><label className="block text-xs font-semibold mb-1">Claims Email</label><input type="email" className="pk-input w-full" value={form.claimsEmail} onChange={(e) => setForm({ ...form, claimsEmail: e.target.value })} /></div>
                  <div><label className="block text-xs font-semibold mb-1">Grievance Officer</label><input className="pk-input w-full" value={form.grievName} onChange={(e) => setForm({ ...form, grievName: e.target.value })} /></div>
                  <div><label className="block text-xs font-semibold mb-1">Grievance Email</label><input type="email" className="pk-input w-full" value={form.grievEmail} onChange={(e) => setForm({ ...form, grievEmail: e.target.value })} /></div>
                </div>
              )}

              {formTab === 3 && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div><label className="block text-xs font-semibold mb-1">Claim Settlement Ratio (%)</label><input className="pk-input w-full" placeholder="98.6%" value={form.csr} onChange={(e) => setForm({ ...form, csr: e.target.value })} /></div>
                  <div><label className="block text-xs font-semibold mb-1">Solvency Ratio</label><input className="pk-input w-full" placeholder="1.85" value={form.solvency} onChange={(e) => setForm({ ...form, solvency: e.target.value })} /></div>
                  <div><label className="block text-xs font-semibold mb-1">Payout Frequency</label><select className="pk-input w-full bg-white" value={form.payoutFreq} onChange={(e) => setForm({ ...form, payoutFreq: e.target.value })}><option>Monthly</option><option>Fortnightly</option><option>Weekly</option></select></div>
                  <div><label className="block text-xs font-semibold mb-1">Bank Name</label><input className="pk-input w-full" value={form.bankName} onChange={(e) => setForm({ ...form, bankName: e.target.value })} /></div>
                  <div><label className="block text-xs font-semibold mb-1">IFSC Code</label><input className="pk-input w-full" value={form.bankIfsc} onChange={(e) => setForm({ ...form, bankIfsc: e.target.value })} /></div>
                </div>
              )}

              {formTab === 4 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">Verification Status *</label>
                      <select className="pk-input w-full bg-white" value={form.verification_status} onChange={(e) => setForm({ ...form, verification_status: e.target.value })}>
                        <option value="verified">Verified</option>
                        <option value="pending">Pending</option>
                        <option value="rejected">Rejected</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Risk Flag</label>
                      <select className="pk-input w-full bg-white" value={form.riskFlag} onChange={(e) => setForm({ ...form, riskFlag: e.target.value })}>
                        <option>Low</option><option>Medium</option><option>High</option>
                      </select>
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-xs font-semibold mb-1">Internal Remarks</label>
                      <input className="pk-input w-full" value={form.adminRemarks} onChange={(e) => setForm({ ...form, adminRemarks: e.target.value })} />
                    </div>
                  </div>

                  <label className="flex items-start gap-2.5 text-xs text-[#334155] cursor-pointer select-none bg-[#f8fafc] border border-[#e2e8f0] rounded-[10px] p-3">
                    <input
                      type="checkbox"
                      checked={declAccepted}
                      onChange={(e) => setDeclAccepted(e.target.checked)}
                      className="mt-0.5 w-4 h-4 rounded border-[#cbd5e1] accent-[#0f766e]"
                      required
                    />
                    <span>
                      I hereby declare that all statutory, IRDAI registration, financial, and compliance details provided are true and accurate.
                    </span>
                  </label>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#e2e8f0]">
                <button
                  type="button"
                  onClick={handleAutofillCompany}
                  className="pk-btn border border-[#0f766e] bg-[#f0fdfa] hover:bg-[#ccfbf1] text-[#0f766e] px-4 py-2 text-xs cursor-pointer"
                >
                  Autofill Demo
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="pk-btn bg-[#64748b] hover:bg-[#475569] text-white px-4 py-2 text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="pk-btn pk-btn-primary px-4 py-2 text-xs cursor-pointer disabled:opacity-60"
                  >
                    {saving ? "Saving..." : "Save Company & Verification"}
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
