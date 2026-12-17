"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function AgentDashboardPage() {
  const [range, setRange] = useState("all");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/v1/agent/dashboard?range=${range}`)
      .then((r) => r.json())
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, [range]);

  const s = data?.stats || {};
  const barItems = [
    { label: "Links Sent", value: s.linksSent || 0, color: "#6366f1" },
    { label: "Apps Submitted", value: s.totalApplications || 0, color: "#f59e0b" },
    { label: "Approved Policies", value: s.approvedPolicies || 0, color: "#0f766e" },
    { label: "Claims", value: s.claims || 0, color: "#ef4444" },
  ];
  const maxBar = Math.max(1, ...barItems.map((b) => b.value));

  const catList = data?.appsByCategory || [];
  const totalCat = catList.reduce((acc, c) => acc + c.cnt, 0);

  return (
    <div className="max-w-[1520px] mx-auto space-y-5">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0f172a]">Agent Dashboard</h1>
          <p className="text-xs text-[#64748b] mt-1">
            Overview of your active clients, policies sold, and commission earnings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            className="pk-input bg-white text-xs"
            value={range}
            onChange={(e) => setRange(e.target.value)}
          >
            <option value="all">Date Range: All Time</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
          </select>
          <Link href="/agent/customers" className="pk-btn pk-btn-outline-primary px-3.5 py-2 text-xs">
            + Add Customer
          </Link>
          <Link href="/agent/control-panel" className="pk-btn pk-btn-primary px-3.5 py-2 text-xs">
            New Policy Link
          </Link>
        </div>
      </div>

      {/* 7 Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="pk-card pk-stat-card p-4">
          <div className="text-xs text-[#64748b]">Customers</div>
          <div className="text-2xl font-bold text-[#0f172a] mt-1">{loading ? "—" : s.customers}</div>
        </div>
        <div className="pk-card pk-stat-card p-4">
          <div className="text-xs text-[#64748b]">Pending Review</div>
          <div className="text-2xl font-bold text-[#991b1b] mt-1">{loading ? "—" : s.pendingReview}</div>
        </div>
        <div className="pk-card pk-stat-card p-4">
          <div className="text-xs text-[#64748b]">Approved Policies</div>
          <div className="text-2xl font-bold text-[#0f766e] mt-1">{loading ? "—" : s.approvedPolicies}</div>
        </div>
        <div className="pk-card pk-stat-card p-4">
          <div className="text-xs text-[#64748b]">Payments Received</div>
          <div className="text-2xl font-bold text-[#0f172a] mt-1">
            ₹{Number(s.paymentsReceived || 0).toLocaleString("en-IN")}
          </div>
        </div>
        <div className="pk-card pk-stat-card p-4">
          <div className="text-xs text-[#64748b]">Claims</div>
          <div className="text-2xl font-bold text-[#0f172a] mt-1">{loading ? "—" : s.claims}</div>
        </div>
        <div className="pk-card pk-stat-card p-4">
          <div className="text-xs text-[#64748b]">Links Sent</div>
          <div className="text-2xl font-bold text-[#0f172a] mt-1">{loading ? "—" : s.linksSent}</div>
        </div>
        <div className="pk-card pk-stat-card p-4">
          <div className="text-xs text-[#64748b]">Net Earnings</div>
          <div className="text-2xl font-bold text-[#0f766e] mt-1">
            ₹{Number(s.netEarnings || 0).toLocaleString("en-IN")}
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 pk-card p-5">
          <h2 className="text-sm font-bold text-[#0f172a] mb-4">Sales &amp; Net Earnings Overview</h2>
          <div className="h-52 flex items-end justify-around gap-4 border-b border-[#e2e8f0] pb-2 pt-4">
            {barItems.map((b) => (
              <div key={b.label} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                <span className="text-xs font-bold text-[#0f172a]">{b.value}</span>
                <div
                  className="w-full max-w-[90px] rounded-t-[8px] transition-all"
                  style={{
                    height: `${Math.max(8, (b.value / maxBar) * 100)}%`,
                    backgroundColor: b.color,
                  }}
                />
                <span className="text-[11px] text-[#64748b] text-center">{b.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 pk-card p-5 flex flex-col justify-between">
          <h2 className="text-sm font-bold text-[#0f172a] mb-4">Applications by Category</h2>
          {totalCat === 0 ? (
            <div className="flex-1 flex items-center justify-center text-xs text-[#64748b]">
              No applications yet.
            </div>
          ) : (
            <div className="space-y-3">
              {catList.map((c) => (
                <div key={c.category_name} className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#334155]">{c.category_name}</span>
                  <span className="font-bold text-[#0f766e]">
                    {c.cnt} ({Math.round((c.cnt / totalCat) * 100)}%)
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="pk-card p-5">
          <h2 className="text-sm font-bold text-[#0f172a] mb-3">
            Needs Action (Pending Applications &amp; Claims)
          </h2>
          {!data?.needsAction?.length ? (
            <p className="text-xs text-[#64748b]">No pending applications or claims.</p>
          ) : (
            <div className="divide-y divide-[#f1f5f9]">
              {data.needsAction.map((a) => (
                <div key={a.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-[#0f172a]">
                      APP-{a.id} — {a.customer_name}{" "}
                      <span className="pk-badge bg-[#fee2e2] text-[#991b1b] ml-1">Pending</span>
                    </div>
                    <div className="text-[11px] text-[#64748b]">
                      ₹{Number(a.premium_amount || 0).toLocaleString("en-IN")} • {a.category_name}
                    </div>
                  </div>
                  <Link href="/agent/applications" className="pk-btn pk-btn-sm pk-btn-primary">
                    Review
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="pk-card p-5">
          <h2 className="text-sm font-bold text-[#0f172a] mb-3">Links Not Opened Yet (Follow Up)</h2>
          {!data?.unopenedLinks?.length ? (
            <p className="text-xs text-[#64748b]">All active links have been opened by customers!</p>
          ) : (
            <div className="divide-y divide-[#f1f5f9]">
              {data.unopenedLinks.map((l) => (
                <div key={l.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-semibold text-[#0f172a]">{l.customer_name}</div>
                    <div className="text-[11px] text-[#64748b] font-mono">{l.token}</div>
                  </div>
                  <span className="pk-badge bg-[#ede9fe] text-[#5b21b6]">Sent</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
