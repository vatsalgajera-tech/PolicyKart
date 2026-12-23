"use client";

export default function ConfirmModal({
  open,
  title,
  message,
  confirmText = "Confirm",
  variant = "danger",
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  const isDanger = variant === "danger";
  const isWarning = variant === "warning";

  const iconBg = isDanger
    ? "bg-[#fee2e2] text-[#dc2626]"
    : isWarning
    ? "bg-[#fef3c7] text-[#d97706]"
    : "bg-[#d1fae5] text-[#0f766e]";

  const btnCls = isDanger
    ? "pk-btn-warning"
    : isWarning
    ? "bg-[#d97706] hover:bg-[#b45309] text-white border border-[#d97706]"
    : "pk-btn-primary";

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 pk-modal-backdrop">
      <div className="bg-white w-full max-w-md pk-modal overflow-y-auto p-5 sm:p-6 text-center space-y-4">
        <div className={`w-[52px] h-[52px] mx-auto rounded-full flex items-center justify-center ${iconBg}`}>
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            {isDanger || isWarning ? (
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            )}
          </svg>
        </div>
        <div>
          <h3 className="text-base font-bold text-[#0f172a]">{title}</h3>
          <p className="text-xs text-[#64748b] mt-1">{message}</p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="pk-btn border border-[#cbd5e1] bg-white hover:bg-[#f8fafc] text-[#475569] px-4 py-2 text-xs cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`pk-btn px-4 py-2 text-xs cursor-pointer disabled:opacity-60 ${btnCls}`}
          >
            {loading ? "Processing..." : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
