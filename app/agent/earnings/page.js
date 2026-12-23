"use client";

import { useEffect, useMemo, useState } from "react";
import Pagination, { usePagination } from "@/components/ui/Pagination";

function formatDateOnly(val) {
  if (!val) return "—";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toISOString().slice(0, 10);
}

export default function AgentEarningsPage() {
  const [commissions, setCommissions] = useState([]);
  const [rates, setRates] = useState({ platform_charge_rate: 10, gst_rate: 18, tds_rate: 5 });
  const [loading, setLoading] = useState(true);
  const [payoutFilter, setPayoutFilter] = useState("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/v1/agent/earnings")
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        if (Array.isArray(d.commissions)) setCommissions(d.commissions);
        if (d.currentRates) setRates(d.currentRates);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const totals = useMemo(() => {
    return commissions.reduce(
      (acc, c) => {
        acc.gross += Number(c.gross_commission || 0);
        acc.platform += Number(c.platform_charge || 0);
        acc.tax += Number(c.gst_amount || 0) + Number(c.tds_amount || 0);
        acc.net += Number(c.net_commission || 0);
        if (c.commission_paid_at) acc.paid += Number(c.net_commission || 0);
        else acc.pending += Number(c.net_commission || 0);
        return acc;
      },
      { gross: 0, platform: 0, tax: 0, net: 0, paid: 0, pending: 0 }
    );
  }, [commissions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return commissions.filter((c) => {
      if (payoutFilter === "paid" && !c.commission_paid_at) return false;
      if (payoutFilter === "pending" && c.commission_paid_at) return false;
      if (!q) return true;
      return (
        c.policy_number?.toLowerCase().includes(q) ||
        c.customer_name?.toLowerCase().includes(q) ||
        c.policy_name?.toLowerCase().includes(q) ||
        c.company_name?.toLowerCase().includes(q)
      );
    });
  }, [commissions, payoutFilter, search]);

  const { pagedItems: pagedCommissions, paginationProps } = usePagination(filtered);

  return (
    <div className="max-w-[1520px] mx-auto space-y-5 flex-1 flex flex-col">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0f172a]">Earnings &amp; Commissions</h1>
          <p className="text-xs text-[#64748b] mt-1">
            Gross commissions, platform charge, GST, TDS deductions, and net agent payouts computed per PolicyKart rules.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            className="pk-input bg-white text-xs"
            value={payoutFilter}
            onChange={(e) => setPayoutFilter(e.target.value)}
          >
            <option value="all">All Payouts</option>
            <option value="paid">Paid Out</option>
            <option value="pending">Pending Payout</option>
          </select>
          <input
            className="pk-input bg-white text-xs w-full sm:w-52"
            placeholder="Search policy, customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="pk-card p-4">
          <div className="text-xs text-[#64748b]">Gross Commission</div>
          <div className="text-2xl font-bold text-[#0f172a] mt-1">
            ₹{totals.gross.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
          </div>
        </div>
        <div className="pk-card p-4">
          <div className="text-xs text-[#64748b]">Platform Charge</div>
          <div className="text-2xl font-bold text-[#dc2626] mt-1">
            -₹{totals.platform.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
          </div>
        </div>
        <div className="pk-card p-4">
          <div className="text-xs text-[#64748b]">GST + TDS Deductions</div>
          <div className="text-2xl font-bold text-[#d97706] mt-1">
            -₹{totals.tax.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
          </div>
        </div>
        <div className="pk-card p-4">
          <div className="text-xs text-[#64748b]">Net Earnings</div>
          <div className="text-2xl font-bold text-[#0f766e] mt-1">
            ₹{totals.net.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
          </div>
          <div className="text-[11px] text-[#64748b] mt-1">
            Paid: ₹{totals.paid.toLocaleString("en-IN")} • Pending: ₹{totals.pending.toLocaleString("en-IN")}
          </div>
        </div>
      </div>
      {/* Commission Breakdown Table */}
      <div className="pk-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse pk-table">
            <thead>
              <tr>
                <th>Policy No</th>
                <th>Customer</th>
                <th>Policy &amp; Company</th>
                <th>Premium</th>
                <th>Rate</th>
                <th>Gross</th>
                <th>Platform</th>
                <th>GST</th>
                <th>TDS</th>
                <th>Net Earnings</th>
                <th>Payout Status</th>
              </tr>
            </thead>
            <tbody className="text-xs">
              {loading ? (
                <tr>
                  <td colSpan={11} className="text-center py-8 text-[#64748b]">
                    Loading commission statements...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={11} className="text-center py-8 text-[#64748b]">
                    No approved policies with commissions yet.
                  </td>
                </tr>
              ) : (
                pagedCommissions.map((c) => (
                  <tr key={c.application_id}>
                    <td>
                      <div className="font-mono font-bold text-[#db2777]">{c.policy_number}</div>
                      <div className="text-[11px] text-[#64748b]">{formatDateOnly(c.approved_at)}</div>
                    </td>
                    <td>
                      <div className="font-semibold text-[#0f172a]">{c.customer_name}</div>
                      <div className="text-[11px] text-[#64748b]">{c.customer_mobile}</div>
                    </td>
                    <td>
                      <div className="font-semibold text-[#0f172a]">{c.policy_name}</div>
                      <div className="text-[11px] text-[#64748b]">{c.company_name}</div>
                    </td>
                    <td className="font-medium text-[#0f172a]">
                      ₹{Number(c.premium_amount || 0).toLocaleString("en-IN")}
                    </td>
                    <td className="font-bold text-[#334155]">{c.commission_rate}%</td>
                    <td className="font-semibold text-[#0f172a]">
                      ₹{Number(c.gross_commission || 0).toLocaleString("en-IN")}
                    </td>
                    <td className="text-[#dc2626]">
                      -₹{Number(c.platform_charge || 0).toLocaleString("en-IN")}
                      <div className="text-[10px] text-[#64748b]">({c.platform_charge_rate}%)</div>
                    </td>
                    <td className="text-[#d97706]">
                      -₹{Number(c.gst_amount || 0).toLocaleString("en-IN")}
                      <div className="text-[10px] text-[#64748b]">({c.gst_rate}%)</div>
                    </td>
                    <td className="text-[#d97706]">
                      -₹{Number(c.tds_amount || 0).toLocaleString("en-IN")}
                      <div className="text-[10px] text-[#64748b]">({c.tds_rate}%)</div>
                    </td>
                    <td className="font-extrabold text-[#0f766e]">
                      ₹{Number(c.net_commission || 0).toLocaleString("en-IN")}
                    </td>
                    <td>
                      {c.commission_paid_at ? (
                        <span className="pk-badge bg-[#d1fae5] text-[#065f46] border border-[#a7f3d0]">
                          Paid ({formatDateOnly(c.commission_paid_at)})
                        </span>
                      ) : (
                        <span className="pk-badge bg-[#fef3c7] text-[#92400e] border border-[#fde68a]">
                          Pending Payout
                        </span>
                      )}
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
