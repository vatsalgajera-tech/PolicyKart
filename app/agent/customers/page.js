"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { CUSTOMER_STATUS_META } from "@/lib/statuses";
import { getPlatformCategoryLabels, normalizeCategoryType } from "@/lib/eligibility";
import Pagination, { usePagination } from "@/components/ui/Pagination";

const EMPTY_FORM = {
  name: "",
  mobile: "",
  email: "",
  age: "30",
  gender: "Male",
  city: "Mumbai",
  income: "600000",
  types: ["Life", "Vehicle", "Health"],
  vehicleType: "Private Car",
  vehicleRegNo: "",
  vehicleAge: "2",
  membersCount: "1",
  hasPed: false,
  occupation: "",
  isSmoker: false,
  notes: "",
};

const DEFAULT_CATEGORY_DESCRIPTIONS = {
  Life: "Term & protection",
  Vehicle: "Car, bike & EV",
  Health: "Medical & family",
};

const DEFAULT_INSURANCE_OPTIONS = [
  { key: "Life", label: "Life", desc: DEFAULT_CATEGORY_DESCRIPTIONS.Life },
  { key: "Vehicle", label: "Vehicle", desc: DEFAULT_CATEGORY_DESCRIPTIONS.Vehicle },
  { key: "Health", label: "Health", desc: DEFAULT_CATEGORY_DESCRIPTIONS.Health },
];

function StatusBadge({ status }) {
  const s = status || "New Customer";
  const cls = CUSTOMER_STATUS_META[s] || CUSTOMER_STATUS_META["New Customer"];
  return <span className={`pk-badge ${cls}`}>{s}</span>;
}

