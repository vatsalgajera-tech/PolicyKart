"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { evaluatePolicyEligibility, getPlatformCategoryLabels } from "@/lib/eligibility";
import SendPolicyEmailModal from "@/components/ui/SendPolicyEmailModal";

function getDefaultExpiryDate(daysAhead = 7) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

function formatDateOnly(val) {
  if (!val) return "";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

function buildDefaultMessage(customer) {
  if (!customer) return "";
  const types = Array.isArray(customer.requirements?.types)
    ? customer.requirements.types
    : [];
  const typesLabel = types.length > 0 ? types.join(", ") : "insurance";
  return `Hey ${customer.name}, here are the policies you should consider based on your ${typesLabel} insurance needs. Compare & apply securely via PolicyKart:`;
}

function ControlPanelContent() {
  const searchParams = useSearchParams();
  const queryCustomerId = searchParams.get("customerId");

  const [customers, setCustomers] = useState([]);
  const [policies, setPolicies] = useState([]);
  const [dbCategories, setDbCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [customerId, setCustomerId] = useState("");
  const [companyFilter, setCompanyFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [policySearch, setPolicySearch] = useState("");
  const [selectedPolicies, setSelectedPolicies] = useState([]);
  const [expiryDate, setExpiryDate] = useState(() => getDefaultExpiryDate(7));
  const [message, setMessage] = useState("");
  const [showFilteredOut, setShowFilteredOut] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [generatedLink, setGeneratedLink] = useState(null);
  const [copiedKey, setCopiedKey] = useState("");
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [emailedTo, setEmailedTo] = useState("");

  async function loadData(preserveSelection = true) {
    try {
      const res = await fetch("/api/v1/agent/links");
      const d = await res.json();
      const loadedCustomers = Array.isArray(d.customers) ? d.customers : [];
      const loadedPolicies = Array.isArray(d.policies) ? d.policies : [];

      setCustomers(loadedCustomers);
      setPolicies(loadedPolicies);
      if (Array.isArray(d.categories)) setDbCategories(d.categories);

      if (!preserveSelection || !customerId) {
        const target =
          (queryCustomerId &&
            loadedCustomers.find((c) => String(c.id) === String(queryCustomerId))) ||
          loadedCustomers[0];
        if (target) {
          setCustomerId(String(target.id));
          setMessage(buildDefaultMessage(target));
          const eligIds = loadedPolicies
            .filter((p) => evaluatePolicyEligibility(p, target).eligible)
            .map((p) => p.id);
          setSelectedPolicies(eligIds);
        }
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/v1/agent/links")
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        const loadedCustomers = Array.isArray(d.customers) ? d.customers : [];
        const loadedPolicies = Array.isArray(d.policies) ? d.policies : [];

        setCustomers(loadedCustomers);
        setPolicies(loadedPolicies);
        if (Array.isArray(d.categories)) setDbCategories(d.categories);

        const target =
          (queryCustomerId &&
            loadedCustomers.find((c) => String(c.id) === String(queryCustomerId))) ||
          loadedCustomers[0];
        if (target) {
          setCustomerId(String(target.id));
          setMessage(buildDefaultMessage(target));
          const eligIds = loadedPolicies
            .filter((p) => evaluatePolicyEligibility(p, target).eligible)
            .map((p) => p.id);
          setSelectedPolicies(eligIds);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [queryCustomerId]);

  const selectedCustomer = useMemo(
    () => customers.find((c) => String(c.id) === String(customerId)) || null,
    [customers, customerId]
  );

  // Evaluate all approved policies against the selected customer's requirements & eligibility rules
  const evaluatedPolicies = useMemo(() => {
    if (!selectedCustomer) return [];
    return policies.map((p) => ({
      ...p,
      evalResult: evaluatePolicyEligibility(p, selectedCustomer),
    }));
  }, [policies, selectedCustomer]);

  const allEligiblePolicies = useMemo(
    () => evaluatedPolicies.filter((p) => p.evalResult.eligible),
    [evaluatedPolicies]
  );

  const filteredOutPolicies = useMemo(
    () => evaluatedPolicies.filter((p) => !p.evalResult.eligible),
    [evaluatedPolicies]
  );

  // Approved companies present in eligible policies (or all policies)
  const approvedCompanies = useMemo(() => {
    const map = new Map();
    for (const p of policies) {
      if (!map.has(p.company_id)) {
        map.set(p.company_id, p.company_name);
      }
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id: String(id), name }));
  }, [policies]);

  const categoryOptions = useMemo(
    () => getPlatformCategoryLabels(dbCategories),
    [dbCategories]
  );

  // Apply company filter + category filter + search bar on eligible policies
  const visibleEligiblePolicies = useMemo(() => {
    const q = policySearch.trim().toLowerCase();
    return allEligiblePolicies.filter((p) => {
      if (companyFilter !== "all" && String(p.company_id) !== companyFilter) {
        return false;
      }
      if (
        categoryFilter !== "all" &&
        p.evalResult.categoryLabel?.toLowerCase() !== categoryFilter.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      return (
        p.name?.toLowerCase().includes(q) ||
        p.uin?.toLowerCase().includes(q) ||
        p.company_name?.toLowerCase().includes(q) ||
        p.company_code?.toLowerCase().includes(q) ||
        p.evalResult.categoryLabel?.toLowerCase().includes(q)
      );
    });
  }, [allEligiblePolicies, companyFilter, categoryFilter, policySearch]);

  function handleCustomerChange(newId) {
    setCustomerId(newId);
    const c = customers.find((x) => String(x.id) === String(newId));
    if (c) {
      setMessage(buildDefaultMessage(c));
      const eligIds = policies
        .filter((p) => evaluatePolicyEligibility(p, c).eligible)
        .map((p) => p.id);
      setSelectedPolicies(eligIds);
    } else {
      setSelectedPolicies([]);
    }
    setCompanyFilter("all");
    setCategoryFilter("all");
    setPolicySearch("");
    setShowFilteredOut(false);
    setGeneratedLink(null);
    setEmailedTo("");
    setError("");
  }

  function togglePolicy(id) {
    setSelectedPolicies((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  async function handleGenerate(e) {
    e.preventDefault();
    setError("");
    if (!customerId || selectedPolicies.length === 0) {
      setError("Select a customer and at least one eligible policy.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/v1/agent/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: Number(customerId),
          policyIds: selectedPolicies,
          message,
          expiresAt: expiryDate,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Failed to generate link.");
        return;
      }
      setGeneratedLink({
        ...data.link,
        customer: selectedCustomer,
        message,
      });
      setEmailedTo("");
      await loadData(true);
    } finally {
      setSaving(false);
    }
  }

  function getLinkUrl(token) {
    if (typeof window === "undefined") return `/link/${token}`;
    return `${window.location.origin}/link/${token}`;
  }

  function copyText(text, key) {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(""), 2000);
  }

  const custReq = selectedCustomer?.requirements || {};
  const custTypes = Array.isArray(custReq.types) ? custReq.types : [];

  return (
    <div className="max-w-[1560px] mx-auto space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#0f172a]">Shareable Policy Links</h1>
        <p className="text-xs text-[#64748b] mt-0.5">
          Auto-filter eligible policies by customer requirements and generate short unique links.
        </p>
      </div>

      {/* Stacked Layout: 1. Link Generation, 2. Link History below */}
      <div className="space-y-6">
        {/* SECTION 1: Link Generation */}
        <form onSubmit={handleGenerate} className="pk-card p-5 sm:p-6 space-y-5">
          <h2 className="text-base font-bold text-[#0f172a]">
            1. Select Customer &amp; Auto-Filtered Eligible Policies
          </h2>

          {/* 4 Inputs in One Row: Customer, Expiry Date, Search, Company + Reset */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end bg-[#f8fafc] border border-[#e2e8f0] rounded-[11px] p-3">
            <div className="lg:col-span-3">
              <label className="block text-xs font-semibold text-[#1e293b] mb-1">
                Select Customer
              </label>
              <select
                className="pk-input w-full bg-white text-xs"
                value={customerId}
                onChange={(e) => handleCustomerChange(e.target.value)}
                required
              >
                {customers.length === 0 ? (
                  <option value="">No customers added yet</option>
                ) : (
                  customers.map((c) => {
                    const r = c.requirements || {};
                    const t = Array.isArray(r.types) && r.types.length > 0 ? r.types.join(", ") : "All";
                    return (
                      <option key={c.id} value={c.id}>
                        {c.name} ({t})
                      </option>
                    );
                  })
                )}
              </select>
            </div>

            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold text-[#1e293b] mb-1">
                Link Expiry Date
              </label>
              <input
                type="date"
                className="pk-input w-full bg-white text-xs"
                min={formatDateOnly(new Date())}
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                required
              />
            </div>

            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold text-[#1e293b] mb-1">
                Search Policies
              </label>
              <div className="relative">
                <svg
                  className="w-4 h-4 text-[#64748b] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
                  />
                </svg>
                <input
                  type="text"
                  className="pk-input w-full bg-white text-xs !pl-9"
                  placeholder="Search policy, UIN..."
                  value={policySearch}
                  onChange={(e) => setPolicySearch(e.target.value)}
                />
              </div>
            </div>

            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold text-[#1e293b] mb-1">
                Category
              </label>
              <select
                className="pk-input w-full bg-white text-xs"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="all">All Categories</option>
                {categoryOptions.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-3">
              <label className="block text-xs font-semibold text-[#1e293b] mb-1">
                Company
              </label>
              <div className="flex items-center gap-2">
                <select
                  className="pk-input flex-1 min-w-0 bg-white text-xs"
                  value={companyFilter}
                  onChange={(e) => setCompanyFilter(e.target.value)}
                >
                  <option value="all">All Companies ({approvedCompanies.length})</option>
                  {approvedCompanies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    setCompanyFilter("all");
                    setCategoryFilter("all");
                    setPolicySearch("");
                  }}
                  className="pk-btn border border-[#cbd5e1] bg-white hover:bg-[#f1f5f9] text-[#475569] text-xs px-3 py-2 shrink-0 cursor-pointer"
                >
                  Reset
                </button>
              </div>
            </div>
          </div>

          {/* Summary & Select All / Clear */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-[#475569]">
              {selectedCustomer ? (
                <>
                  Showing <strong className="text-[#0f172a]">{visibleEligiblePolicies.length}</strong>{" "}
                  eligible {visibleEligiblePolicies.length === 1 ? "policy" : "policies"} for{" "}
                  <strong className="text-[#0f172a]">{selectedCustomer.name}</strong>
                  {custTypes.length > 0 ? (
                    <span className="text-[#64748b]"> ({custTypes.join(", ")})</span>
                  ) : null}
                </>
              ) : (
                "Select a customer to view eligible policies."
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedPolicies(visibleEligiblePolicies.map((p) => p.id))}
                className="px-2.5 py-1 rounded-[7px] border border-[#cbd5e1] bg-white hover:bg-[#f8fafc] text-xs font-medium text-[#1e293b] cursor-pointer"
              >
                Select All
              </button>
              <button
                type="button"
                onClick={() => setSelectedPolicies([])}
                className="px-2.5 py-1 rounded-[7px] border border-[#cbd5e1] bg-white hover:bg-[#f8fafc] text-xs font-medium text-[#64748b] cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>

          {/* Eligible Policies Grid (3 per row, scrollable) */}
          {loading ? (
            <div className="text-xs text-[#64748b] py-6 text-center">
              Loading approved policies...
            </div>
          ) : visibleEligiblePolicies.length === 0 ? (
            <div className="text-xs text-[#64748b] bg-[#f8fafc] border border-[#e2e8f0] rounded-[10px] p-5 text-center">
              No eligible policies match the current customer requirements or search filter.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[360px] overflow-y-auto pr-1">
              {visibleEligiblePolicies.map((p) => {
                const checked = selectedPolicies.includes(p.id);
                const rules = p.eligibility_rules || {};
                const { conditionsApply, categoryLabel } = p.evalResult;
                const ageText =
                  rules.minAge != null || rules.maxAge != null
                    ? `Age ${rules.minAge ?? 18}–${rules.maxAge ?? 65}`
                    : rules.vehicleAgeMaxYears
                    ? `Vehicle ≤ ${rules.vehicleAgeMaxYears} yrs`
                    : "All ages";

                return (
                  <label
                    key={p.id}
                    className={`rounded-[11px] border p-3.5 cursor-pointer transition flex flex-col justify-between gap-2.5 ${
                      checked
                        ? "border-[#0f766e] bg-[#f0fdfa]/50 ring-2 ring-[#0f766e]/15"
                        : "border-[#e2e8f0] bg-white hover:border-[#cbd5e1]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => togglePolicy(p.id)}
                          className="mt-0.5 w-4 h-4 accent-[#0f766e] shrink-0 cursor-pointer"
                        />
                        <span className="text-sm font-bold text-[#0f172a] leading-snug line-clamp-2">
                          {p.name}
                        </span>
                      </div>
                      <div className="text-xs font-extrabold text-[#0f766e] shrink-0 whitespace-nowrap">
                        ₹{Number(p.premium || 0).toLocaleString("en-IN")}/yr
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-1.5 pl-6">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-md bg-[#f1f5f9] border border-[#e2e8f0] text-[10px] font-semibold text-[#334155]">
                          {categoryLabel}
                        </span>
                        {conditionsApply ? (
                          <span className="px-2 py-0.5 rounded-md bg-[#fef3c7] border border-[#fde68a] text-[10px] font-semibold text-[#92400e]">
                            Conditions Apply
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-md bg-[#d1fae5] border border-[#a7f3d0] text-[10px] font-semibold text-[#065f46]">
                            Eligible
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-[11px] text-[#64748b] pl-6 truncate">
                      {p.company_code || p.company_name} • Cover ₹
                      {Number(p.coverage || 0).toLocaleString("en-IN")} • {ageText}
                    </div>
                  </label>
                );
              })}
            </div>
          )}

          {/* Collapsible Filtered Out by Eligibility */}
          {filteredOutPolicies.length > 0 && (
            <div className="border-t border-[#f1f5f9] pt-2">
              <button
                type="button"
                onClick={() => setShowFilteredOut((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748b] hover:text-[#0f172a] cursor-pointer"
              >
                <span>{showFilteredOut ? "▾" : "▸"}</span>
                <span>Filtered out by eligibility ({filteredOutPolicies.length})</span>
              </button>

              {showFilteredOut && (
                <div className="mt-2.5 space-y-2 max-h-56 overflow-y-auto pr-1">
                  {filteredOutPolicies.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-[9px] border border-[#e2e8f0] bg-[#f8fafc] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-[#334155]">{p.name}</span>
                        <span className="text-[#64748b] ml-1.5">
                          ({p.company_code || p.company_name} • {p.evalResult.categoryLabel})
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {p.evalResult.reasons.map((reason, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded bg-[#fee2e2] text-[#991b1b] text-[10px] font-medium"
                          >
                            {reason}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 2. Personalized Message Template */}
          <div className="space-y-2 pt-1">
            <h3 className="text-sm font-bold text-[#0f172a]">
              2. Personalized Message Template
            </h3>
            <input
              type="text"
              className="pk-input w-full text-sm"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Message shown to the customer on the policy link page..."
            />
          </div>

          {error && (
            <div className="bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] rounded-[9px] px-3 py-2 text-xs">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={saving || !customerId || selectedPolicies.length === 0}
            className="w-full pk-btn pk-btn-primary py-3 text-sm font-bold cursor-pointer disabled:opacity-50"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z"
              />
            </svg>
            <span>
              {saving
                ? "Generating Link..."
                : `Generate Unique Policy Link (${selectedPolicies.length} selected)`}
            </span>
          </button>

          {/* Unique Link Generated Success Box */}
          {generatedLink && (
            <div className="rounded-[12px] bg-[#ecfdf5] border border-[#a7f3d0] p-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-[#065f46]">
                <svg className="w-4 h-4 text-[#059669]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>Unique Link Generated!</span>
              </div>

              <div className="flex items-center gap-2">
                <input
                  readOnly
                  value={getLinkUrl(generatedLink.token)}
                  className="pk-input flex-1 bg-white text-xs font-mono text-[#0f172a]"
                />
                <button
                  type="button"
                  onClick={() => copyText(getLinkUrl(generatedLink.token), "generated")}
                  className="pk-btn pk-btn-sm border border-[#cbd5e1] bg-white hover:bg-[#f8fafc] text-[#0f172a] px-3 py-2 cursor-pointer"
                >
                  {copiedKey === "generated" ? "Copied!" : "Copy Link"}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={`/link/${generatedLink.token}`}
                  target="_blank"
                  rel="noreferrer"
                  className="pk-btn pk-btn-sm bg-[#0f172a] hover:bg-[#1e293b] text-white px-3 py-1.5"
                >
                  Preview Customer View
                </a>
                <button
                  type="button"
                  onClick={() => setEmailModalOpen(true)}
                  className="pk-btn pk-btn-sm pk-btn-primary px-3 py-1.5 cursor-pointer"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"
                    />
                  </svg>
                  <span>Send via Email</span>
                </button>
              </div>
              {emailedTo && (
                <div className="text-xs font-medium text-[#065f46]">
                  Policy link email sent to <span className="font-semibold">{emailedTo}</span>.
                </div>
              )}
            </div>
          )}
        </form>
      </div>

      {emailModalOpen && generatedLink && (
        <SendPolicyEmailModal
          key={generatedLink.token}
          open={emailModalOpen}
          link={generatedLink}
          onClose={() => setEmailModalOpen(false)}
          onSent={(recipient) => setEmailedTo(recipient)}
        />
      )}
    </div>
  );
}

export default function AgentControlPanelPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-[1560px] mx-auto py-10 text-center text-sm text-[#64748b]">
          Loading Control Panel...
        </div>
      }
    >
      <ControlPanelContent />
    </Suspense>
  );
}
