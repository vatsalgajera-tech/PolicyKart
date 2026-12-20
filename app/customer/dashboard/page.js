"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { getApplicationStatusMeta } from "@/lib/statuses";
import StatusPieChart from "@/components/charts/StatusPieChart";

export default function CustomerDashboardPage() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/v1/customer/applications")
      .then((r) => r.json())
      .then((d) => {
        if (active && Array.isArray(d.applications)) {
          setApplications(d.applications);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const queryApps = useMemo(
    () => applications.filter((a) => a.status === "query"),
    [applications]
  );
  const activePolicies = useMemo(
    () => applications.filter((a) => a.status === "approved"),
    [applications]
  );
  const pendingOrQueryCount = useMemo(
    () => applications.filter((a) => a.status === "pending" || a.status === "query").length,
    [applications]
  );
  const totalPaid = useMemo(
    () =>
      applications
        .filter((a) => a.payment_status === "success")
        .reduce((sum, a) => sum + Number(a.payable_amount || 0), 0),
    [applications]
  );

  const appsByStatus = useMemo(() => {
    const counts = new Map();
    for (const a of applications) {
      const k = String(a.status || "draft").toLowerCase();
      counts.set(k, (counts.get(k) || 0) + 1);
    }
    return Array.from(counts.entries()).map(([status, cnt]) => ({ status, cnt }));
  }, [applications]);

  return (
    <div className="max-w-[1520px] mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#0f172a]">Customer Overview</h1>
        <p className="text-xs text-[#64748b] mt-1">
          Overview of your active policies, application status, and payments.
        </p>
      </div>

      {/* Agent Query Alert Banner */}
      {queryApps.map((qa) => {
        const latestQuery = qa.queries?.[qa.queries.length - 1]?.message || "Clarification requested by your advisor.";
        return (
          <div
            key={qa.id}
            className="rounded-[12px] border border-[#fecaca] bg-[#fef2f2] px-4 py-3 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="text-xs font-semibold text-[#b91c1c]">
              ⚠ Agent Query on <span className="font-mono">APP-{qa.id}</span>:{" "}
              <span className="font-normal text-[#7f1d1d]">{latestQuery}</span>
            </div>
            <Link
              href="/customer/applications"
              className="pk-btn pk-btn-sm bg-[#dc2626] hover:bg-[#b91c1c] text-white px-3.5 py-1.5 text-xs"
            >
              Respond to Query
            </Link>
          </div>
        );
      })}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link href="/customer/policies" className="pk-card pk-stat-card p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-[10px] bg-[#d1fae5] text-[#059669] flex items-center justify-center font-bold">
            ✓
          </div>
          <div>
            <div className="text-xs text-[#64748b]">Active Policies (All Agents)</div>
            <div className="text-xl font-extrabold text-[#0f172a]">{activePolicies.length}</div>
          </div>
        </Link>

        <Link href="/customer/applications" className="pk-card pk-stat-card p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-[10px] bg-[#fee2e2] text-[#dc2626] flex items-center justify-center font-bold">
            📄
          </div>
          <div>
            <div className="text-xs text-[#64748b]">Pending / Query Apps</div>
            <div className="text-xl font-extrabold text-[#0f172a]">{pendingOrQueryCount}</div>
          </div>
        </Link>

        <Link href="/customer/applications" className="pk-card pk-stat-card p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-[10px] bg-[#fef3c7] text-[#d97706] flex items-center justify-center font-bold">
            🛡
          </div>
          <div>
            <div className="text-xs text-[#64748b]">Total Applications</div>
            <div className="text-xl font-extrabold text-[#0f172a]">{applications.length}</div>
          </div>
        </Link>

        <Link href="/customer/payments" className="pk-card pk-stat-card p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-[10px] bg-[#f0fdfa] text-[#0f766e] flex items-center justify-center font-bold">
            ₹
          </div>
          <div>
            <div className="text-xs text-[#64748b]">Total Payments</div>
            <div className="text-xl font-extrabold text-[#0f172a]">
              ₹{totalPaid.toLocaleString("en-IN")}
            </div>
          </div>
        </Link>
      </div>

      {/* 3-Column Summary with Applications by Status Pie Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <StatusPieChart items={appsByStatus} title="Applications by Status" />

        <div className="pk-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#0f172a]">Application Status Timeline</h2>
            <Link
              href="/customer/applications"
              className="pk-btn pk-btn-sm border border-[#99f6e4] text-[#0f766e] hover:bg-[#f0fdfa] text-xs"
            >
              All Applications
            </Link>
          </div>
          {loading ? (
            <div className="text-xs text-[#64748b] py-4">Loading...</div>
          ) : applications.length === 0 ? (
            <div className="text-xs text-[#64748b] py-4">No applications submitted yet.</div>
          ) : (
            <div className="space-y-2.5">
              {applications.slice(0, 5).map((a) => {
                const st = getApplicationStatusMeta(a.status);
                const latestEvent = a.timeline?.[a.timeline.length - 1]?.remarks || a.policy_name;
                return (
                  <div
                    key={a.id}
                    className="flex items-center justify-between gap-3 border-b last:border-b-0 border-[#f1f5f9] pb-2.5 last:pb-0 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#0f172a] font-mono">APP-{a.id}</span>
                        <span className="text-[#64748b]">({a.category_name})</span>
                        <span className={`pk-badge ${st.cls}`}>{st.label}</span>
                      </div>
                      <div className="text-[#64748b] truncate mt-0.5">{latestEvent}</div>
                    </div>
                    <Link
                      href="/customer/applications"
                      className="pk-btn pk-btn-sm border border-[#cbd5e1] text-[#334155] hover:bg-[#f8fafc] shrink-0"
                    >
                      Track
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="pk-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#0f172a]">Active Policies (From All Agents)</h2>
            <Link href="/customer/claims" className="pk-btn pk-btn-sm pk-btn-primary text-xs">
              Apply for Claim
            </Link>
          </div>
          {activePolicies.length === 0 ? (
            <div className="text-xs text-[#64748b] py-4">No active policies issued yet.</div>
          ) : (
            <div className="space-y-2.5">
              {activePolicies.map((p) => (
                <div
                  key={p.id}
                  className="rounded-[10px] border border-[#e2e8f0] bg-[#f8fafc] p-3 flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-bold text-[#0f172a]">{p.policy_name}</div>
                    <div className="text-[#64748b]">
                      Policy #{p.policy_number} • {p.company_name}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-[#0f766e]">
                      ₹{Number(p.sum_insured || 0).toLocaleString("en-IN")}
                    </div>
                    <div className="text-[#059669] font-semibold">Active</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
