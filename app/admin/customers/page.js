"use client";

import { useEffect, useMemo, useState } from "react";
import Pagination, { usePagination } from "@/components/ui/Pagination";

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    fetch("/api/v1/admin/customers")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.customers)) setCustomers(d.customers);
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name?.toLowerCase().includes(q) ||
        c.email?.toLowerCase().includes(q) ||
        c.mobile?.toLowerCase().includes(q) ||
        c.user_code?.toLowerCase().includes(q) ||
        c.basic_details?.city?.toLowerCase().includes(q) ||
        c.agent_name?.toLowerCase().includes(q) ||
        c.agent_code?.toLowerCase().includes(q) ||
        c.agent_email?.toLowerCase().includes(q)
    );
  }, [customers, search]);

  const { pagedItems: pagedCustomers, paginationProps } = usePagination(filtered);

  return (
    <div className="max-w-[1520px] mx-auto space-y-5 flex-1 flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0f172a]">Registered Customers</h1>
          <p className="text-xs text-[#64748b] mt-1">
            View all policyholders, their contact details, applications, and active policies.
          </p>
        </div>
        <input
          className="pk-input w-full sm:w-72 text-xs bg-white"
          placeholder="Search name, email, mobile, ID, agent..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="pk-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse pk-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>User Code</th>
                <th>Added By Agent</th>
                <th>City</th>
                <th>Applications</th>
                <th>Active Policies</th>
                <th>Joined</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-[#64748b]">
                    Loading customers...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-[#64748b]">
                    No customers found.
                  </td>
                </tr>
              ) : (
                pagedCustomers.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <div className="font-semibold text-[#0f172a]">{c.name}</div>
                      <div className="text-xs text-[#64748b]">
                        {c.email} • {c.mobile || "—"}
                      </div>
                    </td>
                    <td>
                      <span className="text-xs font-medium text-[#0f766e] bg-[#f0fdfa] border border-[#ccfbf1] px-2.5 py-0.5 rounded-full">
                        {c.user_code}
                      </span>
                    </td>
                    <td>
                      {c.agent_name ? (
                        <div>
                          <div className="font-medium text-[#0f172a]">{c.agent_name}</div>
                          <div className="text-xs text-[#64748b]">{c.agent_code || c.agent_email}</div>
                        </div>
                      ) : (
                        <span className="text-xs text-[#64748b]">—</span>
                      )}
                    </td>
                    <td className="text-[#334155]">{c.basic_details?.city || "—"}</td>
                    <td className="font-semibold text-[#0f172a]">{c.applications_count}</td>
                    <td className="font-semibold text-[#0f766e]">{c.active_policies_count}</td>
                    <td className="text-xs text-[#64748b]">
                      {c.created_at ? new Date(c.created_at).toLocaleDateString("en-IN") : "—"}
                    </td>
                    <td className="text-right">
                      <button
                        type="button"
                        onClick={() => setSelected(c)}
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

      <Pagination {...paginationProps} />

      {
        selected && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pk-modal-backdrop">
            <div className="bg-white w-full max-w-lg pk-modal overflow-y-auto">
              <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[#e2e8f0]">
                <h2 className="text-base font-bold text-[#0f172a]">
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
              <div className="p-5 sm:p-6 space-y-3 text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <div className="text-xs text-[#64748b]">Email</div>
                    <div className="font-semibold text-[#0f172a] break-all">{selected.email}</div>
                  </div>
                  <div>
                    <div className="text-xs text-[#64748b]">Mobile</div>
                    <div className="font-semibold text-[#0f172a]">{selected.mobile || "—"}</div>
                  </div>
                  <div>
                    <div className="text-xs text-[#64748b]">City</div>
                    <div className="text-[#1e293b]">{selected.basic_details?.city || "—"}</div>
                  </div>
                  <div>
                    <div className="text-xs text-[#64748b]">Added By Agent</div>
                    <div className="font-semibold text-[#0f172a]">
                      {selected.agent_name ? `${selected.agent_name} (${selected.agent_code || "—"})` : "—"}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#64748b]">DOB / Gender</div>
                    <div className="text-[#1e293b]">
                      {selected.basic_details?.dob || "—"} {selected.basic_details?.gender ? `• ${selected.basic_details.gender}` : ""}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#64748b]">Applications</div>
                    <div className="font-semibold text-[#0f172a]">{selected.applications_count}</div>
                  </div>
                  <div>
                    <div className="text-xs text-[#64748b]">Active Policies</div>
                    <div className="font-semibold text-[#0f766e]">{selected.active_policies_count}</div>
                  </div>
                </div>
              </div>
              <div className="flex justify-end px-6 py-3.5 border-t border-[#e2e8f0] bg-[#f8fafc]">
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
        )
      }
    </div >
  );
}
