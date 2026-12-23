"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { evaluatePolicyEligibility, normalizeCategoryType } from "@/lib/eligibility";
import ProposalFormStep from "@/components/link/ProposalFormStep";
import ThemeToggle from "@/components/ui/ThemeToggle";

function splitLines(text) {
  if (!text) return [];
  if (text.includes("\n")) {
    return text
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return text
    .split(/;\s+|\.\s+/)
    .map((s) => s.trim().replace(/\.$/, ""))
    .filter(Boolean);
}

function formatTerm(months) {
  const m = Number(months || 12);
  if (m % 12 === 0) {
    const yrs = m / 12;
    return `${yrs} ${yrs === 1 ? "Year" : "Years"}`;
  }
  return `${m} Months`;
}

function formatBrochureName(path, uin) {
  if (!path) return `${uin}.pdf`;
  const parts = path.split("/");
  return parts[parts.length - 1] || `${uin}.pdf`;
}

function formatEligibilitySummary(rules) {
  if (!rules) return "All eligible";
  const parts = [];
  if (rules.minAge != null || rules.maxAge != null) {
    parts.push(`Age ${rules.minAge ?? 18}–${rules.maxAge ?? 65} yrs`);
  }
  if (rules.minIncome != null && Number(rules.minIncome) > 0) {
    parts.push(`Min Income ₹${Number(rules.minIncome).toLocaleString("en-IN")}`);
  }
  if (rules.vehicleType) {
    parts.push(rules.vehicleType);
  }
  if (rules.vehicleAgeMaxYears != null || rules.maxVehicleAge != null) {
    parts.push(`Vehicle ≤ ${rules.vehicleAgeMaxYears ?? rules.maxVehicleAge} yrs`);
  }
  return parts.join(", ") || "Standard underwriting";
}

export default function CustomerPolicyLinkPage() {
  const params = useParams();
  const router = useRouter();
  const token = params?.token;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expired, setExpired] = useState(false);
  const [linkData, setLinkData] = useState(null);
  const [customer, setCustomer] = useState(null);
  const [agent, setAgent] = useState(null);
  const [policies, setPolicies] = useState([]);

  const [step, setStep] = useState(1);
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [selectedIds, setSelectedIds] = useState([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [detailPolicy, setDetailPolicy] = useState(null);

  // Step 3: Draft saved & account setup/sign-in state
  const [draftResult, setDraftResult] = useState(null);
  const [signInModalOpen, setSignInModalOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    if (!token) return;
    let active = true;
    fetch(`/api/v1/public/link/${encodeURIComponent(token)}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok && !d.expired) {
          throw new Error(d.message || "Unable to load policy link.");
        }
        return d;
      })
      .then((d) => {
        if (!active) return;
        setExpired(Boolean(d.expired));
        setLinkData(d.link || null);
        setCustomer(d.customer || null);
        setAgent(d.agent || null);
        const pols = Array.isArray(d.policies) ? d.policies : [];
        setPolicies(pols);
        if (pols[0]) {
          setSelectedIds([pols[0].id]);
        }
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load policy link.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  const evaluatedPolicies = useMemo(() => {
    return policies.map((p) => ({
      ...p,
      evalResult: evaluatePolicyEligibility(p, customer),
    }));
  }, [policies, customer]);

  const availableCategories = useMemo(() => {
    const set = new Set(evaluatedPolicies.map((p) => p.evalResult.categoryLabel));
    return Array.from(set);
  }, [evaluatedPolicies]);

  const visiblePolicies = useMemo(() => {
    if (categoryFilter === "All") return evaluatedPolicies;
    return evaluatedPolicies.filter((p) => p.evalResult.categoryLabel === categoryFilter);
  }, [evaluatedPolicies, categoryFilter]);

  const selectedPolicies = useMemo(
    () => evaluatedPolicies.filter((p) => selectedIds.includes(p.id)),
    [evaluatedPolicies, selectedIds]
  );

  const comparePolicies = selectedPolicies;

  function toggleSelect(id) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function handleSaveProposalDraft({ formData, documents, paymentFrequency, continueToStep3 }) {
    const res = await fetch(`/api/v1/public/link/${encodeURIComponent(token)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "save_draft",
        policyIds: selectedIds,
        formData,
        documents,
        paymentFrequency,
        continueToStep3,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.message || "Failed to save proposal draft.");
    }
    setDraftResult({ ...data, paymentFrequency });
    if (continueToStep3) {
      if (data.hasPassword) {
        setSignInModalOpen(true);
      } else {
        setStep(3);
      }
    }
  }

  async function handleSetPassword(e) {
    e.preventDefault();
    setAuthError("");
    if (password.trim().length < 6) {
      setAuthError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setAuthError("Passwords do not match.");
      return;
    }
    setAuthLoading(true);
    try {
      const res = await fetch(`/api/v1/public/link/${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "set_password", password: password.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.message || "Failed to save password.");
        return;
      }
      router.push(data.redirectTo || "/customer/applications");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleExistingSignIn(e) {
    e.preventDefault();
    setAuthError("");
    setAuthLoading(true);
    try {
      const res = await fetch(`/api/v1/public/link/${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sign_in", password: password.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.message || "Invalid password.");
        return;
      }
      router.push(data.redirectTo || "/customer/applications");
    } finally {
      setAuthLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f4f7f9] flex items-center justify-center p-6">
        <div className="pk-card px-8 py-6 text-sm text-[#64748b]">
          Loading your personalized policy recommendations...
        </div>
      </div>
    );
  }

  if (error || !linkData || expired) {
    const isRevoked = expired && linkData;
    return (
      <div className="min-h-screen pk-auth-shell flex flex-col">
        <header className="bg-white border-b border-[#e2e8f0]">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-[9px] bg-gradient-to-br from-[#0f766e] to-[#0d9488] flex items-center justify-center text-white shadow-sm">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
                </svg>
              </div>
              <span className="text-lg font-extrabold tracking-[-0.02em] text-[#0f172a]">PolicyKart</span>
            </div>

            <div className="flex items-center gap-3">
              <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-[#64748b]">
                <svg className="w-3.5 h-3.5 text-[#0f766e]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                </svg>
                256-Bit Encrypted Application
              </span>
              <Link
                href="/login"
                className="pk-btn pk-btn-sm border border-[#cbd5e1] bg-white hover:bg-[#f8fafc] text-[#0f172a] px-3 py-1.5 text-xs"
              >
                Portal Sign In
              </Link>
              <ThemeToggle />
            </div>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-6">
          <div className="pk-card max-w-xl w-full p-8 sm:p-10 text-center space-y-4">
            <div className="text-5xl sm:text-6xl font-bold tracking-tight text-[#e11d48]/80 leading-none">
              404
            </div>

            <div className="w-14 h-14 rounded-full bg-[#ffe4e6] text-[#e11d48] mx-auto flex items-center justify-center">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m13.35-.622l1.757-1.757a4.5 4.5 0 00-6.364-6.364l-4.5 4.5a4.5 4.5 0 001.242 7.244" />
              </svg>
            </div>

            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-[#ffe4e6] text-[#be123c] text-xs font-bold">
                Invalid or Revoked Link
              </span>
            </div>

            <h1 className="text-2xl font-bold text-[#0f172a]">
              {isRevoked ? "Link Revoked" : "Link Invalid or Expired"}
            </h1>

            <p className="text-sm text-[#64748b] max-w-md mx-auto">
              {isRevoked
                ? "This offer link was revoked by your advisor. Please contact your advisor for a fresh recommendation link."
                : error || "This offer link is invalid or no longer active. Please contact your advisor for a fresh recommendation link."}
            </p>

            <div className="bg-[#f8fafc] border border-[#e2e8f0] rounded-[11px] p-4 text-left text-xs text-[#475569] leading-relaxed">
              <span className="font-bold text-[#0f172a]">ⓘ Why am I seeing this?</span>{" "}
              Personalized policy recommendation links expire automatically or may be revoked by your advisor once an application is completed or updated. Please contact your advisor for a fresh link.
            </div>

            <div className="pt-2">
              <Link
                href="/"
                className="pk-btn pk-btn-primary px-6 py-2.5 text-sm inline-flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
                </svg>
                <span>Return to PolicyKart Portal</span>
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f7f9] flex flex-col">
      {/* Top Bar */}
      <header className="bg-white border-b border-[#e2e8f0] sticky top-0 z-30">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[9px] bg-gradient-to-br from-[#0f766e] to-[#0d9488] flex items-center justify-center text-white shadow-sm">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
              </svg>
            </div>
            <span className="text-lg font-extrabold tracking-[-0.02em] text-[#0f172a]">PolicyKart</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-[#64748b]">
              <svg className="w-3.5 h-3.5 text-[#0f766e]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
              </svg>
              256-Bit Encrypted Application
            </span>
            <Link
              href="/login"
              className="pk-btn pk-btn-sm border border-[#cbd5e1] bg-white hover:bg-[#f8fafc] text-[#0f172a] px-3 py-1.5 text-xs"
            >
              Portal Sign In
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
        {/* Personalized Banner */}
        <section className="pk-card p-5 sm:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs text-[#64748b] font-medium">
              Personalized Insurance Recommendation For
            </div>
            <h1 className="text-xl font-bold text-[#0f172a]">
              {customer?.name} <span className="font-semibold text-[#334155]">({customer?.mobile})</span>
            </h1>
            {linkData.message && (
              <p className="text-xs text-[#475569]">{linkData.message}</p>
            )}
          </div>

          <div className="md:text-right space-y-0.5 shrink-0">
            <div className="text-xs text-[#64748b]">Curated by Advisor</div>
            <div className="text-sm font-bold text-[#0f172a]">
              {agent?.name}
              {agent?.agency_name ? ` — ${agent.agency_name}` : ""}
            </div>
            <div className="text-xs text-[#64748b]">
              Offer Ref: <span className="font-mono font-semibold text-[#db2777]">{linkData.token}</span>
              {" • "}Valid until: {new Date(linkData.expires_at).toISOString().slice(0, 10)}
            </div>
          </div>
        </section>

        {/* 3-Step Stepper */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[
            { num: 1, title: "Compare & Select Policies" },
            { num: 2, title: "Proposal Form & Documents" },
            { num: 3, title: "Account & Save Draft" },
          ].map((s) => {
            const active = step === s.num;
            const completed = step > s.num || Boolean(draftResult);
            const isDisabled =
              (s.num === 2 && selectedIds.length === 0) ||
              (s.num === 3 && !draftResult);
            return (
              <button
                key={s.num}
                type="button"
                disabled={isDisabled}
                onClick={() => {
                  if (!isDisabled) setStep(s.num);
                }}
                className={`pk-step flex items-center gap-2.5 text-left transition ${isDisabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
                  } ${active ? "active" : completed ? "completed" : ""}`}
              >
                <span
                  className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${active
                      ? "bg-[#0f766e] text-white"
                      : completed
                        ? "bg-[#10b981] text-white"
                        : "bg-[#e2e8f0] text-[#475569]"
                    }`}
                >
                  {completed && !active ? "✓" : s.num}
                </span>
                <span>{s.title}</span>
              </button>
            );
          })}
        </div>

        {/* STEP 1: Compare & Select Policies */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#0f172a]">Recommended Eligible Policies</h2>
                <p className="text-xs text-[#64748b]">
                  Filtered for your age &amp; income eligibility. Select one or more policies to compare and apply.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {availableCategories.length > 1 && (
                  <div className="inline-flex items-center bg-white border border-[#e2e8f0] rounded-[9px] p-1 gap-1">
                    <button
                      type="button"
                      onClick={() => setCategoryFilter("All")}
                      className={`px-2.5 py-1 rounded-[7px] text-xs font-semibold cursor-pointer ${categoryFilter === "All"
                          ? "bg-[#0f766e] text-white"
                          : "text-[#475569] hover:bg-[#f8fafc]"
                        }`}
                    >
                      All
                    </button>
                    {availableCategories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategoryFilter(cat)}
                        className={`px-2.5 py-1 rounded-[7px] text-xs font-semibold cursor-pointer ${categoryFilter === cat
                            ? "bg-[#0f766e] text-white"
                            : "text-[#475569] hover:bg-[#f8fafc]"
                          }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setCompareOpen(true)}
                  disabled={selectedIds.length === 0}
                  className="pk-btn border border-[#cbd5e1] bg-white hover:bg-[#f8fafc] text-[#0f172a] px-3.5 py-2 text-xs cursor-pointer disabled:opacity-50"
                >
                  Compare Side-by-Side ({selectedIds.length})
                </button>
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  disabled={selectedIds.length === 0}
                  className="pk-btn pk-btn-primary px-4 py-2 text-xs cursor-pointer disabled:opacity-50"
                >
                  Continue to Proposal Form →
                </button>
              </div>
            </div>

            {/* Policy Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {visiblePolicies.map((p) => {
                const selected = selectedIds.includes(p.id);
                const rules = p.eligibility_rules || {};
                const { conditionsApply, categoryLabel } = p.evalResult;
                const benefitLines = splitLines(p.benefits);
                const topBenefits = benefitLines.slice(0, 3);
                const extraCount = Math.max(0, benefitLines.length - 3);
                const monthly = Math.round(Number(p.premium || 0) / 12);

                return (
                  <div
                    key={p.id}
                    className={`pk-card pk-policy-card p-5 flex flex-col justify-between gap-4 bg-white ${selected ? "selected" : ""
                      }`}
                  >
                    <div className="space-y-3">
                      {/* Card Top Row */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-[#f0fdfa] border border-[#ccfbf1] text-[11px] font-semibold text-[#0f766e]">
                          {categoryLabel}
                        </span>
                        <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1e293b] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={() => toggleSelect(p.id)}
                            className="w-4 h-4 accent-[#0f766e] cursor-pointer"
                          />
                          <span>Select</span>
                        </label>
                      </div>

                      {/* Eligibility Pill + Title */}
                      <div className="space-y-1">
                        {conditionsApply ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#fef2f2] border border-[#fecaca] text-[11px] font-semibold text-[#b91c1c]">
                            ⓘ Eligible with Conditions
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#ecfdf5] border border-[#a7f3d0] text-[11px] font-semibold text-[#065f46]">
                            ✓ Eligible
                          </span>
                        )}
                        <h3 className="text-base font-bold text-[#0f172a] leading-snug">
                          {p.name}
                        </h3>
                        <p className="text-xs text-[#64748b]">
                          {p.company_name} • {formatEligibilitySummary(rules)}
                        </p>
                      </div>

                      {/* 2x2 Metrics Box */}
                      <div className="grid grid-cols-2 gap-3 bg-[#f8fafc] border border-[#f1f5f9] rounded-[10px] p-3 text-xs">
                        <div>
                          <div className="text-[11px] text-[#64748b]">Sum Insured</div>
                          <div className="font-bold text-[#0f172a] mt-0.5">
                            ₹{Number(p.coverage || 0).toLocaleString("en-IN")}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-[#64748b]">Premium</div>
                          <div className="font-bold text-[#0f766e] mt-0.5">
                            ₹{Number(p.premium || 0).toLocaleString("en-IN")}/yr
                          </div>
                          <div className="text-[10px] text-[#64748b]">
                            ₹{monthly.toLocaleString("en-IN")}/mo
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-[#64748b]">Term</div>
                          <div className="font-bold text-[#0f172a] mt-0.5">
                            {formatTerm(p.term_months)}
                          </div>
                        </div>
                        <div className="min-w-0">
                          <div className="text-[11px] text-[#64748b]">Brochure</div>
                          <div className="font-medium text-[#334155] truncate mt-0.5">
                            {formatBrochureName(p.brochure_path, p.uin)}
                          </div>
                        </div>
                      </div>

                      {/* Top 3 Benefits */}
                      <div className="space-y-1.5">
                        {topBenefits.map((b, i) => (
                          <div key={i} className="flex items-start gap-2 text-xs text-[#334155]">
                            <span className="text-[#059669] font-bold mt-0.5 shrink-0">✓</span>
                            <span>{b}</span>
                          </div>
                        ))}
                        {extraCount > 0 && (
                          <div className="text-xs font-semibold text-[#0f766e] pt-0.5">
                            +{extraCount} more benefits in View Full Details
                          </div>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setDetailPolicy(p)}
                      className="w-full pk-btn border border-[#cbd5e1] bg-white hover:bg-[#f8fafc] text-[#0f172a] py-2 text-xs cursor-pointer"
                    >
                      ⓘ View Full Details
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 2: Proposal Form & Documents */}
        {step === 2 && (
          <ProposalFormStep
            token={token}
            customer={customer}
            selectedPolicies={selectedPolicies}
            onBack={() => setStep(1)}
            onSaved={handleSaveProposalDraft}
          />
        )}

        {/* STEP 3: Account & Save Draft */}
        {step === 3 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            {/* Left Card: Proposal Saved as Draft! */}
            <div className="pk-card p-8 flex flex-col justify-center items-center text-center space-y-5">
              <div className="w-14 h-14 rounded-2xl bg-[#0f766e] text-white flex items-center justify-center shadow-md">
                <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m6.75 12l-3-3m0 0l-3 3m3-3v6m-1.5-15H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                </svg>
              </div>
              <div>
                <h2 className="text-xl font-bold text-[#0f172a]">Proposal Saved as Draft!</h2>
                <p className="text-xs text-[#64748b] mt-1">
                  Set your password to open your Customer Dashboard and complete payment.
                </p>
              </div>

              <div className="w-full rounded-[12px] border border-[#e2e8f0] bg-[#f8fafc] p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#64748b]">Applicant</span>
                  <span className="font-bold text-[#0f172a]">{customer?.name}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#64748b]">Application ID</span>
                  <span className="font-bold text-[#0f172a] font-mono">
                    {draftResult?.applicationIds?.map((id) => `APP-${id}`).join(", ") || "Draft"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#64748b]">Payment Cycle</span>
                  <span className="font-bold text-[#0f172a] capitalize">
                    {draftResult?.paymentFrequency || "Annual"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#64748b]">Payable Amount</span>
                  <span className="font-bold text-[#0f766e]">
                    ₹{Number(draftResult?.totalPayable || 0).toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#64748b]">Status</span>
                  <span className="px-2 py-0.5 rounded bg-[#475569] text-white text-[10px] font-bold">
                    Draft (Unpaid)
                  </span>
                </div>
              </div>
            </div>

            {/* Right Card: Generate Your Password */}
            <form onSubmit={handleSetPassword} className="pk-card p-8 space-y-4 flex flex-col justify-center">
              <div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#f0fdfa] border border-[#ccfbf1] text-[11px] font-semibold text-[#0f766e]">
                  🔑 Account Setup
                </span>
                <h2 className="text-xl font-bold text-[#0f172a] mt-2">Generate Your Password</h2>
                <p className="text-xs text-[#64748b] mt-1">
                  Your Gmail/Email is set as your default login username. Create a password to access your Customer Dashboard, track applications, and download policy certificates.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1e293b] mb-1">
                  Username (Default Gmail / Email)
                </label>
                <input
                  readOnly
                  className="pk-input w-full bg-[#f1f5f9] text-[#0f172a] font-medium"
                  value={customer?.email || ""}
                />
                <div className="text-[11px] text-[#64748b] mt-1">
                  Customer ID: <span className="font-mono text-[#db2777]">{customer?.user_code}</span> (you can sign in using either your Gmail/Email or Customer ID)
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1e293b] mb-1">Create Password *</label>
                <input
                  type="password"
                  className="pk-input w-full"
                  placeholder="Minimum 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1e293b] mb-1">Confirm Password *</label>
                <input
                  type="password"
                  className="pk-input w-full"
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>

              {authError && (
                <div className="bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] rounded-[9px] px-3 py-2 text-xs">
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full pk-btn pk-btn-primary py-3 text-sm font-bold cursor-pointer disabled:opacity-50"
              >
                {authLoading ? "Saving Password..." : "Save Password & Open Customer Dashboard →"}
              </button>
            </form>
          </div>
        )}

        {/* ACCOUNT FOUND — SIGN IN MODAL (Existing Customer) */}
        {signInModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pk-modal-backdrop">
            <form onSubmit={handleExistingSignIn} className="bg-white w-full max-w-md pk-modal overflow-y-auto p-5 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-base font-bold text-[#0f172a]">
                  Account Found — Sign In
                </h3>
                <button
                  type="button"
                  onClick={() => setSignInModalOpen(false)}
                  className="text-[#64748b] hover:text-[#0f172a] text-xl leading-none cursor-pointer"
                >
                  ×
                </button>
              </div>
              <p className="text-xs text-[#64748b]">
                Your mobile number is already registered with PolicyKart (<strong>{customer?.name} ({customer?.mobile})</strong>). Your application has been saved as a <strong>Draft</strong>. Sign in to view it in your Customer Dashboard and complete payment.
              </p>

              <div>
                <label className="block text-xs font-semibold text-[#1e293b] mb-1">
                  Email / Mobile / Customer ID
                </label>
                <input
                  readOnly
                  className="pk-input w-full bg-[#f8fafc] text-[#334155]"
                  value={customer?.email || customer?.mobile || customer?.user_code || ""}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1e293b] mb-1">Password *</label>
                <input
                  type="password"
                  className="pk-input w-full"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              {authError && (
                <div className="bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] rounded-[9px] px-3 py-2 text-xs">
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full pk-btn pk-btn-primary py-2.5 text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {authLoading ? "Signing In..." : "Sign In & Open Dashboard →"}
              </button>
            </form>
          </div>
        )}
      </main>

      {/* SIDE-BY-SIDE COMPARISON MODAL */}
      {compareOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pk-modal-backdrop">
          <div className="bg-white w-full max-w-[1380px] pk-modal flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#e2e8f0]">
              <div className="flex items-center gap-2 text-base font-bold text-[#0f172a]">
                <span className="text-[#0f766e]">◫</span>
                <span>Compare Recommended Policies Side-by-Side</span>
              </div>
              <button
                type="button"
                onClick={() => setCompareOpen(false)}
                className="text-[#64748b] hover:text-[#0f172a] text-xl leading-none cursor-pointer"
              >
                ×
              </button>
            </div>

            <div className="overflow-auto flex-1 p-3 sm:p-5">
              <div className="border border-[#e2e8f0] rounded-[12px] overflow-x-auto">
                <table
                  className="w-full table-fixed border-collapse text-left text-xs leading-relaxed"
                  style={{ minWidth: `${130 + comparePolicies.length * 250}px` }}
                >
                  <thead>
                    <tr className="bg-[#f0fdfa]">
                      <th className="sticky left-0 z-10 p-3 sm:p-3.5 border-b border-r border-[#e2e8f0] w-[130px] sm:w-[180px] text-[11px] font-bold uppercase tracking-wider text-[#475569] bg-[#f8fafc] align-top">
                        Feature
                      </th>
                      {comparePolicies.map((p) => (
                        <th
                          key={p.id}
                          className="p-3.5 border-b border-r last:border-r-0 border-[#e2e8f0] align-top"
                        >
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <span className="px-2 py-0.5 rounded bg-white border border-[#e2e8f0] text-[10px] font-bold text-[#334155]">
                              {p.company_code}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-[#d1fae5] text-[#065f46] text-[10px] font-bold uppercase">
                              {normalizeCategoryType(p.category_name)}
                            </span>
                          </div>
                          <div className="text-xs font-extrabold text-[#0f172a] uppercase leading-snug">
                            {p.name}
                          </div>
                          <div className="text-[11px] font-medium text-[#64748b] uppercase mt-0.5">
                            {p.company_name}
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e2e8f0]">
                    <tr>
                      <td className="sticky left-0 z-10 p-3.5 font-bold text-[#0f172a] bg-[#f8fafc] border-r border-[#e2e8f0] align-top">
                        Category &amp; Cover
                      </td>
                      {comparePolicies.map((p) => (
                        <td key={p.id} className="p-3.5 border-r last:border-r-0 border-[#e2e8f0] align-top">
                          <span className="inline-block px-2 py-0.5 rounded bg-[#d1fae5] text-[#065f46] text-[10px] font-semibold mb-1">
                            {normalizeCategoryType(p.category_name)}
                          </span>
                          <div className="text-[#475569]">
                            {p.product_details?.coverType || "Individual / Family Floater"}
                          </div>
                        </td>
                      ))}
                    </tr>

                    <tr>
                      <td className="sticky left-0 z-10 p-3.5 font-bold text-[#0f172a] bg-[#f8fafc] border-r border-[#e2e8f0] align-top">
                        IRDAI UIN
                      </td>
                      {comparePolicies.map((p) => (
                        <td key={p.id} className="p-3.5 border-r last:border-r-0 border-[#e2e8f0] font-mono text-[#db2777] align-top">
                          {p.uin}
                        </td>
                      ))}
                    </tr>

                    <tr>
                      <td className="sticky left-0 z-10 p-3.5 font-bold text-[#0f172a] bg-[#f8fafc] border-r border-[#e2e8f0] align-top">
                        Company CSR
                      </td>
                      {comparePolicies.map((p) => (
                        <td key={p.id} className="p-3.5 border-r last:border-r-0 border-[#e2e8f0] font-bold text-[#0f172a] align-top">
                          {p.product_details?.csr ||
                            p.product_details?.categoryExtras?.claimSettlementRatio ||
                            p.company_details?.claimSettlementRatio ||
                            "98.5%"}
                        </td>
                      ))}
                    </tr>

                    <tr>
                      <td className="sticky left-0 z-10 p-3.5 font-bold text-[#0f172a] bg-[#f8fafc] border-r border-[#e2e8f0] align-top">
                        Sum Insured
                      </td>
                      {comparePolicies.map((p) => (
                        <td key={p.id} className="p-3.5 border-r last:border-r-0 border-[#e2e8f0] font-bold text-[#0f172a] align-top">
                          ₹{Number(p.coverage || 0).toLocaleString("en-IN")}
                        </td>
                      ))}
                    </tr>

                    <tr>
                      <td className="sticky left-0 z-10 p-3.5 font-bold text-[#0f172a] bg-[#f8fafc] border-r border-[#e2e8f0] align-top">
                        Annual Premium
                      </td>
                      {comparePolicies.map((p) => (
                        <td key={p.id} className="p-3.5 border-r last:border-r-0 border-[#e2e8f0] align-top">
                          <div className="font-bold text-[#0f766e]">
                            ₹{Number(p.premium || 0).toLocaleString("en-IN")}
                          </div>
                          <div className="text-[11px] text-[#64748b]">
                            ₹{Math.round(Number(p.premium || 0) / 12).toLocaleString("en-IN")}/mo
                          </div>
                        </td>
                      ))}
                    </tr>

                    <tr>
                      <td className="sticky left-0 z-10 p-3.5 font-bold text-[#0f172a] bg-[#f8fafc] border-r border-[#e2e8f0] align-top">
                        Policy Term &amp; Payment
                      </td>
                      {comparePolicies.map((p) => (
                        <td key={p.id} className="p-3.5 border-r last:border-r-0 border-[#e2e8f0] align-top">
                          <div className="font-bold text-[#0f172a]">{formatTerm(p.term_months)}</div>
                          <div className="text-[#475569] mt-0.5">
                            {p.product_details?.paymentFrequency || "Yearly"} • GST{" "}
                            {p.product_details?.gstPercent ?? 18}%
                          </div>
                        </td>
                      ))}
                    </tr>

                    <tr>
                      <td className="sticky left-0 z-10 p-3.5 font-bold text-[#0f172a] bg-[#f8fafc] border-r border-[#e2e8f0] align-top">
                        Free-Look Period
                      </td>
                      {comparePolicies.map((p) => (
                        <td key={p.id} className="p-3.5 border-r last:border-r-0 border-[#e2e8f0] align-top">
                          {p.free_look_days || 15} Days
                        </td>
                      ))}
                    </tr>

                    <tr>
                      <td className="sticky left-0 z-10 p-3.5 font-bold text-[#0f172a] bg-[#f8fafc] border-r border-[#e2e8f0] align-top">
                        Co-Pay / Sub-Limits
                      </td>
                      {comparePolicies.map((p) => (
                        <td key={p.id} className="p-3.5 border-r last:border-r-0 border-[#e2e8f0] text-[#334155] align-top">
                          {p.product_details?.copayText ||
                            (p.product_details?.copay === 0 ? "0% Co-pay" : "As per policy schedule")}
                        </td>
                      ))}
                    </tr>

                    <tr>
                      <td className="sticky left-0 z-10 p-3.5 font-bold text-[#0f172a] bg-[#f8fafc] border-r border-[#e2e8f0] align-top">
                        Eligibility Rules
                      </td>
                      {comparePolicies.map((p) => (
                        <td key={p.id} className="p-3.5 border-r last:border-r-0 border-[#e2e8f0] text-[#334155] align-top">
                          {formatEligibilitySummary(p.eligibility_rules)}
                        </td>
                      ))}
                    </tr>

                    <tr>
                      <td className="sticky left-0 z-10 p-3.5 font-bold text-[#0f172a] bg-[#f8fafc] border-r border-[#e2e8f0] align-top">
                        Key Benefits
                      </td>
                      {comparePolicies.map((p) => (
                        <td key={p.id} className="p-3.5 border-r last:border-r-0 border-[#e2e8f0] align-top">
                          <ul className="space-y-1.5 text-[#334155]">
                            {splitLines(p.benefits).map((b, idx) => (
                              <li key={idx} className="flex items-start gap-1.5">
                                <span className="text-[#0f766e] font-bold shrink-0">•</span>
                                <span>{b}</span>
                              </li>
                            ))}
                          </ul>
                        </td>
                      ))}
                    </tr>

                    <tr>
                      <td className="sticky left-0 z-10 p-3.5 font-bold text-[#0f172a] bg-[#f8fafc] border-r border-[#e2e8f0] align-top">
                        Exclusions &amp; Waiting
                      </td>
                      {comparePolicies.map((p) => (
                        <td key={p.id} className="p-3.5 border-r last:border-r-0 border-[#e2e8f0] align-top">
                          <ul className="space-y-1.5 text-[#475569]">
                            {splitLines(p.exclusions).map((ex, idx) => (
                              <li key={idx} className="flex items-start gap-1.5">
                                <span className="text-[#dc2626] font-bold shrink-0">•</span>
                                <span>{ex}</span>
                              </li>
                            ))}
                          </ul>
                        </td>
                      ))}
                    </tr>

                    <tr>
                      <td className="sticky left-0 z-10 p-3.5 font-bold text-[#0f172a] bg-[#f8fafc] border-r border-[#e2e8f0] align-top">
                        Terms &amp; Revival
                      </td>
                      {comparePolicies.map((p) => (
                        <td key={p.id} className="p-3.5 border-r last:border-r-0 border-[#e2e8f0] align-top text-[#334155]">
                          {p.terms}
                        </td>
                      ))}
                    </tr>

                    <tr>
                      <td className="sticky left-0 z-10 p-3.5 font-bold text-[#0f172a] bg-[#f8fafc] border-r border-[#e2e8f0] align-top">
                        Claim Process
                      </td>
                      {comparePolicies.map((p) => (
                        <td key={p.id} className="p-3.5 border-r last:border-r-0 border-[#e2e8f0] align-top text-[#334155]">
                          {p.product_details?.claimProcess ||
                            "Cashless at network hospitals or reimbursement within 7–15 working days."}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 px-4 sm:px-6 py-3.5 border-t border-[#e2e8f0] bg-[#f8fafc]">
              <button
                type="button"
                onClick={() => setCompareOpen(false)}
                className="pk-btn border border-[#cbd5e1] bg-white hover:bg-[#f1f5f9] text-[#334155] px-4 py-2 text-xs cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={() => {
                  setCompareOpen(false);
                  setStep(2);
                }}
                className="pk-btn pk-btn-primary px-5 py-2 text-xs cursor-pointer disabled:opacity-50"
              >
                Proceed with Selected Policies
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VIEW FULL DETAILS MODAL */}
      {detailPolicy && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pk-modal-backdrop">
          <div className="bg-white w-full max-w-3xl pk-modal flex flex-col overflow-hidden">
            <div className="flex items-start justify-between px-6 py-4 border-b border-[#e2e8f0] bg-[#f8fafc]">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-[#f0fdfa] border border-[#ccfbf1] text-[10px] font-bold text-[#0f766e]">
                    {normalizeCategoryType(detailPolicy.category_name)}
                  </span>
                  <span className="text-xs font-mono text-[#db2777]">{detailPolicy.uin}</span>
                </div>
                <h3 className="text-lg font-bold text-[#0f172a] mt-1">{detailPolicy.name}</h3>
                <p className="text-xs text-[#64748b]">
                  {detailPolicy.company_name} • CSR{" "}
                  {detailPolicy.product_details?.csr || "98.5%"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailPolicy(null)}
                className="text-[#64748b] hover:text-[#0f172a] text-xl leading-none cursor-pointer"
              >
                ×
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#f8fafc] border border-[#e2e8f0] rounded-[10px] p-3.5">
                <div>
                  <div className="text-[#64748b]">Sum Insured</div>
                  <div className="font-bold text-[#0f172a] text-sm">
                    ₹{Number(detailPolicy.coverage || 0).toLocaleString("en-IN")}
                  </div>
                </div>
                <div>
                  <div className="text-[#64748b]">Annual Premium</div>
                  <div className="font-bold text-[#0f766e] text-sm">
                    ₹{Number(detailPolicy.premium || 0).toLocaleString("en-IN")}/yr
                  </div>
                </div>
                <div>
                  <div className="text-[#64748b]">Free-Look Period</div>
                  <div className="font-bold text-[#0f172a] text-sm">
                    {detailPolicy.free_look_days || 15} Days
                  </div>
                </div>
                <div>
                  <div className="text-[#64748b]">Co-Pay</div>
                  <div className="font-bold text-[#0f172a] text-sm">
                    {detailPolicy.product_details?.copayText || "0% Co-pay"}
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-[#0f172a] text-sm mb-2">Key Benefits</h4>
                <ul className="space-y-1.5 text-[#334155]">
                  {splitLines(detailPolicy.benefits).map((b, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-[#059669] font-bold">✓</span>
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h4 className="font-bold text-[#0f172a] text-sm mb-2">Exclusions &amp; Waiting Periods</h4>
                <ul className="space-y-1.5 text-[#475569]">
                  {splitLines(detailPolicy.exclusions).map((ex, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-[#dc2626] font-bold">•</span>
                      <span>{ex}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="border border-[#e2e8f0] rounded-[10px] p-3.5">
                  <div className="font-bold text-[#0f172a] mb-1">Terms &amp; Revival</div>
                  <p className="text-[#475569]">{detailPolicy.terms}</p>
                </div>
                <div className="border border-[#e2e8f0] rounded-[10px] p-3.5">
                  <div className="font-bold text-[#0f172a] mb-1">Claim Process</div>
                  <p className="text-[#475569]">
                    {detailPolicy.product_details?.claimProcess ||
                      "Cashless pre-authorization at network hospitals or online reimbursement."}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 px-4 sm:px-6 py-3.5 border-t border-[#e2e8f0] bg-[#f8fafc]">
              <button
                type="button"
                onClick={() => setDetailPolicy(null)}
                className="pk-btn border border-[#cbd5e1] bg-white text-[#334155] px-4 py-2 text-xs cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!selectedIds.includes(detailPolicy.id)) {
                    toggleSelect(detailPolicy.id);
                  }
                  setDetailPolicy(null);
                }}
                className="pk-btn pk-btn-primary px-4 py-2 text-xs cursor-pointer"
              >
                {selectedIds.includes(detailPolicy.id) ? "Selected ✓" : "Select This Policy"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
