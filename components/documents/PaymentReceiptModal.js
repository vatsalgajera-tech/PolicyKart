"use client";

import PrintFrame from "@/components/documents/PrintFrame";

function formatDateTime(val) {
  if (!val) return "—";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function PaymentReceiptModal({ receipt, payerName, advisorName, onClose }) {
  if (!receipt) return null;

  const receiptNo = receipt.receipt_no || receipt.gateway_order_id || `RCP-${receipt.id}`;
  const txnId = receipt.txn_id || receipt.gateway_txn_id || "—";
  const payer = payerName || receipt.payer_name || "Policyholder";
  const advisor = advisorName || receipt.agent_name || "Platform";
  const paymentType =
    receipt.payment_type === "registration_fee" ? "Agent Registration Fee" : "Policy Premium Payment";
  const description =
    receipt.policy_name ||
    (receipt.payment_type === "registration_fee"
      ? "One-Time IRDAI Advisor Onboarding Fee"
      : "Insurance Policy Premium");
  const amount = Number(receipt.amount || 0);

  return (
    <PrintFrame
      open={Boolean(receipt)}
      onClose={onClose}
      title={`Payment Receipt — ${receiptNo}`}
      subtitle="Official transaction confirmation & PDF receipt"
      maxWidth="max-w-2xl"
    >
      <div className="h-2 bg-gradient-to-r from-[#0f172a] via-[#0f766e] to-[#0d9488]" />

      <div className="p-6 sm:p-8 space-y-6 text-xs text-[#0f172a]">
        {/* Letterhead */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-[#e2e8f0] pb-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-[10px] bg-gradient-to-br from-[#0f766e] to-[#0d9488] flex items-center justify-center text-white shrink-0">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
              </svg>
            </div>
            <div>
              <div className="text-lg font-extrabold tracking-tight text-[#0f172a]">PolicyKart</div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#0f766e]">
                Official Payment Receipt
              </div>
              <div className="text-[11px] text-[#64748b] mt-0.5">
                IRDAI-Aligned Digital Insurance Distribution Platform
              </div>
            </div>
          </div>

          <div className="sm:text-right space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#d1fae5] text-[#065f46] border border-[#a7f3d0] text-[11px] font-bold uppercase tracking-wide">
              ✓ Payment Confirmed
            </span>
            <div className="font-mono font-bold text-sm text-[#0f172a]">{receiptNo}</div>
            <div className="text-[11px] text-[#64748b]">{formatDateTime(receipt.created_at)}</div>
          </div>
        </div>

        {/* Metadata Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-[10px] border border-[#e2e8f0] bg-[#f8fafc] p-4 space-y-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748b]">
              Paid By
            </div>
            <div className="text-sm font-bold text-[#0f172a]">{payer}</div>
            {receipt.payer_mobile && (
              <div className="text-[11px] text-[#475569]">Mobile: {receipt.payer_mobile}</div>
            )}
            <div className="text-[11px] text-[#475569]">Advisor: {advisor}</div>
          </div>

          <div className="rounded-[10px] border border-[#e2e8f0] bg-[#f8fafc] p-4 space-y-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#64748b]">
              Transaction Reference
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#64748b]">Type</span>
              <span className="font-semibold text-[#0f172a]">{paymentType}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-[#64748b]">Gateway Txn ID</span>
              <span className="font-mono font-semibold text-[#0f172a]">{txnId}</span>
            </div>
            {(receipt.application_id || receipt.policy_number) && (
              <div className="flex justify-between gap-2">
                <span className="text-[#64748b]">Reference</span>
                <span className="font-mono font-semibold text-[#0f766e]">
                  {receipt.policy_number || `APP-${receipt.application_id}`}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Line Item Table */}
        <div className="rounded-[10px] border border-[#e2e8f0] overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#f8fafc] border-b border-[#e2e8f0] text-[11px] uppercase tracking-wider text-[#475569]">
                <th className="px-4 py-2.5 font-semibold">Particulars</th>
                <th className="px-4 py-2.5 font-semibold">Receipt / Order ID</th>
                <th className="px-4 py-2.5 font-semibold text-right">Amount (INR)</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-[#f1f5f9]">
                <td className="px-4 py-3.5">
                  <div className="font-semibold text-[#0f172a]">{description}</div>
                  <div className="text-[11px] text-[#64748b] mt-0.5">{paymentType}</div>
                </td>
                <td className="px-4 py-3.5 font-mono text-[#334155]">{receiptNo}</td>
                <td className="px-4 py-3.5 text-right font-semibold text-[#0f172a]">
                  ₹{amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
              </tr>
              <tr className="bg-[#f0fdfa]">
                <td colSpan={2} className="px-4 py-3 font-bold text-sm text-[#0f172a]">
                  Total Amount Paid
                </td>
                <td className="px-4 py-3 text-right font-extrabold text-base text-[#0f766e]">
                  ₹{amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Footer Verification */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-dashed border-[#cbd5e1] pt-4 text-[11px] text-[#64748b]">
          <div>
            This is a system-generated official payment receipt issued by PolicyKart and is valid without a physical signature.
          </div>
          <div className="sm:text-right shrink-0">
            <div className="font-bold text-[#0f172a]">PolicyKart Billing Desk</div>
            <div>Verified Digital Record</div>
          </div>
        </div>
      </div>
    </PrintFrame>
  );
}
