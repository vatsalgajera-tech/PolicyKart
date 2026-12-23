"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Footer from "@/components/layout/Footer";
import ResetPasswordModal from "@/components/ui/ResetPasswordModal";

const ROLES = [
  { key: "admin", label: "Admin" },
  { key: "agent", label: "Agent" },
  { key: "customer", label: "Customer" },
];

export default function LoginPage() {
  const router = useRouter();
  const [role, setRole] = useState("admin");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  // Handle form submission
  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      // Call API /api/v1/auth/login - Pass role, identifier and password
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, identifier, password }),
      });

      // Check response status
      const data = await res.json();

      // If response is not ok, set error message
      if (!res.ok) {
        setError(data.message || "Login failed");
        return;
      }

      // If response is ok, redirect user
      router.push(data.redirect);
      router.refresh();
    } catch {
      setError("Something went wrong. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{
        fontSize: "17px",
        backgroundColor: "#f4f7f9",
        backgroundImage:
          "radial-gradient(circle at 12% 18%, rgba(15, 118, 110, 0.08) 0%, transparent 45%), radial-gradient(circle at 88% 82%, rgba(14, 165, 233, 0.08) 0%, transparent 45%)",
      }}
    >
      {/* Top Header */}
      <header
        className="w-full border-b border-[#e2e8f0] py-3 px-4 flex items-center justify-center backdrop-blur-[10px]"
        style={{ backgroundColor: "rgba(255, 255, 255, 0.88)" }}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-[10px] bg-gradient-to-br from-[#0f766e] to-[#0d9488] flex items-center justify-center text-white shadow-sm">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
            </svg>
          </div>
          <span className="text-lg font-extrabold tracking-[-0.02em] bg-gradient-to-br from-[#0f172a] to-[#0f766e] bg-clip-text text-transparent">
            PolicyKart
          </span>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-10">
        <div className="w-full max-w-[1260px] grid grid-cols-1 md:grid-cols-5 gap-6 items-stretch">
          {/* Left Card: Sign In */}
          <div className="md:col-span-2 bg-white rounded-2xl shadow-lg shadow-slate-200/70 border border-slate-100 p-5 sm:p-8 lg:p-10 flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 bg-[#ecfdf5] text-[#0d7c66] border border-[#d1fae5] rounded-md px-2.5 py-1 text-[11px] font-medium">
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                </svg>
                <span>Secure Portal Access</span>
              </div>

              <h1 className="text-xl font-bold text-slate-900 mt-3">Sign in to PolicyKart</h1>
              <p className="text-xs text-slate-500 mt-1 mb-5">
                Access your Admin, Verified Agent, or Policyholder account.
              </p>

              {/* Role Tabs */}
              <div className="bg-slate-100/80 p-1 rounded-xl grid grid-cols-3 gap-1 mb-5">
                {ROLES.map((r) => (
                  <button
                    key={r.key}
                    type="button"
                    onClick={() => setRole(r.key)}
                    className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition ${role === r.key
                      ? "bg-white text-[#0d7c66] shadow-sm"
                      : "text-slate-500 hover:text-slate-700"
                      }`}
                  >
                    {r.key === "admin" && (
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
                      </svg>
                    )}
                    {r.key === "agent" && (
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 14.15v4.25c0 1.094-.787 2.036-1.872 2.18-2.087.277-4.216.42-6.378.42s-4.291-.143-6.378-.42c-1.085-.144-1.872-1.086-1.872-2.18v-4.25m16.5 0a2.18 2.18 0 00.75-1.661V8.706c0-1.081-.768-2.015-1.837-2.175a48.114 48.114 0 00-3.413-.387m4.5 8.006c-.194.165-.42.295-.673.38A23.978 23.978 0 0112 15.75c-2.648 0-5.195-.429-7.577-1.22a2.016 2.016 0 01-.673-.38m0 0A2.18 2.18 0 013 12.489V8.706c0-1.081.768-2.015 1.837-2.175a48.111 48.111 0 013.413-.387m7.5 0V5.25A2.25 2.25 0 0013.5 3h-3a2.25 2.25 0 00-2.25 2.25v.894m7.5 0a48.667 48.667 0 00-7.5 0" />
                      </svg>
                    )}
                    {r.key === "customer" && (
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                      </svg>
                    )}
                    <span>{r.label}</span>
                  </button>
                ))}
              </div>

              {/* Display error message if any */}
              {error && (
                <div
                  role="alert"
                  className="flex items-center gap-2 bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] rounded-[9px] px-3 py-2 text-xs font-medium mb-5"
                >
                  <svg className="w-4 h-4 shrink-0 text-[#dc2626]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                  </svg>
                  <span>{error}</span>
                </div>
              )}

              {/* Form for login */}
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {role === "admin"
                      ? "Admin Email or Mobile Number"
                      : role === "agent"
                        ? "Agent Email or ID"
                        : "Customer Email or Mobile"}
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
                      </svg>
                    </span>
                    <input
                      className="w-full border border-slate-200 rounded-xl pl-10 pr-3 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0d7c66]/20 focus:border-[#0d7c66]"
                      placeholder="Enter your mail or phone number"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => setResetOpen(true)}
                      className="text-xs font-semibold text-[#0d7c66] hover:text-[#0f766e] hover:underline cursor-pointer"
                    >
                      Reset Password?
                    </button>
                  </div>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z" />
                      </svg>
                    </span>
                    <input
                      className="w-full border border-slate-200 rounded-xl pl-10 pr-10 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0d7c66]/20 focus:border-[#0d7c66]"
                      type={show ? "text" : "password"}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShow(!show)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      aria-label={show ? "Hide password" : "Show password"}
                    >
                      {show ? (
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                        </svg>
                      ) : (
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>
                {/* Reset password dialog handled via ResetPasswordModal */}


                <button
                  disabled={loading}
                  className="w-full bg-gradient-to-br from-[#0f766e] to-[#0d9488] hover:from-[#115e59] hover:to-[#0f766e] text-white rounded-[9px] py-2.5 text-sm font-semibold flex items-center justify-center gap-2 transition shadow-sm disabled:opacity-60"
                >
                  <span>
                    {loading
                      ? "Signing in..."
                      : `Sign In to ${role.charAt(0).toUpperCase() + role.slice(1)} Portal →`}
                  </span>
                </button>
              </form>
            </div>

            <div className="border-t border-slate-100 mt-6 pt-4 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-slate-500">Licensed Insurance Advisor?</span>
              <a
                href="/register"
                className="inline-flex items-center gap-1.5 border border-slate-200 hover:border-[#0d7c66] text-slate-700 hover:text-[#0d7c66] rounded-lg px-3 py-1.5 text-xs font-semibold transition"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zM4 19.235v-.11a6.375 6.375 0 0112.75 0v.109A12.318 12.318 0 0110.374 21c-2.331 0-4.512-.645-6.374-1.766z" />
                </svg>
                <span>Register as Agent</span>
              </a>
            </div>
          </div>

          {/* Right Card: Hero Panel */}
          <div
            className="md:col-span-3 rounded-[14px] p-6 sm:p-9 lg:p-11 text-white flex flex-col justify-between shadow-xl relative overflow-hidden"
            style={{
              backgroundImage:
                "radial-gradient(circle at 92% 8%, rgba(45, 212, 191, 0.25) 0%, transparent 45%), linear-gradient(145deg, #0f172a 0%, #0f4c46 58%, #0f766e 100%)",
            }}
          >
            <div>
              <div className="inline-flex items-center gap-2 bg-white/10 border border-white/15 rounded-full px-3 py-1 text-[11px] font-medium text-emerald-100">
                <svg className="w-3.5 h-3.5 text-emerald-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
                </svg>
                <span>IRDAI-Aligned Agent Distribution Platform</span>
              </div>

              <h2 className="text-2xl sm:text-[26px] font-bold leading-snug mt-5">
                One Unified Insurance Portal for Advisors, Insurers &amp; Policyholders.
              </h2>

              <p className="text-xs sm:text-sm text-emerald-100/80 mt-3 leading-relaxed">
                PolicyKart replaces scattered phone calls, paper proposals, and manual eligibility
                checks with a guided digital advisory workflow across Life, Vehicle, and Health Insurance.
              </p>

              {/* 3 Feature Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-6">
                <div className="bg-white/10 border border-white/10 rounded-xl p-3.5 backdrop-blur-sm">
                  <div className="w-7 h-7 rounded-lg bg-emerald-400/15 flex items-center justify-center mb-2.5 text-emerald-300">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
                    </svg>
                  </div>
                  <h3 className="text-xs font-semibold text-white">Life Insurance</h3>
                  <p className="text-[11px] text-emerald-100/75 mt-1 leading-relaxed">
                    Term shields, endowment &amp; family income protection.
                  </p>
                </div>

                <div className="bg-white/10 border border-white/10 rounded-xl p-3.5 backdrop-blur-sm">
                  <div className="w-7 h-7 rounded-lg bg-emerald-400/15 flex items-center justify-center mb-2.5 text-emerald-300">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" />
                    </svg>
                  </div>
                  <h3 className="text-xs font-semibold text-white">Vehicle Insurance</h3>
                  <p className="text-[11px] text-emerald-100/75 mt-1 leading-relaxed">
                    Zero-dep car &amp; two-wheeler comprehensive covers.
                  </p>
                </div>

                <div className="bg-white/10 border border-white/10 rounded-xl p-3.5 backdrop-blur-sm">
                  <div className="w-7 h-7 rounded-lg bg-emerald-400/15 flex items-center justify-center mb-2.5 text-emerald-300">
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v6m3-3H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <h3 className="text-xs font-semibold text-white">Health Insurance</h3>
                  <p className="text-[11px] text-emerald-100/75 mt-1 leading-relaxed">
                    Cashless family floaters &amp; critical care plans.
                  </p>
                </div>
              </div>
            </div>

            <div>
              <div className="border-t border-white/15 my-6" />

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <h4 className="text-xs font-semibold text-white">Eligibility-First</h4>
                  <p className="text-[11px] text-emerald-100/75 mt-1 leading-relaxed">
                    Customers see only plans they qualify for via unique links.
                  </p>
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-white">Digital Issuance</h4>
                  <p className="text-[11px] text-emerald-100/75 mt-1 leading-relaxed">
                    Online KYC upload, payment receipts &amp; instant policy numbers.
                  </p>
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-white">Claims &amp; Earnings</h4>
                  <p className="text-[11px] text-emerald-100/75 mt-1 leading-relaxed">
                    Transparent claim tracking &amp; automated commission breakdowns.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
      <ResetPasswordModal open={resetOpen} onClose={() => setResetOpen(false)} />
    </div>
  );
}