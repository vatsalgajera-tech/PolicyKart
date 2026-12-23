"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import StatusPieChart from "@/components/charts/StatusPieChart";
import MetricBarChart from "@/components/charts/MetricBarChart";

export default function AgentDashboardPage() {
  const [range, setRange] = useState("all");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch(`/api/v1/agent/dashboard?range=${range}`)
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
  const barItems = [
    {
      label: "Links Sent",
      value: s.linksSent || 0,
      color: "#0369a1",
      gradient: "linear-gradient(180deg, #0284c7 0%, #0369a1 100%)",
    },
    {
      label: "Apps Submitted",
      value: s.totalApplications || 0,
      color: "#334155",
      gradient: "linear-gradient(180deg, #475569 0%, #1e293b 100%)",
    },
    {
      label: "Approved Policies",
      value: s.approvedPolicies || 0,
      color: "#0f766e",
      gradient: "linear-gradient(180deg, #0d9488 0%, #0f766e 100%)",
    },
    {
      label: "Claims",
      value: s.claims || 0,
      color: "#d97706",
      gradient: "linear-gradient(180deg, #f59e0b 0%, #b45309 100%)",
    },
  ];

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
            onChange={(e) => {
              setLoading(true);
              setRange(e.target.value);
            }}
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
        <Link href="/agent/customers" className="pk-card pk-stat-card p-4 block">
          <div className="text-xs text-[#64748b]">Customers</div>
          <div className="text-2xl font-bold text-[#0f172a] mt-1">{loading ? "—" : s.customers}</div>
        </Link>
        <Link href="/agent/applications" className="pk-card pk-stat-card p-4 block">
          <div className="text-xs text-[#64748b]">Pending Review</div>
          <div className="text-2xl font-bold text-[#991b1b] mt-1">{loading ? "—" : s.pendingReview}</div>
        </Link>
        <Link href="/agent/applications" className="pk-card pk-stat-card p-4 block">
          <div className="text-xs text-[#64748b]">Approved Policies</div>
          <div className="text-2xl font-bold text-[#0f766e] mt-1">{loading ? "—" : s.approvedPolicies}</div>
        </Link>
        <Link href="/agent/payments" className="pk-card pk-stat-card p-4 block">
          <div className="text-xs text-[#64748b]">Payments Received</div>
          <div className="text-2xl font-bold text-[#0f172a] mt-1">
            ₹{Number(s.paymentsReceived || 0).toLocaleString("en-IN")}
          </div>
        </Link>
        <Link href="/agent/claims" className="pk-card pk-stat-card p-4 block">
          <div className="text-xs text-[#64748b]">Claims</div>
          <div className="text-2xl font-bold text-[#0f172a] mt-1">{loading ? "—" : s.claims}</div>
        </Link>
        <Link href="/agent/link-history" className="pk-card pk-stat-card p-4 block">
          <div className="text-xs text-[#64748b]">Links Sent</div>
          <div className="text-2xl font-bold text-[#0f172a] mt-1">{loading ? "—" : s.linksSent}</div>
        </Link>
        <Link href="/agent/earnings" className="pk-card pk-stat-card p-4 block">
          <div className="text-xs text-[#64748b]">Net Earnings</div>
          <div className="text-2xl font-bold text-[#0f766e] mt-1">
            ₹{Number(s.netEarnings || 0).toLocaleString("en-IN")}
          </div>
        </Link>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8">
          <MetricBarChart
            title="Sales & Net Earnings Overview"
            items={barItems}
            loading={loading}
          />
        </div>

        <div className="lg:col-span-4">
          <StatusPieChart items={data?.appsByStatus || []} title="Applications by Status" />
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
