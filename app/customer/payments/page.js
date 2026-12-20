"use client";

import { useEffect, useState } from "react";

function formatDateTime(val) {
  if (!val) return "—";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toISOString().slice(0, 16).replace("T", " ");
}

export default function CustomerPaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [customerName, setCustomerName] = useState("");
  const [loading, setLoading] = useState(true);
  const [receiptModal, setReceiptModal] = useState(null);

  useEffect(() => {
    let active = true;
    fetch("/api/v1/customer/payments")
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        if (Array.isArray(d.payments)) setPayments(d.payments);
        if (d.customerName) setCustomerName(d.customerName);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="max-w-[1520px] mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#0f172a]">Payment History</h1>
        <p className="text-xs text-[#64748b] mt-1">
          View your policy premium payments and download printable payment receipts.
        </p>
      </div>

      <div className="pk-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse pk-table">
            <thead>
              <tr>
                <th>Receipt No</th>
                <th>Transaction ID</th>
                <th>Policy / App</th>
                <th>Advisor</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Date</th>
                <th className="text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="text-xs">
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-[#64748b]">
                    Loading payments...
                  </td>
                </tr>
              ) : payments.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-[#64748b]">
                    No payment records found.
                  </td>
                </tr>
              ) : (
                payments.map((p) => {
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
                      <td>
                        <div className="font-semibold text-[#0f172a]">{p.policy_name || "Policy Premium"}</div>
                        {p.application_id && (
                          <div className="text-[11px] text-[#64748b] font-mono">
                            APP-{p.application_id}
                            {p.policy_number ? ` • ${p.policy_number}` : ""}
                          </div>
                        )}
                      </td>
                      <td className="text-[#334155]">{p.agent_name || "—"}</td>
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
                            🖨 Receipt / PDF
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
                  <div className="text-[#64748b]">Official Payment Receipt</div>
                </div>
                <div className="text-right font-mono">
                  <div className="font-bold text-[#0f172a]">{receiptModal.gateway_order_id}</div>
                  <div className="text-[#64748b]">{formatDateTime(receiptModal.created_at)}</div>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between"><span className="text-[#64748b]">Payer</span><strong>{customerName}</strong></div>
                <div className="flex justify-between"><span className="text-[#64748b]">Advisor</span><strong>{receiptModal.agent_name || "—"}</strong></div>
                <div className="flex justify-between"><span className="text-[#64748b]">Transaction ID</span><strong className="font-mono">{receiptModal.gateway_txn_id || "—"}</strong></div>
                <div className="flex justify-between"><span className="text-[#64748b]">Policy</span><strong>{receiptModal.policy_name || "Policy Premium"}</strong></div>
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
