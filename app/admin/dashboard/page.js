"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import StatusPieChart from "@/components/charts/StatusPieChart";

export default function AdminDashboardPage() {
  const [range, setRange] = useState("all");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  async function loadDashboard() {
    setLoading(true);
    try {
      const res = await fetch(`/api/v1/admin/dashboard?range=${range}`);
      const d = await res.json();
      setData(d);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetch(`/api/v1/admin/dashboard?range=${range}`)
      .then((r) => r.json())
      .then((d) => {
        if (active) setData(d);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [range]);

  const s = data?.stats || {};
  const revBars = [
    { label: "Registration Fees", value: s.registrationFees || 0, color: "#0f766e" },
    { label: "Platform Charges", value: s.platformCharges || 0, color: "#0ea5e9" },
    { label: "Agent Commissions", value: s.agentCommissions || 0, color: "#10b981" },
  ];
  const maxRev = Math.max(1, ...revBars.map((b) => b.value));

  return (
    <div className="max-w-[1520px] mx-auto space-y-5">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0f172a]">Admin Dashboard</h1>
          <p className="text-xs text-[#64748b] mt-1">
            Overview of platform performance, active policies, agents, and revenue.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <select
            className="pk-input bg-white text-xs"
            value={range}
            onChange={(e) => setRange(e.target.value)}
          >
            <option value="all">Period: All Time</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
          </select>
          <button
            type="button"
            onClick={loadDashboard}
            className="pk-btn border border-[#cbd5e1] bg-white hover:bg-[#f8fafc] text-[#334155] px-3.5 py-2 text-xs cursor-pointer"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* 6 Stat Cards (clickable) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link
          href="/admin/agents"
          className="pk-card pk-stat-card p-4 block cursor-pointer hover:border-[#0f766e]/40 hover:shadow-md transition"
        >
          <div className="text-xs text-[#64748b]">Agents</div>
          <div className="text-2xl font-bold text-[#0f172a] mt-1">{loading ? "—" : s.agents}</div>
          <div className="text-[11px] text-[#64748b] mt-0.5">{s.pendingAgents || 0} pending</div>
        </Link>
        <Link
          href="/admin/customers"
          className="pk-card pk-stat-card p-4 block cursor-pointer hover:border-[#0f766e]/40 hover:shadow-md transition"
        >
          <div className="text-xs text-[#64748b]">Customers</div>
          <div className="text-2xl font-bold text-[#0f172a] mt-1">{loading ? "—" : s.customers}</div>
          <div className="text-[11px] text-[#64748b] mt-0.5">Across all agents</div>
        </Link>
        <Link
          href="/admin/applications"
          className="pk-card pk-stat-card p-4 block cursor-pointer hover:border-[#0f766e]/40 hover:shadow-md transition"
        >
          <div className="text-xs text-[#64748b]">Applications</div>
          <div className="text-2xl font-bold text-[#0f172a] mt-1">{loading ? "—" : s.applications}</div>
          <div className="text-[11px] text-[#64748b] mt-0.5">{s.pendingApps || 0} pending review</div>
        </Link>
        <Link
          href="/admin/claims"
          className="pk-card pk-stat-card p-4 block cursor-pointer hover:border-[#0f766e]/40 hover:shadow-md transition"
        >
          <div className="text-xs text-[#64748b]">Claims</div>
          <div className="text-2xl font-bold text-[#0f172a] mt-1">{loading ? "—" : s.claims}</div>
          <div className="text-[11px] text-[#64748b] mt-0.5">{s.openClaims || 0} open</div>
        </Link>
        <Link
          href="/admin/payments"
          className="pk-card pk-stat-card p-4 border-[#99f6e4] bg-[#f0fdfa]/40 block cursor-pointer hover:border-[#0f766e]/50 hover:shadow-md transition"
        >
          <div className="text-xs text-[#64748b]">Premium Collected</div>
          <div className="text-2xl font-bold text-[#0f766e] mt-1">
            ₹{Number(s.premiumCollected || 0).toLocaleString("en-IN")}
          </div>
          <div className="text-[11px] text-[#64748b] mt-0.5">Successful payments</div>
        </Link>
        <Link
          href="/admin/platform-revenue"
          className="pk-card pk-stat-card p-4 block cursor-pointer hover:border-[#0f766e]/40 hover:shadow-md transition"
        >
          <div className="text-xs text-[#64748b]">Platform Revenue</div>
          <div className="text-2xl font-bold text-[#0f766e] mt-1">
            ₹{Number(s.platformRevenue || 0).toLocaleString("en-IN")}
          </div>
          <div className="text-[11px] text-[#64748b] mt-0.5">Reg fees + charges</div>
        </Link>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 pk-card p-5">
          <h2 className="text-sm font-bold text-[#0f172a] mb-4">
            Platform Revenue (Registration Fees &amp; Platform Charges)
          </h2>
          <div className="h-52 flex items-end justify-around gap-6 border-b border-[#e2e8f0] pb-2 pt-4">
            {revBars.map((b) => (
              <div key={b.label} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                <span className="text-xs font-bold text-[#0f172a]">
                  ₹{Number(b.value).toLocaleString("en-IN")}
                </span>
                <div
                  className="w-full max-w-[100px] rounded-t-[8px] transition-all"
                  style={{
                    height: `${Math.max(8, (b.value / maxRev) * 100)}%`,
                    backgroundColor: b.color,
                  }}
                />
                <span className="text-[11px] text-[#64748b] text-center">{b.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5">
          <StatusPieChart items={data?.appsByStatus || []} title="Applications by Status" />
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="pk-card p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-[#0f172a]">Pending Agent Verifications</h2>
            <Link href="/admin/agents" className="pk-btn pk-btn-sm pk-btn-outline-primary">
              View All Agents
            </Link>
          </div>
          {!data?.pendingAgents?.length ? (
            <p className="text-xs text-[#64748b]">No pending agent verifications.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse pk-table text-xs">
                <thead>
                  <tr>
                    <th>Agent</th>
                    <th>Companies</th>
                    <th>Fee</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {data.pendingAgents.map((a) => (
                    <tr key={a.id}>
                      <td>
                        <div className="font-semibold text-[#0f172a]">{a.name}</div>
                        <div className="text-[#64748b]">{a.email}</div>
                      </td>
                      <td>{a.companies_count} selected</td>
                      <td>
                        <span className="pk-badge bg-[#d1fae5] text-[#065f46]">
                          {a.reg_fee_status === "success" ? "Success" : "Pending"}
                        </span>
                      </td>
                      <td className="text-right">
                        <Link href="/admin/agents" className="pk-btn pk-btn-sm pk-btn-primary">
                          Verify Now
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="pk-card p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-[#0f172a]">Top Performing Agents</h2>
            <Link href="/admin/revenue" className="pk-btn pk-btn-sm border border-[#cbd5e1] text-[#334155]">
              Revenue Details
            </Link>
          </div>
          {!data?.topAgents?.length ? (
            <p className="text-xs text-[#64748b]">No approved agents yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse pk-table text-xs">
                <thead>
                  <tr>
                    <th>Agent</th>
                    <th>Policies Sold</th>
                    <th>Premium Collected</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.topAgents.map((a) => (
                    <tr key={a.id}>
                      <td>
                        <div className="font-semibold text-[#0f172a]">{a.name}</div>
                        <div className="text-[#64748b]">{a.basic_details?.agencyName || "Individual Advisor"}</div>
                      </td>
                      <td>{a.policies_sold}</td>
                      <td className="font-semibold">₹{Number(a.premium_collected || 0).toLocaleString("en-IN")}</td>
                      <td>
                        <span className="pk-badge bg-[#d1fae5] text-[#065f46]">Approved</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
