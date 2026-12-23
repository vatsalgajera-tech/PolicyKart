"use client";

export default function PrintFrame({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = "max-w-3xl",
  children,
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-5 pk-modal-backdrop pk-print-portal">
      <div className={`bg-white w-full ${maxWidth} pk-modal flex flex-col overflow-hidden`}>
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-[#e2e8f0] bg-[#f8fafc] pk-no-print">
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-bold text-[#0f172a] truncate">{title}</h3>
            {subtitle && <p className="text-[11px] text-[#64748b] mt-0.5 truncate">{subtitle}</p>}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              className="pk-btn pk-btn-primary px-3.5 py-1.5 text-xs cursor-pointer"
            >
              🖨 Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[#64748b] hover:text-[#0f172a] hover:bg-[#e2e8f0]/60 text-xl leading-none cursor-pointer"
            >
              ×
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6 bg-[#f1f5f9]/70 overflow-y-auto flex-1 pk-print-sheet">
          <div className="bg-white border border-[#e2e8f0] rounded-[12px] shadow-sm overflow-hidden print:border-0 print:shadow-none print:rounded-none">
            {children}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 px-4 sm:px-6 py-3.5 border-t border-[#e2e8f0] bg-[#f8fafc] pk-no-print">
          <span className="text-[11px] text-[#64748b]">
            Tip: Choose &ldquo;Save as PDF&rdquo; in the print dialog to download a clean PDF copy.
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="pk-btn border border-[#cbd5e1] bg-white hover:bg-[#f8fafc] text-[#334155] px-4 py-2 text-xs cursor-pointer"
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
    </div>
  );
}
