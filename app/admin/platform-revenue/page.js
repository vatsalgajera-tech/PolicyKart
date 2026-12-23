"use client";

import { useEffect, useState } from "react";
import Pagination, { usePagination } from "@/components/ui/Pagination";

export default function AdminPlatformRevenuePage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/v1/admin/revenue")
      .then((r) => r.json())
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, []);

  const s = data?.summary || {};
  const { pagedItems: pagedRegPayments, paginationProps } = usePagination(data?.regPayments || []);

  return (
    <div className="max-w-[1520px] mx-auto space-y-5 flex-1 flex flex-col">
      <div>
        <h1 className="text-xl font-bold text-[#0f172a]">Platform Revenue</h1>
        <p className="text-xs text-[#64748b] mt-1">
          Detailed breakdown of PolicyKart earnings from agent registration fees and policy platform charges.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="pk-card p-4 border-[#99f6e4] bg-[#f0fdfa]/40">
          <div className="text-xs text-[#64748b]">Total Platform Revenue</div>
          <div className="text-2xl font-bold text-[#0f766e] mt-1">
            ₹{Number(s.totalPlatformRevenue || 0).toLocaleString("en-IN")}
          </div>
          <div className="text-[11px] text-[#64748b] mt-0.5">Reg fees + Platform charges</div>
        </div>
        <div className="pk-card p-4">
          <div className="text-xs text-[#64748b]">Agent Registration Fees</div>
          <div className="text-2xl font-bold text-[#0f172a] mt-1">
            ₹{Number(s.totalRegFees || 0).toLocaleString("en-IN")}
          </div>
          <div className="text-[11px] text-[#64748b] mt-0.5">One-time onboarding fees</div>
        </div>
        <div className="pk-card p-4">
          <div className="text-xs text-[#64748b]">Platform Charges</div>
          <div className="text-2xl font-bold text-[#0f172a] mt-1">
            ₹{Number(s.totalPlatformCharges || 0).toLocaleString("en-IN")}
          </div>
          <div className="text-[11px] text-[#64748b] mt-0.5">Deducted from policy commissions</div>
        </div>
      </div>

      <div className="pk-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse pk-table">
            <thead>
              <tr>
                <th>Revenue Source</th>
                <th>Agent</th>
                <th>Order ID</th>
                <th>Date</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {loading ? (
                <tr><td colSpan={5} className="text-center py-8 text-[#64748b]">Loading...</td></tr>
              ) : (
                <>
                  <tr className="bg-[#f0fdfa]/50 font-semibold">
                    <td>Platform Charges (Policy Commissions)</td>
                    <td>All Approved Policies</td>
                    <td>—</td>
                    <td>—</td>
                    <td className="text-[#0f766e]">
                      ₹{Number(s.totalPlatformCharges || 0).toLocaleString("en-IN")}
                    </td>
                  </tr>
                  {pagedRegPayments.map((p) => (
                    <tr key={p.id}>
                      <td>Agent Registration Fee</td>
                      <td>
                        <div className="font-medium text-[#0f172a]">{p.agent_name}</div>
                        <div className="text-xs text-[#64748b]">{p.agent_email}</div>
                      </td>
                      <td className="font-mono text-xs text-[#64748b]">{p.gateway_order_id}</td>
                      <td className="text-xs text-[#64748b]">
                        {p.created_at ? new Date(p.created_at).toLocaleDateString("en-IN") : "—"}
                      </td>
                      <td className="font-semibold text-[#0f766e]">
                        ₹{Number(p.amount || 0).toLocaleString("en-IN")}
                      </td>
                    </tr>
                  ))}
                </>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination {...paginationProps} />
    </div>
  );
}
