"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Footer from "@/components/layout/Footer";

export default function AgentRegisterPage() {
  const router = useRouter();
  const [companies, setCompanies] = useState([]);
  const [regFee, setRegFee] = useState(1500);
  const [selectedCompanies, setSelectedCompanies] = useState({});
  const [showPassword, setShowPassword] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [licenseNo, setLicenseNo] = useState("");
  const [agencyName, setAgencyName] = useState("");
  const [address, setAddress] = useState("");
  const [password, setPassword] = useState("");
  const [kycFile, setKycFile] = useState(null);
  const [consent, setConsent] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/v1/public/onboarding-meta")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.companies)) setCompanies(d.companies);
        if (d.registrationFee) setRegFee(d.registrationFee);
      })
      .catch(() => {});
  }, []);

  function toggleCompany(id) {
    setSelectedCompanies((prev) => {
      const next = { ...prev };
      if (next[id] !== undefined) {
        delete next[id];
      } else {
        next[id] = "";
      }
      return next;
    });
  }

  function handleReset() {
    setName("");
    setEmail("");
    setMobile("");
    setLicenseNo("");
    setAgencyName("");
    setAddress("");
    setPassword("");
    setKycFile(null);
    setConsent(false);
    setSelectedCompanies({});
    setError("");
    setSuccess("");
  }

  function handleAutofill() {
    const rand = Math.floor(1000 + Math.random() * 9000);
    setName("Rohan Sharma");
    setEmail(`rohan.sharma${rand}@agency.com`);
    setMobile(`98${Math.floor(10000000 + Math.random() * 89999999)}`);
    setLicenseNo(`IRDAI-AGT-${rand}1`);
    setAgencyName("Sharma FinServe Advisory");
    setAddress("304, Titanium Business Park, SG Highway, Ahmedabad - 380054");
    setPassword("Agent@123");
    const demoCompanies = {};
    companies.slice(0, 2).forEach((c, idx) => {
      demoCompanies[c.id] = `PK-${c.id}-${rand + idx}`;
    });
    setSelectedCompanies(demoCompanies);
    setError("");
    setSuccess("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    const chosen = Object.entries(selectedCompanies).map(([companyId, agentCode]) => ({
      companyId: Number(companyId),
      agentCode: agentCode.trim(),
    }));

    if (chosen.length === 0) {
      setError("Please select at least one insurance company.");
      return;
    }
    if (!consent) {
      setError("Please accept the declaration & consent before proceeding to payment.");
      return;
    }

    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("name", name);
      fd.append("email", email);
      fd.append("mobile", mobile);
      fd.append("licenseNo", licenseNo);
      fd.append("agencyName", agencyName);
      fd.append("address", address);
      fd.append("password", password);
      if (kycFile) fd.append("kycFile", kycFile);
      fd.append("companies", JSON.stringify(chosen));

      const res = await fetch("/api/v1/auth/register", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Registration failed.");
        return;
      }

      setSuccess("Application submitted! Redirecting to login...");
      setTimeout(() => router.push("/login"), 1500);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{
        backgroundColor: "#f4f7f9",
        backgroundImage:
          "radial-gradient(circle at 12% 18%, rgba(15, 118, 110, 0.08) 0%, transparent 45%), radial-gradient(circle at 88% 82%, rgba(14, 165, 233, 0.08) 0%, transparent 45%)",
      }}
    >
      {/* Top Navbar */}
      <header
        className="w-full border-b border-[#e2e8f0] py-3 px-4 flex items-center justify-center backdrop-blur-[10px]"
        style={{ backgroundColor: "rgba(255, 255, 255, 0.88)" }}
      >
        <Link href="/login" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-[10px] bg-gradient-to-br from-[#0f766e] to-[#0d9488] flex items-center justify-center text-white shadow-sm">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
            </svg>
          </div>
          <span className="text-lg font-extrabold tracking-[-0.02em] bg-gradient-to-br from-[#0f172a] to-[#0f766e] bg-clip-text text-transparent">
            PolicyKart
          </span>
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8">
        <div className="w-full max-w-[980px] pk-card p-6 sm:p-8">
          {/* Card Header */}
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-6">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#0f172a]">
                Advisor &amp; Agent Onboarding
              </h1>
              <p className="text-xs sm:text-sm text-[#64748b] mt-1">
                Submit your IRDAI license, select insurance partners, and complete the one-time onboarding fee.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] rounded-full px-3 py-1 text-xs font-semibold w-fit shrink-0">
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
              </svg>
              Admin Verification Required
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* 1. PERSONAL & AGENCY DETAILS */}
            <div>
              <p className="text-[0.68rem] font-bold uppercase tracking-[0.08em] text-[#64748b] mb-3">
                1. PERSONAL &amp; AGENCY DETAILS
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1.5">
                    Full Name <span className="text-[#dc2626]">*</span>
                  </label>
                  <input
                    className="pk-input w-full"
                    placeholder="As per IRDAI license"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1.5">
                    Email ID <span className="text-[#dc2626]">*</span>
                  </label>
                  <input
                    type="email"
                    className="pk-input w-full"
                    placeholder="advisor@agency.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1.5">
                    Mobile Number <span className="text-[#dc2626]">*</span>
                  </label>
                  <input
                    className="pk-input w-full"
                    placeholder="10-digit mobile"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1.5">
                    IRDAI License / ID Number <span className="text-[#dc2626]">*</span>
                  </label>
                  <input
                    className="pk-input w-full"
                    placeholder="IRDAI-AGT-XXXXX"
                    value={licenseNo}
                    onChange={(e) => setLicenseNo(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1.5">
                    Agency / Firm Name
                  </label>
                  <input
                    className="pk-input w-full"
                    placeholder="Optional"
                    value={agencyName}
                    onChange={(e) => setAgencyName(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1.5">
                    Office / Correspondence Address <span className="text-[#dc2626]">*</span>
                  </label>
                  <input
                    className="pk-input w-full"
                    placeholder="Complete office or correspondence address"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#1e293b] mb-1.5">
                    Create Password <span className="text-[#dc2626]">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      className="pk-input w-full pr-10"
                      placeholder="Create password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748b] hover:text-[#0f172a]"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* 2. UPLOAD LICENSE / ID PROOF */}
            <div>
              <p className="text-[0.68rem] font-bold uppercase tracking-[0.08em] text-[#64748b] mb-3">
                2. UPLOAD LICENSE / ID PROOF
              </p>
              <label className="block text-xs font-semibold text-[#1e293b] mb-1.5">
                License / KYC Document (PDF/JPG/PNG) <span className="text-[#dc2626]">*</span>
              </label>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => setKycFile(e.target.files?.[0] || null)}
                className="block w-full max-w-md text-xs text-[#64748b] border border-[#cbd5e1] rounded-[9px] file:mr-3 file:py-2 file:px-3 file:border-0 file:border-r file:border-[#cbd5e1] file:bg-[#f8fafc] file:text-[#0f172a] file:font-medium hover:file:bg-[#f1f5f9] cursor-pointer"
                required
              />
              <p className="text-[11px] text-[#0f766e] mt-1.5">
                Accepted formats: PDF, JPG, PNG (Max 5 MB)
              </p>
            </div>

            {/* 3. SELECT INSURANCE COMPANIES & ENTER AGENT CODE */}
            <div>
              <p className="text-[0.68rem] font-bold uppercase tracking-[0.08em] text-[#64748b] mb-1">
                3. SELECT INSURANCE COMPANIES &amp; ENTER AGENT CODE
              </p>
              <p className="text-xs text-[#64748b] mb-3">
                Each selected insurer partnership is verified individually by the Administrator before policy issuance access is granted.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {companies.map((c) => {
                  const checked = selectedCompanies[c.id] !== undefined;
                  const types = Array.isArray(c.insurance_types)
                    ? c.insurance_types.join(", ")
                    : "Insurance";
                  return (
                    <div
                      key={c.id}
                      className={`rounded-[12px] border p-3.5 transition ${
                        checked
                          ? "border-[#0f766e] bg-[#f0fdfa]/50 ring-2 ring-[#0f766e]/15"
                          : "border-[#e2e8f0] bg-white hover:border-[#cbd5e1]"
                      }`}
                    >
                      <label className="flex items-start gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleCompany(c.id)}
                          className="mt-0.5 w-4 h-4 rounded border-[#cbd5e1] accent-[#0f766e]"
                        />
                        <div>
                          <div className="text-sm font-semibold text-[#0f172a]">{c.name}</div>
                          <div className="text-xs text-[#64748b]">{types}</div>
                        </div>
                      </label>
                      {checked && (
                        <input
                          className="pk-input w-full mt-2.5 text-xs"
                          placeholder="Enter your Agent Code (e.g. LIC-MUM-4410)"
                          value={selectedCompanies[c.id]}
                          onChange={(e) =>
                            setSelectedCompanies((prev) => ({ ...prev, [c.id]: e.target.value }))
                          }
                          required
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Fee Summary Box */}
            <div className="rounded-[12px] border border-[#e2e8f0] bg-[#f8fafc] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
              <div>
                <div className="text-sm font-bold text-[#0f172a]">One-Time Agent Registration Fee</div>
                <div className="text-xs text-[#64748b]">
                  Non-refundable onboarding &amp; KYC verification charge payable to PolicyKart
                </div>
              </div>
              <div className="text-xl font-extrabold text-[#0f766e] shrink-0">
                ₹{regFee.toLocaleString("en-IN")}
              </div>
            </div>

            {/* Declaration & Consent */}
            <label className="flex items-start gap-2.5 text-xs text-[#334155] cursor-pointer select-none bg-[#f8fafc] border border-[#e2e8f0] rounded-[10px] p-3.5">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-[#cbd5e1] accent-[#0f766e]"
                required
              />
              <span>
                I hereby declare that all personal details, IRDAI license information, and KYC documents submitted are true and accurate. I agree to PolicyKart&apos;s onboarding terms and verification policy.
              </span>
            </label>

            {error && (
              <div className="bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] rounded-[9px] px-3.5 py-2.5 text-xs font-medium">
                {error}
              </div>
            )}
            {success && (
              <div className="bg-[#d1fae5] border border-[#a7f3d0] text-[#065f46] rounded-[9px] px-3.5 py-2.5 text-xs font-medium">
                {success}
              </div>
            )}

            {/* Footer Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleReset}
                  className="pk-btn border border-[#cbd5e1] bg-white hover:bg-[#f8fafc] text-[#475569] px-4 py-2 text-xs"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={handleAutofill}
                  className="pk-btn border border-[#0f766e] bg-[#f0fdfa] hover:bg-[#ccfbf1] text-[#0f766e] px-4 py-2 text-xs cursor-pointer"
                >
                  Autofill Demo
                </button>
                <Link
                  href="/login"
                  className="pk-btn border border-[#cbd5e1] bg-white hover:bg-[#f8fafc] text-[#0f172a] px-4 py-2 text-xs"
                >
                  Back to Login
                </Link>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="pk-btn pk-btn-primary px-5 py-2.5 text-sm disabled:opacity-60"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z" />
                </svg>
                <span>{loading ? "Submitting..." : `Pay ₹${regFee.toLocaleString("en-IN")} & Submit`}</span>
              </button>
            </div>
          </form>
        </div>
      </main>
      <Footer />
    </div>
  );
}