export default function AgentCustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [dbCategories, setDbCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [confirmState, setConfirmState] = useState(null);

  async function loadCustomers() {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/agent/customers");
      const d = await res.json();
      if (Array.isArray(d.customers)) setCustomers(d.customers);
      if (Array.isArray(d.categories)) setDbCategories(d.categories);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/v1/agent/customers")
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        if (Array.isArray(d.customers)) {
          setCustomers(d.customers);
        }
        if (Array.isArray(d.categories)) {
          setDbCategories(d.categories);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const insuranceOptions = useMemo(() => {
    if (dbCategories.length === 0) return DEFAULT_INSURANCE_OPTIONS;
    const seen = new Set();
    const list = [];
    for (const cat of dbCategories) {
      const key = getPlatformCategoryLabels([cat])[0];
      if (!key || seen.has(key.toLowerCase())) continue;
      seen.add(key.toLowerCase());
      list.push({
        key,
        label: key,
        desc: DEFAULT_CATEGORY_DESCRIPTIONS[key] || cat.description || `${key} coverage`,
      });
    }
    return list;
  }, [dbCategories]);

  const filtered = useMemo(() => {
    return customers.filter((c) => {
      if (statusFilter !== "All" && c.status !== statusFilter) return false;
      if (typeFilter !== "All") {
        const types = Array.isArray(c.requirements?.types) ? c.requirements.types : [];
        const hasType = types.some(
          (t) => normalizeCategoryType(t).toLowerCase() === typeFilter.toLowerCase()
        );
        if (!hasType) return false;
      }
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        c.name?.toLowerCase().includes(q) ||
        c.mobile?.toLowerCase().includes(q) ||
        c.email?.toLowerCase().includes(q) ||
        c.user_code?.toLowerCase().includes(q)
      );
    });
  }, [customers, search, statusFilter, typeFilter]);

  const { pagedItems: pagedCustomers, paginationProps } = usePagination(filtered);

  function openAdd() {
    setEditingCustomer(null);
    setForm({
      ...EMPTY_FORM,
      types: insuranceOptions.map((o) => o.key),
    });
    setError("");
    setModalOpen(true);
  }

  function openEdit(c) {
    const req = c.requirements || {};
    setEditingCustomer(c);
    setForm({
      name: c.name || "",
      mobile: c.mobile || "",
      email: c.email || "",
      age: String(req.age ?? c.basic_details?.age ?? 30),
      gender: req.gender || c.basic_details?.gender || "Male",
      city: req.city || c.basic_details?.city || "Mumbai",
      income: String(req.income ?? 600000),
      types: Array.isArray(req.types) && req.types.length > 0 ? req.types : ["Health"],
      vehicleType: req.vehicle?.type || "Private Car",
      vehicleRegNo: req.vehicle?.regNo || "",
      vehicleAge: String(req.vehicle?.age ?? 2),
      membersCount: String(req.health?.members ?? 1),
      hasPed: Boolean(req.health?.hasPed),
      occupation: req.life?.occupation || "",
      isSmoker: Boolean(req.life?.isSmoker),
      notes: req.notes || "",
    });
    setError("");
    setModalOpen(true);
  }

  function fillDemo() {
    const suffix = String(Math.floor(10000000 + Math.random() * 89999999));
    setForm({
      ...EMPTY_FORM,
      name: "Rahul Sharma",
      mobile: `98${suffix}`,
      email: `rahul.${suffix.slice(-4)}@example.com`,
      age: "30",
      gender: "Male",
      city: "Mumbai",
      income: "600000",
      types: insuranceOptions.slice(0, 2).map((o) => o.key),
      membersCount: "1",
      hasPed: false,
      occupation: "Salaried",
      isSmoker: false,
      notes: "Interested in term life + family health floater.",
    });
  }

  function toggleType(t) {
    setForm((prev) => ({
      ...prev,
      types: prev.types.includes(t)
        ? prev.types.filter((x) => x !== t)
        : [...prev.types, t],
    }));
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!form.name.trim() || !form.mobile.trim()) {
      setError("Full Name and Mobile Number are required.");
      return;
    }
    if (form.types.length === 0) {
      setError("Select at least one required insurance type.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/v1/agent/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: editingCustomer?.id || null,
          name: form.name.trim(),
          mobile: form.mobile.trim(),
          email: form.email.trim(),
          age: Number(form.age),
          gender: form.gender,
          city: form.city.trim(),
          income: Number(form.income),
          types: form.types,
          vehicle: {
            type: form.vehicleType,
            regNo: form.vehicleRegNo.trim(),
            age: Number(form.vehicleAge),
          },
          health: {
            members: Number(form.membersCount),
            hasPed: form.hasPed,
          },
          life: {
            occupation: form.occupation.trim(),
            isSmoker: form.isSmoker,
          },
          notes: form.notes.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Failed to save customer.");
        return;
      }
      setModalOpen(false);
      await loadCustomers();
    } catch {
      setError("Failed to save customer. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(c) {
    await fetch(`/api/v1/agent/customers?customerId=${c.id}`, { method: "DELETE" });
    await loadCustomers();
  }

  return (
    <div className="max-w-[1520px] mx-auto space-y-5 flex-1 flex flex-col">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0f172a]">My Customers</h1>
          <p className="text-xs text-[#64748b] mt-1">
            Add and manage your customers, insurance requirements, and eligibility-filtered policy share links.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            className="pk-input bg-white text-xs"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="New Customer">New Customer</option>
            <option value="Link Sent">Link Sent</option>
            <option value="Link Opened">Link Opened</option>
            <option value="Link Expired">Link Expired</option>
            <option value="Policies Applied">Policies Applied</option>
            <option value="Active Policyholder">Active Policyholder</option>
          </select>
          <select
            className="pk-input bg-white text-xs"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="All">All Types</option>
            {insuranceOptions.map((opt) => (
              <option key={opt.key} value={opt.key}>
                {opt.label}
              </option>
            ))}
          </select>
          <input
            className="pk-input text-xs bg-white w-full sm:w-52"
            placeholder="Search name, mobile, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button
            type="button"
            onClick={() => {
              setStatusFilter("All");
              setTypeFilter("All");
              setSearch("");
            }}
            className="pk-btn border border-[#cbd5e1] bg-white hover:bg-[#f8fafc] text-[#475569] px-3 py-2 text-xs cursor-pointer"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="pk-btn pk-btn-primary px-4 py-2 text-xs w-fit cursor-pointer"
          >
            + Add Customer
          </button>
        </div>
      </div>

      {/* Customers Table */}
      <div className="pk-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse pk-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Age / Income</th>
                <th>Required Insurance</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {loading ? (
                <tr>
                  <td colSpan={5} className="text-center py-8 text-[#64748b]">
                    Loading customers...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-8 text-[#64748b]">
                    No customers found.
                  </td>
                </tr>
              ) : (
                pagedCustomers.map((c) => {
                  const req = c.requirements || {};
                  const types = Array.isArray(req.types) ? req.types : [];
                  return (
                    <tr key={c.id}>
                      <td>
                        <div className="font-semibold text-[#0f172a]">{c.name}</div>
                        <div className="text-xs text-[#64748b]">
                          {c.mobile} • {c.email}
                        </div>
                      </td>
                      <td className="text-xs text-[#334155]">
                        <div>
                          {req.age || "—"} yrs • {req.city || c.basic_details?.city || "—"}
                        </div>
                        <div className="text-[#64748b]">
                          Income: ₹{Number(req.income || 0).toLocaleString("en-IN")}
                        </div>
                      </td>
                      <td>
                        <div className="flex flex-wrap gap-1">
                          {types.map((t) => (
                            <span
                              key={t}
                              className="px-2 py-0.5 rounded bg-[#f0fdfa] border border-[#ccfbf1] text-xs font-medium text-[#0f766e]"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td>
                        <StatusBadge status={c.status} />
                      </td>
                      <td className="text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            href={`/agent/control-panel?customerId=${c.id}`}
                            className="pk-btn pk-btn-sm pk-btn-primary cursor-pointer"
                          >
                            Send Link
                          </Link>
                          <button
                            type="button"
                            title="Edit Customer"
                            onClick={() => openEdit(c)}
                            className="pk-btn pk-btn-sm pk-btn-outline-primary px-2.5 cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            title="Remove Customer"
                            onClick={() =>
                              setConfirmState({
                                title: "Remove Customer",
                                message: `Are you sure you want to remove "${c.name}" from your list?`,
                                confirmText: "Remove",
                                variant: "danger",
                                onConfirm: () => handleDelete(c),
                              })
                            }
                            className="pk-btn pk-btn-sm border border-[#fecaca] text-[#dc2626] hover:bg-[#fef2f2] px-2 cursor-pointer"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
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

      {/* Add / Edit Customer Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pk-modal-backdrop">
          <div className="bg-white w-full max-w-3xl pk-modal flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e2e8f0] bg-[#f8fafc]">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-[10px] bg-[#f0fdfa] border border-[#ccfbf1] text-[#0f766e] flex items-center justify-center shrink-0">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M18 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zM3 19.235v-.11a6.375 6.375 0 0112.75 0v.109A12.318 12.318 0 019.374 21c-2.331 0-4.512-.645-6.374-1.766z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#0f172a]">
                    {editingCustomer ? `Edit Customer — ${editingCustomer.name}` : "Add Customer"}
                  </h2>
                  <p className="text-xs text-[#64748b]">
                    Enter customer profile &amp; insurance preferences
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {!editingCustomer && (
                  <button
                    type="button"
                    onClick={fillDemo}
                    className="pk-btn pk-btn-sm border border-[#5eead4] bg-[#f0fdfa] hover:bg-[#ccfbf1]/50 text-[#0f766e] px-3 py-1.5 text-xs cursor-pointer"
                  >
                    Demo Fill
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="text-[#64748b] hover:text-[#0f172a] text-xl leading-none cursor-pointer px-1"
                >
                  ×
                </button>
              </div>
            </div>

            <form onSubmit={handleSave} className="p-6 overflow-y-auto space-y-5 text-sm">
              {!editingCustomer && (
                <div className="bg-[#f0fdfa] border border-[#ccfbf1] text-[#0f766e] rounded-[9px] px-3.5 py-2.5 text-xs">
                  <strong>Duplicate Guard:</strong> If this mobile number already exists in PolicyKart, that customer is linked to your list instead of creating a duplicate.
                </div>
              )}

              {/* Section 1: Basic Information */}
              <div className="space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-[#64748b]">
                  1. Personal &amp; Financial Profile
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#1e293b] mb-1">Full Name *</label>
                    <input
                      className="pk-input w-full"
                      placeholder="e.g. Princy Vekariya"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1e293b] mb-1">Mobile Number *</label>
                    <div className="flex">
                      <span className="inline-flex items-center px-2.5 rounded-l-[9px] border border-r-0 border-[#cbd5e1] bg-[#f8fafc] text-xs font-medium text-[#64748b]">
                        +91
                      </span>
                      <input
                        className="pk-input w-full !rounded-l-none"
                        placeholder="10-digit mobile number"
                        value={form.mobile}
                        onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                        readOnly={Boolean(editingCustomer)}
                        required
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#1e293b] mb-1">Email Address</label>
                    <input
                      type="email"
                      className="pk-input w-full"
                      placeholder="e.g. rahul@example.com"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1e293b] mb-1">Age *</label>
                    <div className="flex">
                      <input
                        type="number"
                        min={1}
                        max={100}
                        className="pk-input w-full !rounded-r-none"
                        value={form.age}
                        onChange={(e) => setForm({ ...form, age: e.target.value })}
                        required
                      />
                      <span className="inline-flex items-center px-2.5 rounded-r-[9px] border border-l-0 border-[#cbd5e1] bg-[#f8fafc] text-xs text-[#64748b]">
                        yrs
                      </span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1e293b] mb-1">Gender</label>
                    <select
                      className="pk-input w-full bg-white"
                      value={form.gender}
                      onChange={(e) => setForm({ ...form, gender: e.target.value })}
                    >
                      <option>Male</option>
                      <option>Female</option>
                      <option>Other</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#1e293b] mb-1">City</label>
                    <input
                      className="pk-input w-full"
                      placeholder="e.g. Mumbai"
                      value={form.city}
                      onChange={(e) => setForm({ ...form, city: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#1e293b] mb-1">Annual Income *</label>
                    <div className="flex">
                      <span className="inline-flex items-center px-2.5 rounded-l-[9px] border border-r-0 border-[#cbd5e1] bg-[#f8fafc] text-xs font-medium text-[#64748b]">
                        ₹
                      </span>
                      <input
                        type="number"
                        min={0}
                        className="pk-input w-full !rounded-l-none"
                        value={form.income}
                        onChange={(e) => setForm({ ...form, income: e.target.value })}
                        required
                      />
                    </div>
                    <div className="text-[11px] text-[#64748b] mt-1">
                      ₹{Number(form.income || 0).toLocaleString("en-IN")} / year
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 2: Required Insurance Types */}
              <div className="space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wider text-[#64748b]">
                  2. Required Insurance Type(s) *
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {insuranceOptions.map((opt) => {
                    const selected = form.types.includes(opt.key);
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => toggleType(opt.key)}
                        className={`text-left rounded-[11px] border p-3 transition cursor-pointer flex items-start gap-2.5 ${
                          selected
                            ? "border-[#0f766e] bg-[#f0fdfa] ring-2 ring-[#0f766e]/15"
                            : "border-[#e2e8f0] bg-white hover:border-[#cbd5e1]"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={() => {}}
                          className="mt-0.5 w-4 h-4 accent-[#0f766e] pointer-events-none"
                        />
                        <div>
                          <div className="text-xs font-bold text-[#0f172a]">{opt.label}</div>
                          <div className="text-[11px] text-[#64748b]">{opt.desc}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Section 3: Conditional Insurance Details */}
              {form.types.includes("Vehicle") && (
                <div className="border border-[#e2e8f0] bg-[#f8fafc]/60 rounded-[11px] p-4 space-y-3">
                  <div className="text-xs font-bold text-[#0f766e]">Vehicle Insurance Details</div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">Vehicle Type</label>
                      <select
                        className="pk-input w-full bg-white"
                        value={form.vehicleType}
                        onChange={(e) => setForm({ ...form, vehicleType: e.target.value })}
                      >
                        <option>Private Car</option>
                        <option>Two-Wheeler</option>
                        <option>Commercial</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Vehicle Reg. Number</label>
                      <input
                        className="pk-input w-full bg-white"
                        placeholder="e.g. MH02AB1234"
                        value={form.vehicleRegNo}
                        onChange={(e) => setForm({ ...form, vehicleRegNo: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Vehicle Age (Years)</label>
                      <input
                        type="number"
                        min={0}
                        className="pk-input w-full bg-white"
                        value={form.vehicleAge}
                        onChange={(e) => setForm({ ...form, vehicleAge: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              )}

              {form.types.includes("Health") && (
                <div className="border border-[#e2e8f0] bg-[#f8fafc]/60 rounded-[11px] p-4 space-y-2.5">
                  <div className="text-xs font-bold text-[#0f766e]">Health Insurance Details</div>
                  <div className="flex flex-wrap items-center gap-5">
                    <div className="w-40">
                      <label className="block text-xs font-semibold mb-1">Members to Cover</label>
                      <input
                        type="number"
                        min={1}
                        className="pk-input w-full bg-white"
                        value={form.membersCount}
                        onChange={(e) => setForm({ ...form, membersCount: e.target.value })}
                      />
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs mt-4 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.hasPed}
                        onChange={(e) => setForm({ ...form, hasPed: e.target.checked })}
                        className="accent-[#0f766e]"
                      />
                      <span>Has Pre-Existing Disease (Diabetes, BP, Thyroid, etc.)</span>
                    </label>
                  </div>
                </div>
              )}

              {form.types.includes("Life") && (
                <div className="border border-[#e2e8f0] bg-[#f8fafc]/60 rounded-[11px] p-4 space-y-2.5">
                  <div className="text-xs font-bold text-[#0f766e]">Life Insurance Details</div>
                  <div className="flex flex-wrap items-center gap-5">
                    <div className="flex-1 min-w-[200px]">
                      <label className="block text-xs font-semibold mb-1">Occupation</label>
                      <input
                        className="pk-input w-full bg-white"
                        placeholder="e.g. Salaried, Business, Pilot"
                        value={form.occupation}
                        onChange={(e) => setForm({ ...form, occupation: e.target.value })}
                      />
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs mt-4 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.isSmoker}
                        onChange={(e) => setForm({ ...form, isSmoker: e.target.checked })}
                        className="accent-[#0f766e]"
                      />
                      <span>Smoker / Tobacco User</span>
                    </label>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#1e293b] mb-1">Notes</label>
                <textarea
                  rows={2}
                  className="pk-input w-full"
                  placeholder="Optional agent remarks or follow-up notes..."
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </div>

              {error && (
                <div className="bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] rounded-[9px] px-3 py-2 text-xs">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-[#f1f5f9]">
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
                  className="pk-btn pk-btn-primary px-5 py-2 text-xs cursor-pointer disabled:opacity-60"
                >
                  {saving ? "Saving..." : editingCustomer ? "Update Customer" : "Save Customer"}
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
