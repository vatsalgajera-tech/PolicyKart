"use client";

import { useEffect, useMemo, useState } from "react";

function formatDateTime(val) {
  if (!val) return "—";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toISOString().slice(0, 16).replace("T", " ");
}

export default function AgentPaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [agentName, setAgentName] = useState("");
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [receiptModal, setReceiptModal] = useState(null);

  useEffect(() => {
    let active = true;
    fetch("/api/v1/agent/payments")
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        if (Array.isArray(d.payments)) setPayments(d.payments);
        if (d.agentName) setAgentName(d.agentName);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const total = payments.length;
    const successVol = payments
      .filter((p) => p.status === "success")
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const failedCount = payments.filter((p) => p.status === "failed").length;
    const pendingPayout = payments.filter((p) => p.status === "initiated").length;
    return { total, successVol, failedCount, pendingPayout };
  }, [payments]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (typeFilter !== "all" && p.payment_type !== typeFilter) return false;
      if (!q) return true;
      return (
        p.gateway_order_id?.toLowerCase().includes(q) ||
        p.gateway_txn_id?.toLowerCase().includes(q) ||
        p.payer_name?.toLowerCase().includes(q) ||
        p.policy_name?.toLowerCase().includes(q) ||
        p.policy_number?.toLowerCase().includes(q)
      );
    });
  }, [payments, statusFilter, typeFilter, search]);

  return (
    <div className="max-w-[1520px] mx-auto space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0f172a]">Payment History</h1>
          <p className="text-xs text-[#64748b] mt-1">
            Complete transaction details for customer policy premiums and your onboarding fee payments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            className="pk-input bg-white text-xs"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="all">All Types</option>
            <option value="policy_premium">Policy Premium</option>
            <option value="registration_fee">Registration Fee</option>
          </select>
          <select
            className="pk-input bg-white text-xs"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Statuses</option>
            <option value="success">Success</option>
            <option value="failed">Failed</option>
            <option value="initiated">Initiated</option>
          </select>
          <input
            className="pk-input bg-white text-xs w-56"
            placeholder="Search order ID, txn, payer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="pk-card p-4">
          <div className="text-xs text-[#64748b]">Total Transactions</div>
          <div className="text-2xl font-bold text-[#0f172a] mt-1">{stats.total}</div>
        </div>
        <div className="pk-card p-4">
          <div className="text-xs text-[#64748b]">Successful Volume</div>
          <div className="text-2xl font-bold text-[#0f766e] mt-1">
            ₹{stats.successVol.toLocaleString("en-IN")}
          </div>
        </div>
        <div className="pk-card p-4">
          <div className="text-xs text-[#64748b]">Failed Attempts</div>
          <div className="text-2xl font-bold text-[#dc2626] mt-1">{stats.failedCount}</div>
        </div>
        <div className="pk-card p-4">
          <div className="text-xs text-[#64748b]">Pending Payout</div>
          <div className="text-2xl font-bold text-[#d97706] mt-1">{stats.pendingPayout}</div>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="pk-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse pk-table">
            <thead>
              <tr>
                <th>Receipt / Order ID</th>
                <th>Transaction ID</th>
                <th>Type</th>
                <th>Payer / Customer</th>
                <th>Policy / App</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Date</th>
                <th className="text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="text-xs">
              {loading ? (
                <tr>
                  <td colSpan={9} className="text-center py-8 text-[#64748b]">
                    Loading payment transactions...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-8 text-[#64748b]">
                    No payment transactions found.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => {
                  const stCls =
                    p.status === "success"
                      ? "bg-[#d1fae5] text-[#065f46] border border-[#a7f3d0]"
                      : p.status === "failed"
                        ? "bg-[#fee2e2] text-[#991b1b] border border-[#fecaca]"
                        : "bg-[#fef3c7] text-[#92400e] border border-[#fde68a]";
                  return (
                    <tr key={p.id}>
                      <td className="font-mono font-bold text-[#db2777]">{p.gateway_order_id}</td>
                      <td className="font-mono text-[#334155]">{p.gateway_txn_id || "—"}</td>
                      <td className="capitalize text-[#334155]">
                        {String(p.payment_type || "").replace("_", " ")}
                      </td>
                      <td>
                        <div className="font-semibold text-[#0f172a]">{p.payer_name}</div>
                        <div className="text-[11px] text-[#64748b]">{p.payer_mobile}</div>
                      </td>
                      <td>
                        {p.application_id ? (
                          <div>
                            <div className="font-medium text-[#0f172a]">{p.policy_name}</div>
                            <div className="text-[11px] text-[#64748b] font-mono">
                              APP-{p.application_id}
                              {p.policy_number ? ` • ${p.policy_number}` : ""}
                            </div>
                          </div>
                        ) : (
                          <span className="text-[#64748b]">Agent Onboarding</span>
                        )}
                      </td>
                      <td className="font-bold text-[#0f172a]">
                        ₹{Number(p.amount || 0).toLocaleString("en-IN")}
                      </td>
                      <td>
                        <span className={`pk-badge capitalize ${stCls}`}>{p.status}</span>
                      </td>
                      <td className="text-[#64748b]">{formatDateTime(p.created_at)}</td>
                      <td className="text-right">
                        {p.status === "success" ? (
                          <button
                            type="button"
                            onClick={() => setReceiptModal(p)}
                            className="pk-btn pk-btn-sm border border-[#99f6e4] bg-white hover:bg-[#f0fdfa] text-[#0f766e] cursor-pointer"
                          >
                            🖨 Receipt
                          </button>
                        ) : (
                          <span className="text-[#94a3b8]">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* PRINTABLE RECEIPT MODAL */}
      {receiptModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pk-modal-backdrop">
          <div className="bg-white w-full max-w-lg pk-modal overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e2e8f0] pk-no-print">
              <h3 className="text-base font-bold text-[#0f172a]">Payment Receipt</h3>
              <button
                type="button"
                onClick={() => setReceiptModal(null)}
                className="text-[#64748b] hover:text-[#0f172a] text-xl leading-none cursor-pointer"
              >
                ×
              </button>
            </div>
            <div className="p-6 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-[#e2e8f0] pb-3">
                <div>
                  <div className="text-base font-extrabold text-[#0f766e]">PolicyKart</div>
                  <div className="text-[#64748b]">Official Transaction Receipt</div>
                </div>
                <div className="text-right font-mono">
                  <div className="font-bold text-[#0f172a]">{receiptModal.gateway_order_id}</div>
                  <div className="text-[#64748b]">{formatDateTime(receiptModal.created_at)}</div>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between"><span className="text-[#64748b]">Payer</span><strong>{receiptModal.payer_name}</strong></div>
                <div className="flex justify-between"><span className="text-[#64748b]">Advisor</span><strong>{agentName}</strong></div>
                <div className="flex justify-between"><span className="text-[#64748b]">Transaction ID</span><strong className="font-mono">{receiptModal.gateway_txn_id || "—"}</strong></div>
                <div className="flex justify-between"><span className="text-[#64748b]">Policy</span><strong>{receiptModal.policy_name || "Registration Fee"}</strong></div>
                <div className="flex justify-between border-t border-[#e2e8f0] pt-2 text-sm">
                  <span className="font-bold">Amount Paid</span>
                  <strong className="text-[#0f766e]">₹{Number(receiptModal.amount || 0).toLocaleString("en-IN")}</strong>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 px-6 py-3.5 border-t border-[#e2e8f0] bg-[#f8fafc] pk-no-print">
              <button type="button" onClick={() => setReceiptModal(null)} className="pk-btn border border-[#cbd5e1] bg-white text-[#334155] px-4 py-2 text-xs cursor-pointer">Close</button>
              <button type="button" onClick={() => window.print()} className="pk-btn pk-btn-primary px-4 py-2 text-xs cursor-pointer">🖨 Print / Save PDF</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
