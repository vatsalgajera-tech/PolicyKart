"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";

export default function LogoutButton() {
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  async function logout() {
    setLoading(true);
    try {
      await fetch("/api/v1/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setConfirmOpen(true)}
        className="w-full inline-flex items-center justify-center gap-[0.35rem] bg-transparent hover:bg-[#dc2626] text-[#dc2626] hover:text-white border border-[#dc2626] font-medium text-[0.82rem] px-[0.7rem] py-[0.35rem] rounded-[7px] whitespace-nowrap transition-all duration-150 cursor-pointer"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
        </svg>
        <span>Sign Out</span>
      </button>

      {confirmOpen &&
        createPortal(
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 pk-modal-backdrop">
            <div className="bg-white w-full max-w-[460px] pk-modal overflow-y-auto p-5 sm:p-6 text-center space-y-4">
              <div className="w-[52px] h-[52px] mx-auto rounded-full bg-[#fee2e2] text-[#dc2626] flex items-center justify-center">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
                </svg>
              </div>
              <div>
                <h3 className="text-base font-bold text-[#0f172a]">Sign Out</h3>
                <p className="text-xs text-[#64748b] mt-1">
                  Are you sure you want to sign out of your PolicyKart account?
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setConfirmOpen(false)}
                  className="pk-btn border border-[#cbd5e1] bg-white hover:bg-[#f8fafc] text-[#475569] px-4 py-2 text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={logout}
                  className="pk-btn pk-btn-warning px-4 py-2 text-xs cursor-pointer disabled:opacity-60"
                >
                  {loading ? "Signing out..." : "Sign Out"}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
