"use client";

import { useEffect, useState } from "react";
import Pagination, { usePagination } from "@/components/ui/Pagination";

export default function AdminAgentCommissionsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/v1/admin/revenue")
      .then((r) => r.json())
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, []);

  const s = data?.summary || {};
  const totalTaxes = Number(s.totalGst || 0) + Number(s.totalTds || 0);
  const { pagedItems: pagedCommissions, paginationProps } = usePagination(data?.commissions || []);

  return (
    <div className="max-w-[1520px] mx-auto space-y-5 flex-1 flex flex-col">
      <div>
        <h1 className="text-xl font-bold text-[#0f172a]">Agent Commissions</h1>
        <p className="text-xs text-[#64748b] mt-1">
          Track gross agent commissions, tax deductions (GST &amp; TDS), net agent payouts, and company payables.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="pk-card p-4">
          <div className="text-xs text-[#64748b]">Gross Agent Commissions</div>
          <div className="text-2xl font-bold text-[#0f172a] mt-1">
            ₹{Number(s.totalGrossCommission || 0).toLocaleString("en-IN")}
          </div>
          <div className="text-[11px] text-[#64748b] mt-0.5">Total commission before deductions</div>
        </div>
        <div className="pk-card p-4">
          <div className="text-xs text-[#64748b]">Tax Deductions (GST + TDS)</div>
          <div className="text-2xl font-bold text-[#0f172a] mt-1">
            ₹{totalTaxes.toLocaleString("en-IN")}
          </div>
          <div className="text-[11px] text-[#64748b] mt-0.5">
            GST ₹{Number(s.totalGst || 0).toLocaleString("en-IN")} · TDS ₹{Number(s.totalTds || 0).toLocaleString("en-IN")}
          </div>
        </div>
        <div className="pk-card p-4 border-[#99f6e4] bg-[#f0fdfa]/40">
          <div className="text-xs text-[#64748b]">Company Payable Amount</div>
          <div className="text-2xl font-bold text-[#0f766e] mt-1">
            ₹{Number(s.totalCompanyPayable || 0).toLocaleString("en-IN")}
          </div>
          <div className="text-[11px] text-[#64748b] mt-0.5">Premium − Gross Commission</div>
        </div>
      </div>

      {/* Agent Commissions Table */}
      <div className="pk-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse pk-table">
            <thead>
              <tr>
                <th>Policy / Number</th>
                <th>Agent</th>
                <th>Company</th>
                <th>Premium</th>
                <th>Gross Comm.</th>
                <th>GST / TDS</th>
                <th>Net to Agent</th>
                <th>Goes to Company</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-[#64748b]">
                    Loading...
                  </td>
                </tr>
              ) : !data?.commissions?.length ? (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-[#64748b]">
                    No approved policy commissions yet.
                  </td>
                </tr>
              ) : (
                pagedCommissions.map((c) => (
                  <tr key={c.application_id}>
                    <td>
                      <div className="font-semibold text-[#0f172a]">{c.policy_name}</div>
                      <div className="text-xs text-[#64748b] font-mono">
                        {c.policy_number || `APP-${c.application_id}`}
                      </div>
                    </td>
                    <td className="text-xs font-medium text-[#334155]">{c.agent_name}</td>
                    <td className="text-xs text-[#475569]">{c.company_name}</td>
                    <td>₹{Number(c.premium_amount || 0).toLocaleString("en-IN")}</td>
                    <td className="text-xs">
                      ₹{Number(c.gross_commission || 0).toLocaleString("en-IN")} ({c.commission_rate}%)
                    </td>
                    <td className="text-xs text-[#64748b]">
                      ₹{Number(c.gst_amount || 0).toLocaleString("en-IN")} / ₹{Number(c.tds_amount || 0).toLocaleString("en-IN")}
                    </td>
                    <td className="font-semibold text-[#0f766e]">
                      ₹{Number(c.net_commission || 0).toLocaleString("en-IN")}
                    </td>
                    <td className="font-semibold text-[#0f172a]">
                      ₹{Number(c.company_payable || 0).toLocaleString("en-IN")}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Pagination {...paginationProps} />
    </div>
  );
}
