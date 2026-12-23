"use client";

import { useEffect, useState } from "react";
import PaymentReceiptModal from "@/components/documents/PaymentReceiptModal";
import Pagination, { usePagination } from "@/components/ui/Pagination";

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

  const { pagedItems: pagedPayments, paginationProps } = usePagination(payments);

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
    <div className="max-w-[1520px] mx-auto space-y-5 flex-1 flex flex-col">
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
                pagedPayments.map((p) => {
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

      <Pagination {...paginationProps} />

      <PaymentReceiptModal
        receipt={receiptModal}
        payerName={customerName}
        onClose={() => setReceiptModal(null)}
      />
    </div>
  );
}
