"use client";

import { useEffect, useState } from "react";

function toCsv(rows) {
  if (!Array.isArray(rows) || rows.length === 0) return "";
  const headers = Object.keys(rows[0]);
  const esc = (v) => {
    const s = v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
    return `"${s.replace(/"/g, '""')}"`;
  };
  return [headers.join(","), ...rows.map((r) => headers.map((h) => esc(r[h])).join(","))].join("\n");
}

function downloadCsv(filename, rows) {
  const csv = toCsv(rows);
  if (!csv) return;
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function formatDateOnly(val) {
  if (!val) return "—";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toISOString().slice(0, 10);
}

function getValidityEnd(validFrom, termMonths) {
  if (!validFrom) return "—";
  const d = new Date(validFrom);
  if (Number.isNaN(d.getTime())) return "—";
  d.setMonth(d.getMonth() + Number(termMonths || 12));
  return d.toISOString().slice(0, 10);
}

export default function ReportsCenter({ title, subtitle }) {
  const [data, setData] = useState({ reports: [], receipts: [], documents: [], certificates: [] });
  const [loading, setLoading] = useState(true);
  const [receiptModal, setReceiptModal] = useState(null);
  const [certModal, setCertModal] = useState(null);
  const [appPdfModal, setAppPdfModal] = useState(null);
  const [previewDoc, setPreviewDoc] = useState(null);

  useEffect(() => {
    let active = true;
    fetch("/api/v1/reports")
      .then((r) => r.json())
      .then((d) => {
        if (active && Array.isArray(d.reports)) {
          setData({
            reports: d.reports,
            receipts: Array.isArray(d.receipts) ? d.receipts : [],
            documents: Array.isArray(d.documents) ? d.documents : [],
            certificates: Array.isArray(d.certificates) ? d.certificates : [],
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function handleDownloadAll() {
    for (const r of data.reports) {
      if (r.rows?.length > 0) {
        downloadCsv(`policykart_${r.key}.csv`, r.rows);
      }
    }
  }

  return (
    <div className="max-w-[1560px] mx-auto space-y-6">
      {/* Top Banner */}
      <div className="pk-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#0f172a]">{title}</h1>
          <p className="text-xs text-[#64748b] mt-1">{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={handleDownloadAll}
          disabled={loading || data.reports.every((r) => !r.rows?.length)}
          className="pk-btn pk-btn-primary px-4 py-2 text-xs w-fit cursor-pointer disabled:opacity-50"
        >
          ☁ Download All CSVs
        </button>
      </div>

      {/* Eligible CSV Reports Grid */}
      {loading ? (
        <div className="pk-card p-8 text-center text-xs text-[#64748b]">Loading reports...</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {data.reports.map((r) => (
            <div key={r.key} className="pk-card p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="w-10 h-10 rounded-[10px] bg-[#d1fae5]/70 text-[#0f766e] flex items-center justify-center shrink-0">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                    </svg>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#f8fafc] border border-[#e2e8f0] text-[11px] font-bold text-[#334155]">
                    {r.rows?.length || 0} records
                  </span>
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#0f172a]">{r.title}</h2>
                  <p className="text-xs text-[#64748b] mt-1 leading-relaxed">{r.description}</p>
                </div>
              </div>

              <button
                type="button"
                disabled={!r.rows?.length}
                onClick={() => downloadCsv(`policykart_${r.key}.csv`, r.rows)}
                className="w-full pk-btn border border-[#0f766e] bg-white hover:bg-[#f0fdfa] text-[#0f766e] py-2 text-xs font-bold cursor-pointer disabled:opacity-45"
              >
                ↓ Download CSV
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Policy Certificates & Application PDFs (when available) */}
      {data.certificates.length > 0 && (
        <div className="pk-card overflow-hidden">
          <div className="px-5 py-4 border-b border-[#e2e8f0]">
            <h2 className="text-sm font-bold text-[#0f172a]">
              Policy Certificates &amp; Application PDFs
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse pk-table">
              <thead>
                <tr>
                  <th>App / Policy</th>
                  <th>Category</th>
                  <th>Agent</th>
                  <th>Status</th>
                  <th>Validity</th>
                  <th className="text-right">Downloads</th>
                </tr>
              </thead>
              <tbody className="text-xs">
                {data.certificates.map((c) => (
                  <tr key={c.application_id}>
                    <td>
                      <div className="font-bold text-[#0f172a] font-mono">APP-{c.application_id}</div>
                      {c.policy_number && (
                        <div className="font-mono text-[11px] text-[#db2777]">{c.policy_number}</div>
                      )}
                    </td>
                    <td className="text-[#334155]">{c.category_name}</td>
                    <td className="text-[#334155]">{c.agent_name}</td>
                    <td>
                      <span
                        className={`pk-badge capitalize ${
                          c.status === "approved"
                            ? "bg-[#d1fae5] text-[#065f46] border border-[#a7f3d0]"
                            : c.status === "rejected"
                              ? "bg-[#fee2e2] text-[#991b1b] border border-[#fecaca]"
                              : "bg-[#f1f5f9] text-[#334155] border border-[#cbd5e1]"
                        }`}
                      >
                        {c.status}
                      </span>
                    </td>
                    <td className="text-[#334155]">
                      {c.status === "approved"
                        ? `${formatDateOnly(c.valid_from || c.approved_at)} to ${getValidityEnd(
                            c.valid_from || c.approved_at,
                            c.term_months
                          )}`
                        : "—"}
                    </td>
                    <td className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {c.status === "approved" && (
                          <button
                            type="button"
                            onClick={() => setCertModal(c)}
                            className="pk-btn pk-btn-sm pk-btn-primary cursor-pointer"
                          >
                            Policy PDF
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setAppPdfModal(c)}
                          className="pk-btn pk-btn-sm border border-[#cbd5e1] bg-white hover:bg-[#f8fafc] text-[#334155] cursor-pointer"
                        >
                          📄 Application PDF
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Role-Eligible Uploaded Documents (Stored in DB) */}
      <div className="pk-card overflow-hidden">
        <div className="px-5 py-4 border-b border-[#e2e8f0] flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#0f172a]">
              Uploaded KYC &amp; Proposal Documents ({data.documents.length})
            </h2>
            <p className="text-xs text-[#64748b] mt-0.5">
              Documents stored securely in the database for your authorized records.
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse pk-table">
            <thead>
              <tr>
                <th>Document Type</th>
                <th>File Name</th>
                <th>Owner</th>
                <th>Application</th>
                <th>Status</th>
                <th>Uploaded</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="text-xs">
              {data.documents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-6 text-[#64748b]">
                    No uploaded documents available.
                  </td>
                </tr>
              ) : (
                data.documents.map((d) => {
                  const docUrl = d.file_path?.startsWith("/api/v1/documents/")
                    ? d.file_path
                    : `/api/v1/documents/${d.id}`;
                  const stCls =
                    d.status === "approved"
                      ? "bg-[#d1fae5] text-[#065f46] border border-[#a7f3d0]"
                      : d.status === "rejected"
                        ? "bg-[#fee2e2] text-[#991b1b] border border-[#fecaca]"
                        : "bg-[#fef3c7] text-[#92400e] border border-[#fde68a]";
                  return (
                    <tr key={d.id}>
                      <td className="font-bold text-[#0f172a]">{d.document_type}</td>
                      <td className="text-[#334155]">{d.file_name || "Document"}</td>
                      <td className="text-[#334155]">{d.owner_name}</td>
                      <td className="font-mono text-[#64748b]">
                        {d.application_id ? `APP-${d.application_id}` : "—"}
                      </td>
                      <td>
                        <span className={`pk-badge capitalize ${stCls}`}>
                          {d.status === "approved" ? "Verified" : d.status}
                        </span>
                      </td>
                      <td className="text-[#64748b]">{formatDateOnly(d.created_at)}</td>
                      <td className="text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={!d.has_binary}
                            onClick={() => setPreviewDoc({ ...d, url: docUrl })}
                            className="pk-btn pk-btn-sm border border-[#cbd5e1] bg-white hover:bg-[#f8fafc] text-[#0f172a] cursor-pointer disabled:opacity-40"
                          >
                            View
                          </button>
                          <a
                            href={d.has_binary ? `${docUrl}?download=1` : d.file_path}
                            className="pk-btn pk-btn-sm pk-btn-outline-primary"
                          >
                            ↓ Download
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payment Receipts (Printable PDF) */}
      <div className="pk-card overflow-hidden">
        <div className="px-5 py-4 border-b border-[#e2e8f0] flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[#0f172a]">
            Payment Receipts (Printable PDF)
          </h2>
          <button
            type="button"
            disabled={data.receipts.length === 0}
            onClick={() => downloadCsv("policykart_payment_receipts.csv", data.receipts)}
            className="pk-btn pk-btn-sm border border-[#cbd5e1] bg-white hover:bg-[#f8fafc] text-[#334155] cursor-pointer disabled:opacity-45"
          >
            ↓ Export Payments CSV
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse pk-table">
            <thead>
              <tr>
                <th>Receipt No</th>
                <th>Type</th>
                <th>Payer</th>
                <th>Agent</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Date</th>
                <th className="text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="text-xs">
              {data.receipts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-6 text-[#64748b]">
                    No payment receipts found.
                  </td>
                </tr>
              ) : (
                data.receipts.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <div className="font-mono font-bold text-[#db2777]">{r.receipt_no}</div>
                      {r.txn_id && <div className="text-[11px] text-[#64748b] font-mono">{r.txn_id}</div>}
                    </td>
                    <td className="capitalize text-[#334155]">
                      {String(r.payment_type || "policy_premium").replace("_", " ")}
                    </td>
                    <td className="font-semibold text-[#0f172a]">{r.payer_name}</td>
                    <td className="text-[#334155]">{r.agent_name}</td>
                    <td className="font-bold text-[#0f172a]">
                      ₹{Number(r.amount || 0).toLocaleString("en-IN")}
                    </td>
                    <td>
                      <span className="pk-badge bg-[#d1fae5] text-[#065f46] border border-[#a7f3d0]">
                        Payment Success
                      </span>
                    </td>
                    <td className="text-[#64748b]">{formatDateOnly(r.created_at)}</td>
                    <td className="text-right">
                      <button
                        type="button"
                        onClick={() => setReceiptModal(r)}
                        className="pk-btn pk-btn-sm border border-[#99f6e4] bg-white hover:bg-[#f0fdfa] text-[#0f766e] cursor-pointer"
                      >
                        🖨 Receipt / PDF
                      </button>
                    </td>
                  </tr>
                ))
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
            <div className="p-6 space-y-4 text-xs">
              <div className="flex items-center justify-between border-b border-[#e2e8f0] pb-3">
                <div>
                  <div className="text-base font-extrabold text-[#0f766e]">PolicyKart</div>
                  <div className="text-[#64748b]">Official Payment Receipt</div>
                </div>
                <div className="text-right font-mono">
                  <div className="font-bold text-[#0f172a]">{receiptModal.receipt_no}</div>
                  <div className="text-[#64748b]">{formatDateOnly(receiptModal.created_at)}</div>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between"><span className="text-[#64748b]">Payer</span><strong>{receiptModal.payer_name}</strong></div>
                <div className="flex justify-between"><span className="text-[#64748b]">Advisor</span><strong>{receiptModal.agent_name}</strong></div>
                <div className="flex justify-between"><span className="text-[#64748b]">Payment Type</span><strong className="capitalize">{String(receiptModal.payment_type || "").replace("_", " ")}</strong></div>
                <div className="flex justify-between"><span className="text-[#64748b]">Transaction ID</span><strong className="font-mono">{receiptModal.txn_id || "—"}</strong></div>
                <div className="flex justify-between border-t border-[#e2e8f0] pt-2 text-sm">
                  <span className="font-bold">Amount Paid</span>
                  <strong className="text-[#0f766e]">₹{Number(receiptModal.amount || 0).toLocaleString("en-IN")}</strong>
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 px-6 py-3.5 border-t border-[#e2e8f0] bg-[#f8fafc] pk-no-print">
              <button
                type="button"
                onClick={() => setReceiptModal(null)}
                className="pk-btn border border-[#cbd5e1] bg-white text-[#334155] px-4 py-2 text-xs cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="pk-btn pk-btn-primary px-4 py-2 text-xs cursor-pointer"
              >
                🖨 Print / Save PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {/* POLICY CERTIFICATE MODAL */}
      {certModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pk-modal-backdrop">
          <div className="bg-white w-full max-w-2xl pk-modal overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e2e8f0] pk-no-print">
              <h3 className="text-base font-bold text-[#0f172a]">
                Policy Certificate — {certModal.policy_number}
              </h3>
              <button
                type="button"
                onClick={() => setCertModal(null)}
                className="text-[#64748b] hover:text-[#0f172a] text-xl leading-none cursor-pointer"
              >
                ×
              </button>
            </div>
            <div className="p-6">
              <div className="border border-[#e2e8f0] rounded-[12px] p-6 space-y-2.5 text-xs">
                <h4 className="text-lg font-extrabold text-[#15803d] border-b border-[#e2e8f0] pb-2">
                  PolicyKart Policy Certificate
                </h4>
                <div><strong>Policy Number:</strong> {certModal.policy_number}</div>
                <div><strong>Application ID:</strong> APP-{certModal.application_id}</div>
                <div><strong>Insured:</strong> {certModal.customer_name} ({certModal.customer_code})</div>
                <div><strong>Plan:</strong> {certModal.policy_name} (UIN: {certModal.policy_uin})</div>
                <div><strong>Sum Insured:</strong> ₹{Number(certModal.sum_insured || 0).toLocaleString("en-IN")}</div>
                <div>
                  <strong>Validity:</strong> {formatDateOnly(certModal.valid_from || certModal.approved_at)} to{" "}
                  {getValidityEnd(certModal.valid_from || certModal.approved_at, certModal.term_months)}
                </div>
                <div>
                  <strong>Application Total Paid:</strong> ₹
                  {(Number(certModal.premium_amount || 0) + Number(certModal.tax_fee_amount || 0)).toLocaleString("en-IN")}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 px-6 py-3.5 border-t border-[#e2e8f0] bg-[#f8fafc] pk-no-print">
              <button type="button" onClick={() => setCertModal(null)} className="pk-btn border border-[#cbd5e1] bg-white text-[#334155] px-4 py-2 text-xs cursor-pointer">Close</button>
              <button type="button" onClick={() => window.print()} className="pk-btn pk-btn-primary px-4 py-2 text-xs cursor-pointer">🖨 Print / Save PDF</button>
            </div>
          </div>
        </div>
      )}

      {/* APPLICATION PDF MODAL */}
      {appPdfModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pk-modal-backdrop">
          <div className="bg-white w-full max-w-2xl pk-modal overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e2e8f0] pk-no-print">
              <h3 className="text-base font-bold text-[#0f172a]">
                Submitted Application PDF — APP-{appPdfModal.application_id}
              </h3>
              <button
                type="button"
                onClick={() => setAppPdfModal(null)}
                className="text-[#64748b] hover:text-[#0f172a] text-xl leading-none cursor-pointer"
              >
                ×
              </button>
            </div>
            <div className="p-6 space-y-3 text-xs max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-3 border border-[#e2e8f0] rounded-[10px] p-4">
                <div><span className="text-[#64748b]">Applicant:</span> <strong>{appPdfModal.form_data?.firstName} {appPdfModal.form_data?.lastName || appPdfModal.customer_name}</strong></div>
                <div><span className="text-[#64748b]">Policy:</span> <strong>{appPdfModal.policy_name}</strong></div>
                <div><span className="text-[#64748b]">PAN:</span> <strong>{appPdfModal.form_data?.pan || "—"}</strong></div>
                <div><span className="text-[#64748b]">Aadhaar:</span> <strong>{appPdfModal.form_data?.aadhaar || "—"}</strong></div>
                <div><span className="text-[#64748b]">Nominee:</span> <strong>{appPdfModal.form_data?.nomineeName || "—"}</strong></div>
                <div><span className="text-[#64748b]">Status:</span> <strong className="capitalize">{appPdfModal.status}</strong></div>
              </div>
            </div>
            <div className="flex justify-end gap-2 px-6 py-3.5 border-t border-[#e2e8f0] bg-[#f8fafc] pk-no-print">
              <button type="button" onClick={() => setAppPdfModal(null)} className="pk-btn border border-[#cbd5e1] bg-white text-[#334155] px-4 py-2 text-xs cursor-pointer">Close</button>
              <button type="button" onClick={() => window.print()} className="pk-btn pk-btn-primary px-4 py-2 text-xs cursor-pointer">🖨 Print / Save PDF</button>
            </div>
          </div>
        </div>
      )}

      {/* DOCUMENT PREVIEW MODAL */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pk-modal-backdrop">
          <div className="bg-white w-full max-w-4xl pk-modal flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#e2e8f0] bg-[#f8fafc]">
              <h3 className="text-sm font-bold text-[#0f172a]">
                {previewDoc.document_type} — {previewDoc.file_name || "Document"}
              </h3>
              <div className="flex items-center gap-2">
                <a href={`${previewDoc.url}?download=1`} className="pk-btn pk-btn-sm border border-[#cbd5e1] bg-white text-[#0f172a]">
                  Download
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  className="text-[#64748b] hover:text-[#0f172a] text-xl leading-none cursor-pointer px-1"
                >
                  ×
                </button>
              </div>
            </div>
            <div className="p-4 bg-[#f1f5f9] flex-1 min-h-[460px] flex items-center justify-center overflow-auto">
              {String(previewDoc.mime_type || "").startsWith("image/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={previewDoc.url} alt={previewDoc.document_type} className="max-h-[70vh] max-w-full rounded-lg shadow-sm" />
              ) : (
                <iframe src={previewDoc.url} title={previewDoc.document_type} className="w-full h-[70vh] rounded-lg border border-[#cbd5e1] bg-white" />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
