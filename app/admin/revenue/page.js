"use client";

import { useEffect, useState } from "react";

export default function AdminRevenuePage() {
  const [tab, setTab] = useState("commissions");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/v1/admin/revenue")
      .then((r) => r.json())
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, []);

  const s = data?.summary || {};

  return (
    <div className="max-w-[1520px] mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0f172a]">Revenue &amp; Commissions</h1>
          <p className="text-xs text-[#64748b] mt-1">
            Track agent commissions, net company payables (Premium − Commission), and platform earnings.
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-[#f1f5f9] p-1 rounded-[10px] border border-[#e2e8f0]">
          <button
            type="button"
            onClick={() => setTab("commissions")}
            className={`px-3.5 py-1.5 rounded-[8px] text-xs font-semibold cursor-pointer ${
              tab === "commissions" ? "bg-white text-[#0f766e] shadow-sm" : "text-[#64748b]"
            }`}
          >
            Agent Commissions &amp; Company Payouts
          </button>
          <button
            type="button"
            onClick={() => setTab("platform")}
            className={`px-3.5 py-1.5 rounded-[8px] text-xs font-semibold cursor-pointer ${
              tab === "platform" ? "bg-white text-[#0f766e] shadow-sm" : "text-[#64748b]"
            }`}
          >
            Platform Revenue Breakdown
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="pk-card p-4">
          <div className="text-xs text-[#64748b]">Total Platform Revenue</div>
          <div className="text-2xl font-bold text-[#0f766e] mt-1">
            ₹{Number(s.totalPlatformRevenue || 0).toLocaleString("en-IN")}
          </div>
          <div className="text-[11px] text-[#64748b] mt-0.5">Reg fees + Platform charges</div>
        </div>
        <div className="pk-card p-4">
          <div className="text-xs text-[#64748b]">Agent Net Commissions</div>
          <div className="text-2xl font-bold text-[#0f172a] mt-1">
            ₹{Number(s.totalAgentNet || 0).toLocaleString("en-IN")}
          </div>
          <div className="text-[11px] text-[#64748b] mt-0.5">After platform charge, GST &amp; TDS</div>
        </div>
        <div className="pk-card p-4">
          <div className="text-xs text-[#64748b]">Company Payable Amount</div>
          <div className="text-2xl font-bold text-[#0f172a] mt-1">
            ₹{Number(s.totalCompanyPayable || 0).toLocaleString("en-IN")}
          </div>
          <div className="text-[11px] text-[#64748b] mt-0.5">Premium − Gross Commission</div>
        </div>
        <div className="pk-card p-4">
          <div className="text-xs text-[#64748b]">Registration Fees</div>
          <div className="text-2xl font-bold text-[#0f172a] mt-1">
            ₹{Number(s.totalRegFees || 0).toLocaleString("en-IN")}
          </div>
          <div className="text-[11px] text-[#64748b] mt-0.5">Agent onboarding fees</div>
        </div>
      </div>

      {tab === "commissions" ? (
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
                  <th>Net to Agent</th>
                  <th>Goes to Company</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {loading ? (
                  <tr><td colSpan={7} className="text-center py-8 text-[#64748b]">Loading...</td></tr>
                ) : !data?.commissions?.length ? (
                  <tr><td colSpan={7} className="text-center py-8 text-[#64748b]">No approved policy commissions yet.</td></tr>
                ) : (
                  data.commissions.map((c) => (
                    <tr key={c.application_id}>
                      <td>
                        <div className="font-semibold text-[#0f172a]">{c.policy_name}</div>
                        <div className="text-xs text-[#64748b] font-mono">{c.policy_number || `APP-${c.application_id}`}</div>
                      </td>
                      <td className="text-xs font-medium text-[#334155]">{c.agent_name}</td>
                      <td className="text-xs text-[#475569]">{c.company_name}</td>
                      <td>₹{Number(c.premium_amount || 0).toLocaleString("en-IN")}</td>
                      <td className="text-xs">
                        ₹{Number(c.gross_commission || 0).toLocaleString("en-IN")} ({c.commission_rate}%)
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
      ) : (
        <div className="pk-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse pk-table">
              <thead>
                <tr>
                  <th>Revenue Source</th>
                  <th>Agent</th>
                  <th>Order ID</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                <tr className="bg-[#f0fdfa]/50 font-semibold">
                  <td>Platform Charges (from Policy Commissions)</td>
                  <td>All Approved Policies</td>
                  <td>—</td>
                  <td className="text-[#0f766e]">₹{Number(s.totalPlatformCharges || 0).toLocaleString("en-IN")}</td>
                </tr>
                {(data?.regPayments || []).map((p) => (
                  <tr key={p.id}>
                    <td>Agent Registration Fee</td>
                    <td>
                      <div className="font-medium text-[#0f172a]">{p.agent_name}</div>
                      <div className="text-xs text-[#64748b]">{p.agent_email}</div>
                    </td>
                    <td className="font-mono text-xs text-[#64748b]">{p.gateway_order_id}</td>
                    <td className="font-semibold text-[#0f766e]">₹{Number(p.amount || 0).toLocaleString("en-IN")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
