"use client";

import { useEffect, useState } from "react";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Pagination, { usePagination } from "@/components/ui/Pagination";

function CategoryIcon({ name }) {
  const n = (name || "").toLowerCase();
  if (n.includes("vehicle") || n.includes("motor") || n.includes("car")) {
    return (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" />
      </svg>
    );
  }
  if (n.includes("health") || n.includes("medical")) {
    return (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v6m3-3H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    );
  }
  return (
    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
    </svg>
  );
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmState, setConfirmState] = useState(null);

  const { pagedItems: pagedCategories, paginationProps } = usePagination(categories, 10);

  async function loadCategories() {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/admin/categories");
      const data = await res.json();
      if (Array.isArray(data.categories)) setCategories(data.categories);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/v1/admin/categories")
      .then((r) => r.json())
      .then((data) => {
        if (active && Array.isArray(data.categories)) {
          setCategories(data.categories);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function openAdd() {
    setEditing(null);
    setName("");
    setDescription("");
    setError("");
    setModalOpen(true);
  }

  function openEdit(cat) {
    setEditing(cat);
    setName(cat.name || "");
    setDescription(cat.description || "");
    setError("");
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const url = editing
        ? `/api/v1/admin/categories/${editing.id}`
        : "/api/v1/admin/categories";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Failed to save category.");
        return;
      }
      setModalOpen(false);
      await loadCategories();
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(cat) {
    setError("");
    await fetch(`/api/v1/admin/categories/${cat.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !cat.is_active }),
    });
    await loadCategories();
  }

  async function handleDelete(cat) {
    setError("");
    const res = await fetch(`/api/v1/admin/categories/${cat.id}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.message || "Cannot delete category.");
      return;
    }
    await loadCategories();
  }

  return (
    <div className="max-w-[1520px] mx-auto space-y-5 flex-1 flex flex-col">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0f172a]">Insurance Categories</h1>
          <p className="text-xs text-[#64748b] mt-1">
            Manage insurance categories (Life, Vehicle, Health). Categories used by policies cannot be deleted.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="pk-btn pk-btn-primary px-4 py-2 text-xs w-fit cursor-pointer"
        >
          <span>+ Add Category</span>
        </button>
      </div>

      {error && (
        <div className="bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] rounded-[9px] px-4 py-2.5 text-xs font-medium">
          {error}
        </div>
      )}

      {/* Categories Grid */}
      {loading ? (
        <div className="pk-card p-8 text-center text-sm text-[#64748b]">
          Loading categories...
        </div>
      ) : categories.length === 0 ? (
        <div className="pk-card p-8 text-center text-sm text-[#64748b]">
          No categories found.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {pagedCategories.map((cat) => (
            <div key={cat.id} className="pk-card p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="w-[46px] h-[46px] rounded-[12px] bg-[#d1fae5]/60 text-[#0f766e] flex items-center justify-center shrink-0">
                    <CategoryIcon name={cat.name} />
                  </div>
                  <span
                    className={`pk-badge ${cat.is_active
                      ? "bg-[#d1fae5] text-[#065f46] border border-[#a7f3d0]"
                      : "bg-[#e2e8f0] text-[#334155] border border-[#cbd5e1]"
                      }`}
                  >
                    {cat.is_active ? "Active" : "Inactive"}
                  </span>
                </div>

                <h2 className="text-base font-bold text-[#0f172a]">{cat.name}</h2>
                <p className="text-xs text-[#64748b] mt-1 leading-relaxed">
                  {cat.description || "No description provided."}
                </p>

                <div className="text-s font-semibold text-[#0f766e] mt-3.5">
                  {cat.policies_count} {cat.policies_count === 1 ? "Policy" : "Policies"} linked
                </div>
              </div>

              <div className="flex items-center gap-2 mt-4 pt-1">
                <button
                  type="button"
                  onClick={() => openEdit(cat)}
                  className="flex-1 pk-btn pk-btn-sm pk-btn-outline-primary cursor-pointer"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setConfirmState({
                      title: `${cat.is_active ? "Deactivate" : "Activate"} Category`,
                      message: cat.is_active
                        ? `Deactivating "${cat.name}" will automatically disable all its policies.`
                        : `Activate "${cat.name}" and re-enable its eligible policies?`,
                      confirmText: cat.is_active ? "Deactivate" : "Activate",
                      variant: cat.is_active ? "warning" : "primary",
                      onConfirm: () => toggleStatus(cat),
                    })
                  }
                  className={`pk-btn pk-btn-sm px-3 cursor-pointer ${cat.is_active
                      ? "border border-[#f59e0b] text-[#d97706] hover:bg-[#fffbeb]"
                      : "border border-[#0f766e] text-[#0f766e] hover:bg-[#f0fdfa]"
                    }`}
                >
                  {cat.is_active ? "Deactivate" : "Activate"}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setConfirmState({
                      title: "Delete Category",
                      message: `Are you sure you want to permanently delete "${cat.name}"?`,
                      confirmText: "Delete",
                      variant: "danger",
                      onConfirm: () => handleDelete(cat),
                    })
                  }
                  title="Delete Category"
                  className="pk-btn pk-btn-sm border border-[#fecaca] text-[#dc2626] hover:bg-[#fef2f2] px-2.5 cursor-pointer"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Pagination {...paginationProps} />

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pk-modal-backdrop">
          <div className="bg-white w-full max-w-md pk-modal overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#e2e8f0]">
              <h3 className="text-base font-bold text-[#0f172a]">
                {editing ? "Edit Category" : "Add Category"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-[#64748b] hover:text-[#0f172a] text-xl leading-none cursor-pointer"
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#1e293b] mb-1.5">
                  Category Name <span className="text-[#dc2626]">*</span>
                </label>
                <input
                  className="pk-input w-full"
                  placeholder="e.g. Life Insurance"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1e293b] mb-1.5">
                  Description
                </label>
                <textarea
                  rows={3}
                  className="pk-input w-full"
                  placeholder="Brief description of this insurance category"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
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
                  {saving ? "Saving..." : editing ? "Save Changes" : "Create Category"}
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
