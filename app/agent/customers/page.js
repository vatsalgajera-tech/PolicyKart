"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import ConfirmModal from "@/components/ui/ConfirmModal";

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

function StatusBadge({ status }) {
  const s = (status || "New").toLowerCase();
  const cls =
    s === "active"
      ? "bg-[#d1fae5] text-[#065f46] border border-[#a7f3d0]"
      : s === "applied" || s === "opened"
      ? "bg-[#ede9fe] text-[#5b21b6] border border-[#ddd6fe]"
      : "bg-[#e0f2fe] text-[#075985] border border-[#bae6fd]";
  return <span className={`pk-badge ${cls}`}>{status}</span>;
}

export default function AgentCustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [modalOpen, setModalOpen] = useState(false);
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
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCustomers();
  }, []);

  const filtered = useMemo(() => {
    return customers.filter((c) => {
      if (statusFilter !== "All" && c.status !== statusFilter) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        c.name?.toLowerCase().includes(q) ||
        c.mobile?.toLowerCase().includes(q) ||
        c.email?.toLowerCase().includes(q)
      );
    });
  }, [customers, search, statusFilter]);

  function openAdd() {
    setForm(EMPTY_FORM);
    setError("");
    setModalOpen(true);
  }

  function openEdit(c) {
    const req = c.requirements || {};
    setForm({
      name: c.name || "",
      mobile: c.mobile || "",
      email: c.email || "",
      age: String(req.age ?? 30),
      gender: req.gender || "Male",
      city: req.city || c.basic_details?.city || "Mumbai",
      income: String(req.income ?? 600000),
      types: Array.isArray(req.types) ? req.types : ["Life"],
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
          name: form.name,
          mobile: form.mobile,
          email: form.email,
          age: Number(form.age),
          gender: form.gender,
          city: form.city,
          income: Number(form.income),
          types: form.types,
          vehicle: { type: form.vehicleType, regNo: form.vehicleRegNo, age: Number(form.vehicleAge) },
          health: { members: Number(form.membersCount), hasPed: form.hasPed },
          life: { occupation: form.occupation, isSmoker: form.isSmoker },
          notes: form.notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Failed to save customer.");
        return;
      }
      setModalOpen(false);
      await loadCustomers();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(c) {
    await fetch(`/api/v1/agent/customers?customerId=${c.id}`, { method: "DELETE" });
    await loadCustomers();
  }

  return (
    <div className="max-w-[1520px] mx-auto space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0f172a]">My Customers</h1>
          <p className="text-xs text-[#64748b] mt-1">
            Add and manage your customers, insurance requirements, and policy share links.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            className="pk-input bg-white text-xs"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="New">New</option>
            <option value="Opened">Opened</option>
            <option value="Applied">Applied</option>
            <option value="Active">Active</option>
          </select>
          <input
            className="pk-input text-xs bg-white w-44"
            placeholder="Search name, mobile..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button
            type="button"
            onClick={() => {
              setStatusFilter("All");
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
                  <td colSpan={5} className="text-center py-8 text-[#64748b]">Loading customers...</td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-8 text-[#64748b]">No customers found.</td>
                </tr>
              ) : (
                filtered.map((c) => {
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
                              className="px-2 py-0.5 rounded bg-[#f8fafc] border border-[#e2e8f0] text-xs font-medium text-[#334155]"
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
                            href="/agent/control-panel"
                            className="pk-btn pk-btn-sm pk-btn-primary cursor-pointer"
                          >
                            Send Link
                          </Link>
                          <button
                            type="button"
                            title="Edit Customer"
                            onClick={() => openEdit(c)}
                            className="pk-btn pk-btn-sm border border-[#93c5fd] text-[#2563eb] hover:bg-[#eff6ff] px-2 cursor-pointer"
                          >
                            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" />
                            </svg>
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

      {/* Add / Edit Customer Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pk-modal-backdrop">
          <div className="bg-white w-full max-w-3xl pk-modal flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e2e8f0]">
              <h2 className="text-lg font-bold text-[#0f172a]">Add Customer</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-[#64748b] hover:text-[#0f172a] text-xl leading-none cursor-pointer"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 overflow-y-auto space-y-4 text-sm">
              <div className="bg-[#e0f2fe] border border-[#bae6fd] text-[#075985] rounded-[9px] px-3.5 py-2.5 text-xs">
                <strong>Duplicate Guard (CUS-4):</strong> If mobile number already exists in PolicyKart, that customer is linked to your list instead of creating a duplicate!
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1">Full Name *</label>
                  <input className="pk-input w-full" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1">Mobile Number *</label>
                  <input className="pk-input w-full" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} required />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1">Email</label>
                  <input type="email" className="pk-input w-full" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1">Age *</label>
                  <input type="number" className="pk-input w-full" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} required />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1">Gender</label>
                  <select className="pk-input w-full bg-white" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                    <option>Male</option><option>Female</option><option>Other</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1">City</label>
                  <input className="pk-input w-full" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1">Annual Income (₹) *</label>
                  <input type="number" className="pk-input w-full" value={form.income} onChange={(e) => setForm({ ...form, income: e.target.value })} required />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1e293b] mb-1.5">Required Insurance Type(s) *</label>
                <div className="flex flex-wrap gap-4">
                  {["Life", "Vehicle", "Health"].map((t) => (
                    <label key={t} className="inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer">
                      <input type="checkbox" checked={form.types.includes(t)} onChange={() => toggleType(t)} className="accent-[#0f766e]" />
                      <span>{t}</span>
                    </label>
                  ))}
                </div>
              </div>

              {form.types.includes("Vehicle") && (
                <div className="border border-[#e2e8f0] rounded-[10px] p-3.5 space-y-3">
                  <div className="text-xs font-bold text-[#0f766e]">Vehicle Insurance Details</div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1">Vehicle Type</label>
                      <select className="pk-input w-full bg-white" value={form.vehicleType} onChange={(e) => setForm({ ...form, vehicleType: e.target.value })}>
                        <option>Private Car</option><option>Two-Wheeler</option><option>Commercial</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Vehicle Reg. Number</label>
                      <input className="pk-input w-full" placeholder="e.g. MH02AB1234" value={form.vehicleRegNo} onChange={(e) => setForm({ ...form, vehicleRegNo: e.target.value })} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Vehicle Age (Years)</label>
                      <input type="number" className="pk-input w-full" value={form.vehicleAge} onChange={(e) => setForm({ ...form, vehicleAge: e.target.value })} />
                    </div>
                  </div>
                </div>
              )}

              {form.types.includes("Health") && (
                <div className="border border-[#e2e8f0] rounded-[10px] p-3.5 space-y-2">
                  <div className="text-xs font-bold text-[#0f766e]">Health Insurance Details</div>
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="w-40">
                      <label className="block text-xs font-semibold mb-1">Members to Cover</label>
                      <input type="number" className="pk-input w-full" value={form.membersCount} onChange={(e) => setForm({ ...form, membersCount: e.target.value })} />
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs mt-4 cursor-pointer">
                      <input type="checkbox" checked={form.hasPed} onChange={(e) => setForm({ ...form, hasPed: e.target.checked })} className="accent-[#0f766e]" />
                      <span>Has Pre-Existing Disease (Diabetes, BP, Thyroid, etc.)</span>
                    </label>
                  </div>
                </div>
              )}

              {form.types.includes("Life") && (
                <div className="border border-[#e2e8f0] rounded-[10px] p-3.5 space-y-2">
                  <div className="text-xs font-bold text-[#0f766e]">Life Insurance Details</div>
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex-1 min-w-[200px]">
                      <label className="block text-xs font-semibold mb-1">Occupation</label>
                      <input className="pk-input w-full" placeholder="e.g. Salaried, Business, Pilot" value={form.occupation} onChange={(e) => setForm({ ...form, occupation: e.target.value })} />
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs mt-4 cursor-pointer">
                      <input type="checkbox" checked={form.isSmoker} onChange={(e) => setForm({ ...form, isSmoker: e.target.checked })} className="accent-[#0f766e]" />
                      <span>Smoker / Tobacco User</span>
                    </label>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#1e293b] mb-1">Notes</label>
                <textarea rows={2} className="pk-input w-full" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>

              {error && (
                <div className="bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] rounded-[9px] px-3 py-2 text-xs">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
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
                  {saving ? "Saving..." : "Save Customer"}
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
