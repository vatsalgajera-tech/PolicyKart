"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Footer from "@/components/layout/Footer";

export default function CompanyRegisterPage() {
  const router = useRouter();
  const [categories, setCategories] = useState(["Life", "Health", "Vehicle"]);
  const [types, setTypes] = useState(["Life", "Health"]);

  const [legalName, setLegalName] = useState("");
  const [name, setName] = useState("");
  const [shortCode, setShortCode] = useState("");
  const [website, setWebsite] = useState("");
  const [description, setDescription] = useState("");

  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [tollFree, setTollFree] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [sigName, setSigName] = useState("");
  const [sigDesig, setSigDesig] = useState("");
  const [sigEmail, setSigEmail] = useState("");
  const [sigMobile, setSigMobile] = useState("");

  const [regAddr1, setRegAddr1] = useState("");
  const [city, setCity] = useState("");
  const [regState, setRegState] = useState("");
  const [regPin, setRegPin] = useState("");

  const [irdaiRegNo, setIrdaiRegNo] = useState("");
  const [cin, setCin] = useState("");
  const [pan, setPan] = useState("");
  const [gst, setGst] = useState("");
  const [incorpDate, setIncorpDate] = useState("");

  const [irdaiCert, setIrdaiCert] = useState(null);
  const [incorpCert, setIncorpCert] = useState(null);
  const [panGstCert, setPanGstCert] = useState(null);
  const [authLetter, setAuthLetter] = useState(null);

  const [consent, setConsent] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/v1/public/company-register")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.categories) && d.categories.length > 0) {
          setCategories(d.categories.map((c) => c.name.replace(" Insurance", "")));
        }
      })
      .catch(() => {});
  }, []);

  function toggleType(t) {
    setTypes((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  }

  function handleAutofill() {
    const rand = Math.floor(100 + Math.random() * 900);
    setLegalName(`Suraksha General Insurance Ltd. (${rand})`);
    setName(`Suraksha Insurance ${rand}`);
    setShortCode(`SGI${rand}`);
    setWebsite("https://suraksha.example.com");
    setDescription("IRDAI-licensed insurer offering Life, Health, and Vehicle protection.");
    setTypes(["Life", "Health", "Vehicle"]);
    setEmail(`partners${rand}@suraksha.example.com`);
    setMobile(`98${Math.floor(10000000 + Math.random() * 89999999)}`);
    setTollFree("1800-209-1234");
    setPassword("Company@123");
    setConfirmPassword("Company@123");
    setSigName("Rajeev Verma");
    setSigDesig("Chief Compliance Officer");
    setSigEmail(`rajeev${rand}@suraksha.example.com`);
    setSigMobile("9820011223");
    setRegAddr1("12th Floor, One BKC, Bandra Kurla Complex");
    setCity("Mumbai");
    setRegState("Maharashtra");
    setRegPin("400051");
    setIrdaiRegNo(`IRDAI-${rand}`);
    setCin(`U66010MH2008PLC${rand}123`);
    setPan(`AAACS${rand}1A`);
    setGst(`27AAACS${rand}1A1Z5`);
    setIncorpDate("2008-04-15");
    setConsent(true);
    setError("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (types.length === 0) {
      setError("Please select at least one insurance category.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Password and Confirm Password do not match.");
      return;
    }
    if (cin.length !== 21) {
      setError("CIN must be exactly 21 characters.");
      return;
    }
    if (pan.length !== 10) {
      setError("PAN must be exactly 10 characters.");
      return;
    }
    if (gst.length !== 15) {
      setError("GSTIN must be exactly 15 characters.");
      return;
    }
    if (!consent) {
      setError("Please accept the Terms, Conditions & Declaration before submitting.");
      return;
    }

    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("legalName", legalName);
      fd.append("name", name);
      fd.append("shortCode", shortCode);
      fd.append("website", website);
      fd.append("description", description);
      fd.append("types", JSON.stringify(types));
      fd.append("email", email);
      fd.append("mobile", mobile);
      fd.append("tollFree", tollFree);
      fd.append("password", password);
      fd.append("sigName", sigName);
      fd.append("sigDesig", sigDesig);
      fd.append("sigEmail", sigEmail);
      fd.append("sigMobile", sigMobile);
      fd.append("regAddr1", regAddr1);
      fd.append("city", city);
      fd.append("regState", regState);
      fd.append("regPin", regPin);
      fd.append("irdaiRegNo", irdaiRegNo);
      fd.append("cin", cin);
      fd.append("pan", pan);
      fd.append("gst", gst);
      fd.append("incorpDate", incorpDate);
      if (irdaiCert) fd.append("irdaiCert", irdaiCert);
      if (incorpCert) fd.append("incorpCert", incorpCert);
      if (panGstCert) fd.append("panGstCert", panGstCert);
      if (authLetter) fd.append("authLetter", authLetter);

      const res = await fetch("/api/v1/public/company-register", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || "Registration failed.");
        return;
      }

      setSuccess("Company registration submitted! Status: Pending Admin Verification.");
      setTimeout(() => router.push("/login"), 1800);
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
        <div className="w-full max-w-[1040px] pk-card p-5 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-6">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#0f172a]">
                Insurance Company Onboarding &amp; Registration
              </h1>
              <p className="text-xs sm:text-sm text-[#64748b] mt-1">
                Complete statutory, IRDAI, legal, and compliance details. New companies start as Pending until verified by Admin.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] rounded-full px-3 py-1 text-xs font-semibold w-fit shrink-0">
              Admin Verification Required
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* 1. BASIC DETAILS */}
            <section className="space-y-3">
              <p className="text-[0.68rem] font-bold uppercase tracking-[0.08em] text-[#64748b]">
                1. BASIC DETAILS
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Company Legal Name *</label>
                  <input className="pk-input w-full" value={legalName} onChange={(e) => setLegalName(e.target.value)} required />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Brand / Display Name</label>
                  <input className="pk-input w-full" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Short Code *</label>
                  <input className="pk-input w-full" placeholder="e.g. LIC, HDFC" value={shortCode} onChange={(e) => setShortCode(e.target.value.toUpperCase())} required />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Company Website</label>
                  <input type="url" className="pk-input w-full" placeholder="https://..." value={website} onChange={(e) => setWebsite(e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Insurance Categories *</label>
                  <div className="flex flex-wrap gap-3 pt-1.5">
                    {categories.map((c) => (
                      <label key={c} className="inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer">
                        <input type="checkbox" checked={types.includes(c)} onChange={() => toggleType(c)} className="accent-[#0f766e]" />
                        <span>{c}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">About the Company</label>
                <textarea rows={2} className="pk-input w-full" value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
            </section>

            {/* 2. CONTACT & LOGIN */}
            <section className="space-y-3">
              <p className="text-[0.68rem] font-bold uppercase tracking-[0.08em] text-[#64748b]">
                2. CONTACT &amp; LOGIN CREDENTIALS
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Official Email *</label>
                  <input type="email" className="pk-input w-full" value={email} onChange={(e) => setEmail(e.target.value)} required />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Mobile Number *</label>
                  <input className="pk-input w-full" value={mobile} onChange={(e) => setMobile(e.target.value)} required />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Customer Care Number</label>
                  <input className="pk-input w-full" value={tollFree} onChange={(e) => setTollFree(e.target.value)} />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Password *</label>
                  <input type="password" className="pk-input w-full" value={password} onChange={(e) => setPassword(e.target.value)} required />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Confirm Password *</label>
                  <input type="password" className="pk-input w-full" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
                </div>
              </div>
            </section>

            {/* 3. AUTHORISED PERSON */}
            <section className="space-y-3">
              <p className="text-[0.68rem] font-bold uppercase tracking-[0.08em] text-[#64748b]">
                3. AUTHORISED PERSON
              </p>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Full Name *</label>
                  <input className="pk-input w-full" value={sigName} onChange={(e) => setSigName(e.target.value)} required />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Designation *</label>
                  <input className="pk-input w-full" value={sigDesig} onChange={(e) => setSigDesig(e.target.value)} required />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Email *</label>
                  <input type="email" className="pk-input w-full" value={sigEmail} onChange={(e) => setSigEmail(e.target.value)} required />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Mobile *</label>
                  <input className="pk-input w-full" value={sigMobile} onChange={(e) => setSigMobile(e.target.value)} required />
                </div>
              </div>
            </section>

            {/* 4. ADDRESS */}
            <section className="space-y-3">
              <p className="text-[0.68rem] font-bold uppercase tracking-[0.08em] text-[#64748b]">
                4. REGISTERED OFFICE ADDRESS
              </p>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="md:col-span-4">
                  <label className="block text-xs font-semibold mb-1">Registered Office Address *</label>
                  <input className="pk-input w-full" value={regAddr1} onChange={(e) => setRegAddr1(e.target.value)} required />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">City *</label>
                  <input className="pk-input w-full" value={city} onChange={(e) => setCity(e.target.value)} required />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">State *</label>
                  <input className="pk-input w-full" value={regState} onChange={(e) => setRegState(e.target.value)} required />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">PIN Code *</label>
                  <input className="pk-input w-full" value={regPin} onChange={(e) => setRegPin(e.target.value)} required />
                </div>
              </div>
            </section>

            {/* 5. LEGAL DETAILS */}
            <section className="space-y-3">
              <p className="text-[0.68rem] font-bold uppercase tracking-[0.08em] text-[#64748b]">
                5. LEGAL &amp; STATUTORY DETAILS
              </p>
              <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">IRDAI Reg No *</label>
                  <input className="pk-input w-full" value={irdaiRegNo} onChange={(e) => setIrdaiRegNo(e.target.value)} required />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">CIN (21 chars) *</label>
                  <input maxLength={21} className="pk-input w-full" value={cin} onChange={(e) => setCin(e.target.value.toUpperCase())} required />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">PAN (10 chars) *</label>
                  <input maxLength={10} className="pk-input w-full" value={pan} onChange={(e) => setPan(e.target.value.toUpperCase())} required />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">GSTIN (15 chars) *</label>
                  <input maxLength={15} className="pk-input w-full" value={gst} onChange={(e) => setGst(e.target.value.toUpperCase())} required />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Incorporation Date</label>
                  <input type="date" className="pk-input w-full" value={incorpDate} onChange={(e) => setIncorpDate(e.target.value)} />
                </div>
              </div>
            </section>

            {/* 6. DOCUMENTS */}
            <section className="space-y-3">
              <p className="text-[0.68rem] font-bold uppercase tracking-[0.08em] text-[#64748b]">
                6. STATUTORY DOCUMENTS (PDF/JPG/PNG)
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold mb-1">IRDAI Certificate *</label>
                  <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setIrdaiCert(e.target.files?.[0] || null)} className="pk-input w-full" required />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Certificate of Incorporation *</label>
                  <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setIncorpCert(e.target.files?.[0] || null)} className="pk-input w-full" required />
                </div>
                <div>
                  <label className="block font-semibold mb-1">PAN Card &amp; GST Certificate *</label>
                  <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setPanGstCert(e.target.files?.[0] || null)} className="pk-input w-full" required />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Authorisation Letter *</label>
                  <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setAuthLetter(e.target.files?.[0] || null)} className="pk-input w-full" required />
                </div>
              </div>
            </section>

            {/* 7. DECLARATION & CONSENT */}
            <section className="space-y-3">
              <p className="text-[0.68rem] font-bold uppercase tracking-[0.08em] text-[#64748b]">
                7. TERMS, CONDITIONS &amp; DECLARATION
              </p>
              <label className="flex items-start gap-2.5 text-xs text-[#334155] cursor-pointer select-none bg-[#f8fafc] border border-[#e2e8f0] rounded-[10px] p-3.5">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-[#cbd5e1] accent-[#0f766e]"
                  required
                />
                <span>
                  I hereby declare that all company details, IRDAI registration, CIN/PAN/GSTIN, and statutory documents submitted are true and accurate, and we agree to PolicyKart&apos;s Terms &amp; Conditions.
                </span>
              </label>
            </section>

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

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-2">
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
                className="pk-btn pk-btn-primary px-5 py-2.5 text-sm cursor-pointer disabled:opacity-60"
              >
                {loading ? "Submitting..." : "Submit Company Registration"}
              </button>
            </div>
          </form>
        </div>
      </main>
      <Footer />
    </div>
  );
}
