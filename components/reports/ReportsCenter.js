"use client";

import { useEffect, useMemo, useState } from "react";
import PaymentReceiptModal from "@/components/documents/PaymentReceiptModal";
import PolicyCertificateModal from "@/components/documents/PolicyCertificateModal";
import ApplicationPdfModal from "@/components/documents/ApplicationPdfModal";
import Pagination, { usePagination } from "@/components/ui/Pagination";

function toCsv(rows) {
  if (!Array.isArray(rows) || rows.length === 0) return "";
  const headers = Object.keys(rows[0]);
  const esc = (v) => {
    const s =
      v == null
        ? ""
        : Array.isArray(v)
          ? v.map((item) => (typeof item === "object" ? JSON.stringify(item) : String(item))).join(", ")
          : typeof v === "object"
            ? JSON.stringify(v)
            : String(v);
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

function formatHeader(key) {
  return String(key || "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatCellValue(val) {
  if (val == null || val === "") return "—";
  if (typeof val === "boolean") return val ? "Yes" : "No";
  if (typeof val === "object") return JSON.stringify(val);
  const str = String(val);
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(str)) {
    return str.slice(0, 10);
  }
  return str;
}

export default function ReportsCenter({ title, subtitle }) {
  const [data, setData] = useState({ reports: [], receipts: [], documents: [], certificates: [] });
  const [loading, setLoading] = useState(true);
  const [activeKey, setActiveKey] = useState("");
  const [reportSearch, setReportSearch] = useState("");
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
          setActiveKey((prev) => prev || d.reports[0]?.key || "");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const activeReport = useMemo(
    () => data.reports.find((r) => r.key === activeKey) || data.reports[0] || null,
    [data.reports, activeKey]
  );

  const reportColumns = useMemo(() => {
    const rows = activeReport?.rows;
    if (!Array.isArray(rows) || rows.length === 0) return [];
    return Object.keys(rows[0]);
  }, [activeReport]);

  const filteredReportRows = useMemo(() => {
    const rows = activeReport?.rows || [];
    const q = reportSearch.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) =>
      Object.values(row).some((val) => {
        if (val == null) return false;
        const text = typeof val === "object" ? JSON.stringify(val) : String(val);
        return text.toLowerCase().includes(q);
      })
    );
  }, [activeReport, reportSearch]);

  const { pagedItems: pagedReportRows, paginationProps: reportPagination } = usePagination(
    filteredReportRows,
    10
  );
  const { pagedItems: pagedCertificates, paginationProps: certPagination } = usePagination(
    data.certificates,
    10
  );
  const { pagedItems: pagedDocuments, paginationProps: docPagination } = usePagination(
    data.documents,
    10
  );
  const { pagedItems: pagedReceipts, paginationProps: receiptPagination } = usePagination(
    data.receipts,
    10
  );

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
          Download All CSVs
        </button>
      </div>

      {/* Unified Reports & CSV Explorer */}
      {loading ? (
        <div className="pk-card p-8 text-center text-xs text-[#64748b]">Loading reports...</div>
      ) : data.reports.length === 0 ? (
        <div className="pk-card p-8 text-center text-xs text-[#64748b]">No reports available.</div>
      ) : (
        <div className="pk-card overflow-hidden">
          <div className="px-5 py-4 border-b border-[#e2e8f0] space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {data.reports.map((r) => {
                const isSelected = activeReport?.key === r.key;
                return (
                  <button
                    key={r.key}
                    type="button"
                    onClick={() => {
                      setActiveKey(r.key);
                      setReportSearch("");
                    }}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-[9px] text-xs font-semibold border transition cursor-pointer ${
                      isSelected
                        ? "bg-[#0f766e] text-white border-[#0f766e] shadow-sm"
                        : "bg-white text-[#334155] border-[#e2e8f0] hover:bg-[#f8fafc]"
                    }`}
                  >
                    <span>{r.title}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                        isSelected
                          ? "bg-white/20 text-white"
                          : "bg-[#f1f5f9] text-[#475569]"
                      }`}
                    >
                      {r.rows?.length || 0}
                    </span>
                  </button>
                );
              })}
            </div>

            {activeReport && (
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
                <div>
                  <h2 className="text-sm font-bold text-[#0f172a]">{activeReport.title}</h2>
                  <p className="text-xs text-[#64748b] mt-0.5">
                    {activeReport.description} ({filteredReportRows.length} of{" "}
                    {activeReport.rows?.length || 0} records)
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="search"
                    value={reportSearch}
                    onChange={(e) => setReportSearch(e.target.value)}
                    placeholder={`Search ${activeReport.title.toLowerCase()}...`}
                    className="pk-input bg-white text-xs w-full sm:w-56"
                  />
                  <button
                    type="button"
                    disabled={!activeReport.rows?.length}
                    onClick={() =>
                      downloadCsv(`policykart_${activeReport.key}.csv`, activeReport.rows)
                    }
                    className="pk-btn border border-[#0f766e] bg-white hover:bg-[#f0fdfa] text-[#0f766e] px-3.5 py-2 text-xs font-bold cursor-pointer disabled:opacity-45"
                  >
                    ↓ Download CSV
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse pk-table">
              <thead>
                <tr>
                  {reportColumns.map((col) => (
                    <th key={col} className="whitespace-nowrap">
                      {formatHeader(col)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="text-xs">
                {filteredReportRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={Math.max(1, reportColumns.length)}
                      className="text-center py-8 text-[#64748b]"
                    >
                      No records found for this report.
                    </td>
                  </tr>
                ) : (
                  pagedReportRows.map((row, idx) => (
                    <tr key={row.id ?? row.application_id ?? row.app_id ?? row.claim_id ?? idx}>
                      {reportColumns.map((col) => {
                        const val = row[col];
                        if (Array.isArray(val)) {
                          return (
                            <td key={col} className="text-[#334155]">
                              {val.length === 0 ? (
                                "—"
                              ) : (
                                <div className="flex flex-wrap gap-1 min-w-[120px]">
                                  {val.map((item, i) => (
                                    <span
                                      key={`${col}-${i}`}
                                      className="px-2 py-0.5 rounded bg-[#f0fdfa] border border-[#ccfbf1] text-[11px] font-medium text-[#0f766e] whitespace-nowrap"
                                    >
                                      {typeof item === "object" ? JSON.stringify(item) : String(item)}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </td>
                          );
                        }
                        return (
                          <td key={col} className="text-[#334155] whitespace-nowrap max-w-[260px] truncate">
                            {formatCellValue(val)}
                          </td>
                        );
                      })}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!loading && data.reports.length > 0 && (
        <Pagination {...reportPagination} stickBottom={false} />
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
                {pagedCertificates.map((c) => (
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
                        className={`pk-badge capitalize ${c.status === "approved"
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

      {data.certificates.length > 0 && (
        <Pagination {...certPagination} stickBottom={false} />
      )}

      {/* Role-Eligible Uploaded Documents (Stored in DB) */}
      <div className="pk-card overflow-hidden">
        <div className="px-5 py-4 border-b border-[#e2e8f0] flex flex-wrap items-center justify-between gap-2">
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
                pagedDocuments.map((d) => {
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

      <Pagination {...docPagination} stickBottom={false} />

      {/* Payment Receipts (Printable PDF) */}
      <div className="pk-card overflow-hidden">
        <div className="px-5 py-4 border-b border-[#e2e8f0]">
          <h2 className="text-sm font-bold text-[#0f172a]">
            Payment Receipts (Printable PDF)
          </h2>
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
                pagedReceipts.map((r) => (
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

      <Pagination {...receiptPagination} stickBottom={false} />

      <PaymentReceiptModal
        receipt={receiptModal}
        onClose={() => setReceiptModal(null)}
      />

      <PolicyCertificateModal
        policy={certModal}
        onClose={() => setCertModal(null)}
      />

      <ApplicationPdfModal
        application={appPdfModal}
        onClose={() => setAppPdfModal(null)}
      />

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
