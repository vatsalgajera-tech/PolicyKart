"use client";

import { useState } from "react";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SendPolicyEmailModal({
  open,
  link,
  onClose,
  onSent,
}) {
  const [email, setEmail] = useState(link?.customer?.email || "");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  if (!open || !link) return null;

  function handleClose() {
    if (loading) return;
    setError("");
    setSuccess("");
    onClose();
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    const trimmed = email.trim().toLowerCase();
    if (!EMAIL_RE.test(trimmed)) {
      setError("Please enter a valid recipient email address.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/v1/agent/links/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: link.token,
          email: trimmed,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Failed to send email.");
        return;
      }
      setSuccess(data.message || `Policy link sent to ${trimmed}.`);
      onSent?.(trimmed);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 pk-modal-backdrop">
      <div className="bg-white w-full max-w-md pk-modal overflow-hidden p-6 text-center space-y-4">
        <div className="w-[52px] h-[52px] mx-auto rounded-full flex items-center justify-center bg-[#d1fae5] text-[#0f766e]">
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"
            />
          </svg>
        </div>

        <div>
          <h3 className="text-base font-bold text-[#0f172a]">Send Policy Link via Email</h3>
          <p className="text-xs text-[#64748b] mt-1">
            Send the personalized policy selection link to{" "}
            <span className="font-semibold text-[#0f172a]">
              {link.customer?.name || "Customer"}
            </span>
            .
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] rounded-[9px] px-3 py-2 text-xs font-medium text-left"
          >
            <svg className="w-4 h-4 shrink-0 text-[#dc2626]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div
            role="status"
            className="flex items-center gap-2 bg-[#ecfdf5] border border-[#a7f3d0] text-[#065f46] rounded-[9px] px-3 py-2 text-xs font-medium text-left"
          >
            <svg className="w-4 h-4 shrink-0 text-[#0f766e]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-left">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Customer Email Address
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
                </svg>
              </span>
              <input
                type="email"
                className="w-full border border-slate-200 rounded-xl pl-10 pr-3 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0d7c66]/20 focus:border-[#0d7c66]"
                placeholder="customer@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading || Boolean(success)}
                required
              />
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2.5 text-[11px] text-slate-600 space-y-1">
            <div className="font-semibold text-slate-700">Unique Policy Selection Link</div>
            <div className="font-mono text-[#0f766e] break-all">
              {typeof window !== "undefined"
                ? `${window.location.origin}/link/${link.token}`
                : `/link/${link.token}`}
            </div>
          </div>

          <div className="flex items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleClose}
              disabled={loading}
              className="pk-btn border border-[#cbd5e1] bg-white hover:bg-[#f8fafc] text-[#475569] px-4 py-2 text-xs cursor-pointer disabled:opacity-60"
            >
              {success ? "Close" : "Cancel"}
            </button>
            {!success && (
              <button
                type="submit"
                disabled={loading}
                className="pk-btn pk-btn-primary px-4 py-2 text-xs cursor-pointer disabled:opacity-60"
              >
                {loading ? "Sending..." : "Send Email"}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
