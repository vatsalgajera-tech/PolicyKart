"use client";

import { useMemo, useState } from "react";
import { normalizeCategoryType } from "@/lib/eligibility";
import { getRequiredDocumentsForCategories } from "@/lib/documents";

function getInitialProposal(customer, selectedPolicies) {
  const req = customer?.requirements || {};
  const parts = String(customer?.name || "").trim().split(/\s+/);
  const firstName = parts[0] || "";
  const lastName = parts.length > 1 ? parts.slice(1).join(" ") : "";
  const firstPol = selectedPolicies[0];
  const today = new Date().toISOString().slice(0, 10);

  return {
    // 1. Personal Details
    title: req.gender === "Female" ? "Ms." : "Mr.",
    firstName,
    middleName: "",
    lastName,
    fatherOrSpouseName: "",
    dob: "",
    age: String(req.age || customer?.basic_details?.age || ""),
    gender: req.gender || customer?.basic_details?.gender || "Male",
    maritalStatus: "Single",
    nationality: "Indian",
    residentialStatus: "Resident Indian",
    education: "Graduate",
    // 2. Contact Details
    mobile: customer?.mobile || "",
    email: customer?.email || "",
    address: "",
    city: req.city || customer?.basic_details?.city || "Mumbai",
    district: req.city || customer?.basic_details?.city || "",
    state: "Maharashtra",
    pinCode: "",
    permanentSame: true,
    // 3. KYC & Identity
    pan: "",
    aadhaar: "",
    passport: "",
    voterId: "",
    idProofType: "PAN Card",
    addressProofType: "Aadhaar Card",
    // 4. Occupation & Income
    occupationType: "Salaried",
    employerName: "",
    designation: "",
    annualIncome: String(req.income || "600000"),
    sourceOfIncome: "Salary",
    incomeProofType: "Form 16 / Payslip",
    // 5. Bank Details
    accountHolderName: customer?.name || "",
    bankName: "",
    branch: "",
    accountNumber: "",
    ifscCode: "",
    upiId: "",
    // 6. Nominee Details
    nomineeName: "",
    nomineeRelation: "Spouse",
    nomineeDob: "",
    nomineeGender: "Female",
    nomineeMobile: "",
    nomineeAddress: "",
    sharePercent: "100",
    appointeeName: "",
    appointeeRelation: "",
    // 7. Policy Preferences
    planName: selectedPolicies.map((p) => p.name).join(", "),
    sumInsured: String(firstPol?.coverage || ""),
    policyTerm: firstPol ? `${Math.round(Number(firstPol.term_months || 12) / 12)} Year` : "1 Year",
    paymentFrequency: "yearly",
    policyStartDate: today,
    riders: "",
    existingPolicy: "No",
    previousInsurer: "",
    previousPolicyNumber: "",
    // 8. Declaration & E-Sign
    declTruth: false,
    declTerms: false,
    declDpdp: false,
    eSignName: customer?.name || "",
    eSignDate: today,
    eSignPlace: req.city || customer?.basic_details?.city || "Mumbai",
    // Health Insurance Details
    health: {
      planType: Number(req.health?.members || 1) > 1 ? "Family Floater" : "Individual",
      membersCount: String(req.health?.members || 1),
      memberNames: customer?.name || "",
      memberRelations: "Self",
      memberDobs: "",
      memberGenders: req.gender || "Male",
      preferredHospital: "",
      heightCm: "",
      weightKg: "",
      bloodGroup: "A+",
      ped: req.health?.hasPed ? "Yes" : "None",
      diseaseDetails: "",
      currentMedicines: "",
      pastSurgeries: "",
      hospitalizedLast4Yrs: "No",
      familyMedicalHistory: "",
      pregnancyStatus: "N/A",
      smoking: "No",
      alcohol: "No",
      tobacco: "No",
      hazardousOccupation: "No",
      previousClaims: "No",
      previousRejection: "No",
      existingHealthCover: "",
      waitingWaiver: "No",
      preMedicalConsent: false,
    },
    // Vehicle Insurance Details
    vehicle: {
      vehicleType: req.vehicle?.type || "Private Car",
      makeModel: "",
      regNumber: req.vehicle?.regNo || "",
      mfgYear: String(new Date().getFullYear() - Number(req.vehicle?.age || 2)),
      fuelType: "Petrol",
      engineNumber: "",
      chassisNumber: "",
      previousInsurer: "",
      ncbPercent: "20%",
    },
    // Life Insurance Details
    life: {
      occupation: req.life?.occupation || "Salaried",
      isSmoker: req.life?.isSmoker ? "Yes" : "No",
      coverOption: "Level Term",
      payoutMode: "Lump Sum",
      existingLifeCover: "",
      familyLongevity: "",
    },
  };
}

function FileUploadField({
  label,
  docType,
  docCategory = "Common",
  token,
  uploadedDoc,
  onUpload,
  accept = ".pdf,.jpg,.jpeg,.png",
}) {
  const [uploading, setUploading] = useState(false);

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("documentType", docType);
      if (token) fd.append("token", token);
      const res = await fetch("/api/v1/public/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok && data.filePath) {
        onUpload(docType, {
          documentId: data.documentId,
          documentType: docType,
          category: docCategory,
          filePath: data.filePath,
          fileName: data.fileName,
        });
      }
    } finally {
      setUploading(false);
    }
  }

  return (
    <div>
      <label className="block text-xs font-semibold text-[#1e293b] mb-1">{label}</label>
      <input
        type="file"
        accept={accept}
        onChange={handleFileChange}
        className="block w-full text-xs text-[#475569] file:mr-3 file:py-1.5 file:px-3 file:rounded-[7px] file:border file:border-[#cbd5e1] file:text-xs file:font-semibold file:bg-[#f8fafc] file:text-[#0f172a] hover:file:bg-[#f1f5f9] border border-[#cbd5e1] rounded-[9px] p-1 bg-white"
      />
      <div className="text-[11px] mt-1">
        {uploading ? (
          <span className="text-[#0f766e] font-medium">Uploading...</span>
        ) : uploadedDoc ? (
          <span className="text-[#059669] font-medium">Attached: {uploadedDoc.fileName}</span>
        ) : (
          <span className="text-[#0f766e]">PDF/JPG/PNG (max 5MB)</span>
        )}
      </div>
    </div>
  );
}

export default function ProposalFormStep({ token, customer, selectedPolicies, onBack, onSaved }) {
  const [form, setForm] = useState(() => getInitialProposal(customer, selectedPolicies));
  const [docsMap, setDocsMap] = useState({});
  const [subTab, setSubTab] = useState("common");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedNotice, setSavedNotice] = useState("");

  const categoryGroups = useMemo(() => {
    const map = new Map();
    for (const p of selectedPolicies) {
      const cat = normalizeCategoryType(p.category_name);
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat).push(p);
    }
    return Array.from(map.entries()).map(([category, pols]) => ({ category, policies: pols }));
  }, [selectedPolicies]);

  const [activeCat, setActiveCat] = useState(() => categoryGroups[0]?.category || "Health");

  const requiredDocs = useMemo(
    () => getRequiredDocumentsForCategories(categoryGroups.map((g) => g.category)),
    [categoryGroups]
  );

  const missingRequiredDocs = useMemo(
    () => requiredDocs.filter((doc) => !docsMap[doc]),
    [requiredDocs, docsMap]
  );

  function handleDocUpload(docType, docObj) {
    setDocsMap((prev) => ({ ...prev, [docType]: docObj }));
  }

  function handleAutofill() {
    const base = getInitialProposal(customer, selectedPolicies);
    const fullName =
      [base.firstName || "Aarav", base.lastName || "Sharma"].filter(Boolean).join(" ");
    const numericAge = Number(base.age) || 30;
    const birthYear = new Date().getFullYear() - numericAge;
    const demoDob = `${birthYear}-06-15`;
    const demoCity = base.city || "Mumbai";
    const demoFirst = base.firstName || "Aarav";
    const demoLast = base.lastName || "Sharma";
    const demoGender = base.gender || "Male";

    setForm((prev) => ({
      ...base,
      title: base.title || (demoGender === "Female" ? "Ms." : "Mr."),
      firstName: demoFirst,
      middleName: prev.middleName || "Kumar",
      lastName: demoLast,
      fatherOrSpouseName: prev.fatherOrSpouseName || "Rajesh Sharma",
      dob: prev.dob || demoDob,
      age: String(numericAge),
      gender: demoGender,
      maritalStatus: prev.maritalStatus || "Married",
      nationality: base.nationality || "Indian",
      residentialStatus: base.residentialStatus || "Resident Indian",
      education: base.education || "Graduate",
      mobile: base.mobile || "9876543210",
      email: base.email || "aarav.sharma@example.com",
      address: prev.address || "Flat 402, Green Valley Residency, MG Road",
      city: demoCity,
      district: prev.district || base.district || demoCity,
      state: prev.state || "Maharashtra",
      pinCode: prev.pinCode || "400001",
      permanentSame: true,
      pan: prev.pan || "ABCDE1234F",
      aadhaar: prev.aadhaar || "4512-7890-1234",
      passport: prev.passport || "P8923410",
      voterId: prev.voterId || "MH/01/123/456789",
      idProofType: prev.idProofType || "PAN Card",
      addressProofType: prev.addressProofType || "Aadhaar Card",
      occupationType: prev.occupationType || "Salaried",
      employerName: prev.employerName || "Tata Consultancy Services",
      designation: prev.designation || "Senior Software Engineer",
      annualIncome: base.annualIncome || "850000",
      sourceOfIncome: prev.sourceOfIncome || "Salary",
      incomeProofType: prev.incomeProofType || "Form 16 / Payslip",
      accountHolderName: base.accountHolderName || fullName,
      bankName: prev.bankName || "HDFC Bank",
      branch: prev.branch || "Andheri West, Mumbai",
      accountNumber: prev.accountNumber || "50100234891234",
      ifscCode: prev.ifscCode || "HDFC0001234",
      upiId: prev.upiId || "aarav.sharma@okhdfcbank",
      nomineeName: prev.nomineeName || "Priya Sharma",
      nomineeRelation: prev.nomineeRelation || "Spouse",
      nomineeDob: prev.nomineeDob || `${Math.max(1950, birthYear + 2)}-08-22`,
      nomineeGender: prev.nomineeGender || "Female",
      nomineeMobile: prev.nomineeMobile || "9820112233",
      nomineeAddress: prev.nomineeAddress || `Flat 402, Green Valley Residency, ${demoCity} 400001`,
      sharePercent: prev.sharePercent || "100",
      appointeeName: prev.appointeeName || "Ramesh Sharma",
      appointeeRelation: prev.appointeeRelation || "Parent",
      planName: base.planName,
      sumInsured: base.sumInsured || "500000",
      policyTerm: base.policyTerm || "1 Year",
      paymentFrequency: prev.paymentFrequency || "yearly",
      policyStartDate: base.policyStartDate,
      riders: prev.riders || "Accidental Death & Critical Illness Cover",
      existingPolicy: prev.existingPolicy || "No",
      previousInsurer: prev.previousInsurer || "N/A (First Policy)",
      previousPolicyNumber: prev.previousPolicyNumber || "N/A",
      declTruth: true,
      declTerms: true,
      declDpdp: true,
      eSignName: base.eSignName || fullName,
      eSignDate: base.eSignDate,
      eSignPlace: demoCity,
      health: {
        ...base.health,
        planType: base.health.planType || "Individual",
        membersCount: base.health.membersCount || "1",
        memberNames: base.health.memberNames || fullName,
        memberRelations: base.health.memberRelations || "Self",
        memberDobs: prev.health.memberDobs || demoDob,
        memberGenders: base.health.memberGenders || demoGender,
        preferredHospital: prev.health.preferredHospital || `Apollo Multi-Specialty Hospital, ${demoCity}`,
        heightCm: prev.health.heightCm || "172",
        weightKg: prev.health.weightKg || "70",
        bloodGroup: prev.health.bloodGroup || "O+",
        ped: base.health.ped || "None",
        diseaseDetails: prev.health.diseaseDetails || (base.health.ped === "Yes" ? "Controlled Type-2 Diabetes (since 2022)" : "None"),
        currentMedicines: prev.health.currentMedicines || (base.health.ped === "Yes" ? "Metformin 500mg once daily" : "None"),
        pastSurgeries: prev.health.pastSurgeries || "None",
        hospitalizedLast4Yrs: prev.health.hospitalizedLast4Yrs || "No",
        familyMedicalHistory: prev.health.familyMedicalHistory || "No hereditary conditions",
        smoking: prev.health.smoking || "No",
      },
      vehicle: {
        ...base.vehicle,
        vehicleType: base.vehicle.vehicleType || "Private Car",
        makeModel: prev.vehicle.makeModel || "Hyundai Creta SX (Petrol)",
        regNumber: prev.vehicle.regNumber || base.vehicle.regNumber || "MH02DE4490",
        mfgYear: prev.vehicle.mfgYear || base.vehicle.mfgYear || String(new Date().getFullYear() - 2),
        fuelType: prev.vehicle.fuelType || "Petrol",
        engineNumber: prev.vehicle.engineNumber || "G4FLNM892341",
        chassisNumber: prev.vehicle.chassisNumber || "MALC381CLNM451209",
        previousInsurer: prev.vehicle.previousInsurer || "ICICI Lombard General Insurance",
        ncbPercent: prev.vehicle.ncbPercent || "20%",
      },
      life: {
        ...base.life,
        occupation: base.life.occupation || "Salaried",
        isSmoker: base.life.isSmoker || "No",
        coverOption: prev.life.coverOption || "Level Term",
        payoutMode: prev.life.payoutMode || "Lump Sum",
        existingLifeCover: prev.life.existingLifeCover || "2500000",
        familyLongevity: prev.life.familyLongevity || "Parents healthy, age 62 & 59",
      },
    }));
    setError("");
    setSavedNotice("All form fields autofilled with demo data. Please upload all mandatory documents (*) before continuing.");
    setTimeout(() => setSavedNotice(""), 3500);
  }

  const bmi = useMemo(() => {
    const h = Number(form.health.heightCm);
    const w = Number(form.health.weightKg);
    if (h > 50 && w > 10) {
      const hm = h / 100;
      return (w / (hm * hm)).toFixed(1);
    }
    return "";
  }, [form.health.heightCm, form.health.weightKg]);

  async function submitDraft(continueToStep3 = true) {
    setError("");
    if (continueToStep3 && (!form.declTruth || !form.declTerms || !form.declDpdp || !form.eSignName.trim())) {
      setError("Please accept all 3 declarations and enter your E-Sign full name.");
      return;
    }
    if (continueToStep3 && missingRequiredDocs.length > 0) {
      setError(`Please upload all mandatory documents before continuing: ${missingRequiredDocs.join(", ")}.`);
      return;
    }
    setSaving(true);
    try {
      const documents = Object.values(docsMap);
      await onSaved({
        formData: form,
        documents,
        paymentFrequency: form.paymentFrequency,
        continueToStep3,
      });
      if (!continueToStep3) {
        setSavedNotice("Draft progress saved! You can resume anytime.");
        setTimeout(() => setSavedNotice(""), 3000);
      }
    } catch (err) {
      setError(err.message || "Failed to save proposal.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="pk-card p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#0f172a]">Proposal Form &amp; Document Upload</h2>
          <p className="text-xs text-[#64748b] mt-0.5">
            Selected ({selectedPolicies.length}): {selectedPolicies.map((p) => p.name).join(", ")} • Editing:{" "}
            <strong className="text-[#0f172a]">{activeCat} Form</strong>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleAutofill}
            className="pk-btn pk-btn-sm border border-[#cbd5e1] bg-white hover:bg-[#f8fafc] text-[#0f172a] px-3 py-1.5 text-xs cursor-pointer"
          >
            Autofill from Profile
          </button>
          <button
            type="button"
            onClick={onBack}
            className="pk-btn pk-btn-sm border border-[#cbd5e1] bg-white hover:bg-[#f8fafc] text-[#475569] px-3 py-1.5 text-xs cursor-pointer"
          >
            ← Back
          </button>
        </div>
      </div>

      {/* Category Pills + Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {categoryGroups.map((g) => (
          <button
            key={g.category}
            type="button"
            onClick={() => setActiveCat(g.category)}
            className={`px-3 py-1.5 rounded-[8px] text-xs font-bold cursor-pointer transition ${
              activeCat === g.category
                ? "bg-[#0f766e] text-white shadow-sm"
                : "bg-white border border-[#e2e8f0] text-[#334155] hover:bg-[#f8fafc]"
            }`}
          >
            {g.category} Form ({g.policies.length} {g.policies.length === 1 ? "policy" : "policies"})
          </button>
        ))}
      </div>

      <div className="border-b border-[#e2e8f0] flex items-center gap-5 text-xs font-semibold">
        <button
          type="button"
          onClick={() => setSubTab("common")}
          className={`pb-2.5 border-b-2 cursor-pointer transition ${
            subTab === "common"
              ? "border-[#0f766e] text-[#0f766e]"
              : "border-transparent text-[#64748b] hover:text-[#0f172a]"
          }`}
        >
          Common Details
        </button>
        <button
          type="button"
          onClick={() => setSubTab("specific")}
          className={`pb-2.5 border-b-2 cursor-pointer transition ${
            subTab === "specific"
              ? "border-[#0f766e] text-[#0f766e]"
              : "border-transparent text-[#64748b] hover:text-[#0f172a]"
          }`}
        >
          {activeCat} Insurance Details
        </button>
      </div>

      {savedNotice && (
        <div className="bg-[#ecfdf5] border border-[#a7f3d0] text-[#065f46] rounded-[9px] px-4 py-2.5 text-xs font-medium">
          {savedNotice}
        </div>
      )}

      {/* SUB-TAB 1: COMMON DETAILS (8 Sections) */}
      {subTab === "common" && (
        <div className="space-y-4">
          {/* 1. Personal Details */}
          <div className="pk-card p-5 space-y-3">
            <h3 className="text-xs font-bold text-[#0f172a]">1. Personal Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Title</label>
                <select className="pk-input w-full bg-white" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}>
                  <option>Mr.</option><option>Ms.</option><option>Mrs.</option><option>Dr.</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">First name *</label>
                <input className="pk-input w-full" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} required />
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Middle name</label>
                <input className="pk-input w-full" value={form.middleName} onChange={(e) => setForm({ ...form, middleName: e.target.value })} />
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Last name *</label>
                <input className="pk-input w-full" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} required />
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Father&apos;s / Spouse&apos;s name *</label>
                <input className="pk-input w-full" value={form.fatherOrSpouseName} onChange={(e) => setForm({ ...form, fatherOrSpouseName: e.target.value })} />
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Date of birth *</label>
                <input type="date" className="pk-input w-full" value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} />
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Age *</label>
                <input type="number" className="pk-input w-full" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} />
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Gender *</label>
                <select className="pk-input w-full bg-white" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                  <option>Male</option><option>Female</option><option>Other</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Marital status</label>
                <select className="pk-input w-full bg-white" value={form.maritalStatus} onChange={(e) => setForm({ ...form, maritalStatus: e.target.value })}>
                  <option>Single</option><option>Married</option><option>Divorced</option><option>Widowed</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Nationality</label>
                <input className="pk-input w-full" value={form.nationality} onChange={(e) => setForm({ ...form, nationality: e.target.value })} />
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Residential status</label>
                <select className="pk-input w-full bg-white" value={form.residentialStatus} onChange={(e) => setForm({ ...form, residentialStatus: e.target.value })}>
                  <option>Resident Indian</option><option>NRI</option><option>OCI</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Education</label>
                <select className="pk-input w-full bg-white" value={form.education} onChange={(e) => setForm({ ...form, education: e.target.value })}>
                  <option>10th / 12th</option><option>Graduate</option><option>Post Graduate</option><option>Professional</option>
                </select>
              </div>
            </div>
          </div>

          {/* 2. Contact Details */}
          <div className="pk-card p-5 space-y-3">
            <h3 className="text-xs font-bold text-[#0f172a]">2. Contact Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Mobile number *</label>
                <input className="pk-input w-full" value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-[#334155] mb-1">Email ID *</label>
                <input type="email" className="pk-input w-full" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-[#334155] mb-1">Address *</label>
                <input className="pk-input w-full" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">City *</label>
                <input className="pk-input w-full" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">District</label>
                <input className="pk-input w-full" value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })} />
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">State *</label>
                <input className="pk-input w-full" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">PIN code *</label>
                <input className="pk-input w-full" value={form.pinCode} onChange={(e) => setForm({ ...form, pinCode: e.target.value })} />
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-[#475569] cursor-pointer">
              <input type="checkbox" checked={form.permanentSame} onChange={(e) => setForm({ ...form, permanentSame: e.target.checked })} className="accent-[#0f766e]" />
              <span>Permanent address same as above</span>
            </label>
          </div>

          {/* 3. KYC & Identity */}
          <div className="pk-card p-5 space-y-3">
            <h3 className="text-xs font-bold text-[#0f172a]">3. KYC &amp; Identity</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-[#334155] mb-1">PAN number *</label>
                <input className="pk-input w-full uppercase" placeholder="ABCDE1234F" value={form.pan} onChange={(e) => setForm({ ...form, pan: e.target.value })} />
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Aadhaar number *</label>
                <input className="pk-input w-full" placeholder="XXXX-XXXX-1234" value={form.aadhaar} onChange={(e) => setForm({ ...form, aadhaar: e.target.value })} />
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Passport number</label>
                <input className="pk-input w-full" value={form.passport} onChange={(e) => setForm({ ...form, passport: e.target.value })} />
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Voter ID</label>
                <input className="pk-input w-full" value={form.voterId} onChange={(e) => setForm({ ...form, voterId: e.target.value })} />
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">ID proof type</label>
                <select className="pk-input w-full bg-white" value={form.idProofType} onChange={(e) => setForm({ ...form, idProofType: e.target.value })}>
                  <option>PAN Card</option><option>Passport</option><option>Driving License</option><option>Voter ID</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Address proof type</label>
                <select className="pk-input w-full bg-white" value={form.addressProofType} onChange={(e) => setForm({ ...form, addressProofType: e.target.value })}>
                  <option>Aadhaar Card</option><option>Passport</option><option>Utility Bill</option>
                </select>
              </div>
              <FileUploadField label="Photo (JPG/PNG) *" docType="Photo" docCategory="Common" token={token} uploadedDoc={docsMap.Photo} onUpload={handleDocUpload} accept=".jpg,.jpeg,.png" />
              <FileUploadField label="Signature (JPG/PNG) *" docType="Signature" docCategory="Common" token={token} uploadedDoc={docsMap.Signature} onUpload={handleDocUpload} accept=".jpg,.jpeg,.png" />
              <FileUploadField label="ID proof file (PDF/JPG/PNG) *" docType="ID Proof" docCategory="Common" token={token} uploadedDoc={docsMap["ID Proof"]} onUpload={handleDocUpload} />
              <FileUploadField label="Address proof file (PDF/JPG/PNG) *" docType="Address Proof" docCategory="Common" token={token} uploadedDoc={docsMap["Address Proof"]} onUpload={handleDocUpload} />
            </div>
          </div>

          {/* 4. Occupation & Income */}
          <div className="pk-card p-5 space-y-3">
            <h3 className="text-xs font-bold text-[#0f172a]">4. Occupation &amp; Income</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Occupation type</label>
                <select className="pk-input w-full bg-white" value={form.occupationType} onChange={(e) => setForm({ ...form, occupationType: e.target.value })}>
                  <option>Salaried</option><option>Self-Employed</option><option>Business</option><option>Professional</option><option>Retired</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Employer / Business name</label>
                <input className="pk-input w-full" value={form.employerName} onChange={(e) => setForm({ ...form, employerName: e.target.value })} />
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Designation</label>
                <input className="pk-input w-full" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} />
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Annual income (₹) *</label>
                <input type="number" className="pk-input w-full" value={form.annualIncome} onChange={(e) => setForm({ ...form, annualIncome: e.target.value })} />
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Source of income</label>
                <input className="pk-input w-full" value={form.sourceOfIncome} onChange={(e) => setForm({ ...form, sourceOfIncome: e.target.value })} />
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Income proof type</label>
                <select className="pk-input w-full bg-white" value={form.incomeProofType} onChange={(e) => setForm({ ...form, incomeProofType: e.target.value })}>
                  <option>Form 16 / Payslip</option><option>ITR (Last 2 Years)</option><option>Bank Statement</option>
                </select>
              </div>
            </div>
          </div>

          {/* 5. Bank Details */}
          <div className="pk-card p-5 space-y-3">
            <h3 className="text-xs font-bold text-[#0f172a]">5. Bank Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Account holder name *</label>
                <input className="pk-input w-full" value={form.accountHolderName} onChange={(e) => setForm({ ...form, accountHolderName: e.target.value })} />
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Bank name *</label>
                <input className="pk-input w-full" value={form.bankName} onChange={(e) => setForm({ ...form, bankName: e.target.value })} />
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Branch</label>
                <input className="pk-input w-full" value={form.branch} onChange={(e) => setForm({ ...form, branch: e.target.value })} />
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Account number *</label>
                <input className="pk-input w-full" value={form.accountNumber} onChange={(e) => setForm({ ...form, accountNumber: e.target.value })} />
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">IFSC code *</label>
                <input className="pk-input w-full uppercase" value={form.ifscCode} onChange={(e) => setForm({ ...form, ifscCode: e.target.value })} />
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">UPI ID</label>
                <input className="pk-input w-full" placeholder="name@bank" value={form.upiId} onChange={(e) => setForm({ ...form, upiId: e.target.value })} />
              </div>
              <FileUploadField label="Cancelled cheque (PDF/JPG/PNG) *" docType="Cancelled Cheque" docCategory="Common" token={token} uploadedDoc={docsMap["Cancelled Cheque"]} onUpload={handleDocUpload} />
            </div>
          </div>

          {/* 6. Nominee Details */}
          <div className="pk-card p-5 space-y-3">
            <h3 className="text-xs font-bold text-[#0f172a]">6. Nominee Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Nominee name *</label>
                <input className="pk-input w-full" value={form.nomineeName} onChange={(e) => setForm({ ...form, nomineeName: e.target.value })} />
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Relationship</label>
                <select className="pk-input w-full bg-white" value={form.nomineeRelation} onChange={(e) => setForm({ ...form, nomineeRelation: e.target.value })}>
                  <option>Spouse</option><option>Parent</option><option>Child</option><option>Sibling</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Nominee DOB</label>
                <input type="date" className="pk-input w-full" value={form.nomineeDob} onChange={(e) => setForm({ ...form, nomineeDob: e.target.value })} />
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Nominee gender</label>
                <select className="pk-input w-full bg-white" value={form.nomineeGender} onChange={(e) => setForm({ ...form, nomineeGender: e.target.value })}>
                  <option>Female</option><option>Male</option><option>Other</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Nominee mobile</label>
                <input className="pk-input w-full" value={form.nomineeMobile} onChange={(e) => setForm({ ...form, nomineeMobile: e.target.value })} />
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Nominee address</label>
                <input className="pk-input w-full" value={form.nomineeAddress} onChange={(e) => setForm({ ...form, nomineeAddress: e.target.value })} />
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Share percentage (%)</label>
                <input type="number" className="pk-input w-full" value={form.sharePercent} onChange={(e) => setForm({ ...form, sharePercent: e.target.value })} />
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Appointee name (if nominee minor)</label>
                <input className="pk-input w-full" value={form.appointeeName} onChange={(e) => setForm({ ...form, appointeeName: e.target.value })} />
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Appointee relationship</label>
                <input className="pk-input w-full" value={form.appointeeRelation} onChange={(e) => setForm({ ...form, appointeeRelation: e.target.value })} />
              </div>
            </div>
          </div>

          {/* 7. Policy Preferences */}
          <div className="pk-card p-5 space-y-3">
            <h3 className="text-xs font-bold text-[#0f172a]">7. Policy Preferences</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Plan name</label>
                <input readOnly className="pk-input w-full bg-[#f1f5f9] text-[#475569]" value={form.planName} />
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Sum insured (₹)</label>
                <input className="pk-input w-full" value={form.sumInsured} onChange={(e) => setForm({ ...form, sumInsured: e.target.value })} />
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Policy term</label>
                <input className="pk-input w-full" value={form.policyTerm} onChange={(e) => setForm({ ...form, policyTerm: e.target.value })} />
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Premium payment frequency</label>
                <select className="pk-input w-full bg-white" value={form.paymentFrequency} onChange={(e) => setForm({ ...form, paymentFrequency: e.target.value })}>
                  <option value="yearly">Annual</option>
                  <option value="half-yearly">Half-Yearly</option>
                  <option value="quarterly">Quarterly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Policy start date</label>
                <input type="date" className="pk-input w-full" value={form.policyStartDate} onChange={(e) => setForm({ ...form, policyStartDate: e.target.value })} />
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Riders / add-ons</label>
                <input className="pk-input w-full" placeholder="e.g. Accidental & Critical Cover" value={form.riders} onChange={(e) => setForm({ ...form, riders: e.target.value })} />
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Existing policy with other insurer</label>
                <select className="pk-input w-full bg-white" value={form.existingPolicy} onChange={(e) => setForm({ ...form, existingPolicy: e.target.value })}>
                  <option>No</option><option>Yes</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Previous insurer</label>
                <input className="pk-input w-full" value={form.previousInsurer} onChange={(e) => setForm({ ...form, previousInsurer: e.target.value })} />
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Previous policy number</label>
                <input className="pk-input w-full" value={form.previousPolicyNumber} onChange={(e) => setForm({ ...form, previousPolicyNumber: e.target.value })} />
              </div>
            </div>
          </div>

          {/* 8. Declaration & E-Sign */}
          <div className="pk-card p-5 space-y-3 text-xs">
            <h3 className="text-xs font-bold text-[#0f172a]">8. Declaration &amp; E-Sign</h3>
            <label className="flex items-center gap-2 text-[#334155] cursor-pointer">
              <input type="checkbox" checked={form.declTruth} onChange={(e) => setForm({ ...form, declTruth: e.target.checked })} className="accent-[#0f766e]" />
              <span>I declare that all statements made are true and complete (Truthfulness declaration) *</span>
            </label>
            <label className="flex items-center gap-2 text-[#334155] cursor-pointer">
              <input type="checkbox" checked={form.declTerms} onChange={(e) => setForm({ ...form, declTerms: e.target.checked })} className="accent-[#0f766e]" />
              <span>I accept the Policy Terms and Conditions *</span>
            </label>
            <label className="flex items-center gap-2 text-[#334155] cursor-pointer">
              <input type="checkbox" checked={form.declDpdp} onChange={(e) => setForm({ ...form, declDpdp: e.target.checked })} className="accent-[#0f766e]" />
              <span>I consent to PolicyKart &amp; insurer storing and sharing my data under Indian DPDP law *</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
              <div>
                <label className="block font-semibold text-[#334155] mb-1">E-sign (Type full name) *</label>
                <input className="pk-input w-full" value={form.eSignName} onChange={(e) => setForm({ ...form, eSignName: e.target.value })} />
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Date *</label>
                <input type="date" className="pk-input w-full" value={form.eSignDate} onChange={(e) => setForm({ ...form, eSignDate: e.target.value })} />
              </div>
              <div>
                <label className="block font-semibold text-[#334155] mb-1">Place *</label>
                <input className="pk-input w-full" value={form.eSignPlace} onChange={(e) => setForm({ ...form, eSignPlace: e.target.value })} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: TYPE-SPECIFIC INSURANCE DETAILS */}
      {subTab === "specific" && activeCat === "Health" && (
        <div className="space-y-4 text-xs">
          <div className="pk-card p-5 space-y-3">
            <h3 className="font-bold text-[#0f172a]">Health Insurance — Plan &amp; Members</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-semibold mb-1">Plan type</label>
                <select className="pk-input w-full bg-white" value={form.health.planType} onChange={(e) => setForm({ ...form, health: { ...form.health, planType: e.target.value } })}>
                  <option>Individual</option><option>Family Floater</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Number of members</label>
                <input type="number" className="pk-input w-full" value={form.health.membersCount} onChange={(e) => setForm({ ...form, health: { ...form.health, membersCount: e.target.value } })} />
              </div>
              <div>
                <label className="block font-semibold mb-1">Member name(s)</label>
                <input className="pk-input w-full" value={form.health.memberNames} onChange={(e) => setForm({ ...form, health: { ...form.health, memberNames: e.target.value } })} />
              </div>
              <div>
                <label className="block font-semibold mb-1">Member relation(s)</label>
                <input className="pk-input w-full" value={form.health.memberRelations} onChange={(e) => setForm({ ...form, health: { ...form.health, memberRelations: e.target.value } })} />
              </div>
              <div>
                <label className="block font-semibold mb-1">Member DOB(s)</label>
                <input className="pk-input w-full" value={form.health.memberDobs} onChange={(e) => setForm({ ...form, health: { ...form.health, memberDobs: e.target.value } })} />
              </div>
              <div>
                <label className="block font-semibold mb-1">Member gender(s)</label>
                <input className="pk-input w-full" value={form.health.memberGenders} onChange={(e) => setForm({ ...form, health: { ...form.health, memberGenders: e.target.value } })} />
              </div>
              <div>
                <label className="block font-semibold mb-1">Preferred city / hospital</label>
                <input className="pk-input w-full" value={form.health.preferredHospital} onChange={(e) => setForm({ ...form, health: { ...form.health, preferredHospital: e.target.value } })} />
              </div>
            </div>
          </div>

          <div className="pk-card p-5 space-y-3">
            <h3 className="font-bold text-[#0f172a]">Health Insurance — Body Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-semibold mb-1">Height (cm)</label>
                <input type="number" className="pk-input w-full" value={form.health.heightCm} onChange={(e) => setForm({ ...form, health: { ...form.health, heightCm: e.target.value } })} />
              </div>
              <div>
                <label className="block font-semibold mb-1">Weight (kg)</label>
                <input type="number" className="pk-input w-full" value={form.health.weightKg} onChange={(e) => setForm({ ...form, health: { ...form.health, weightKg: e.target.value } })} />
              </div>
              <div>
                <label className="block font-semibold mb-1">BMI (auto-calculated)</label>
                <input readOnly className="pk-input w-full bg-[#e2e8f0]/60 text-[#475569]" value={bmi} placeholder="Auto-calculated" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Blood group</label>
                <select className="pk-input w-full bg-white" value={form.health.bloodGroup} onChange={(e) => setForm({ ...form, health: { ...form.health, bloodGroup: e.target.value } })}>
                  <option>A+</option><option>A-</option><option>B+</option><option>B-</option><option>O+</option><option>O-</option><option>AB+</option><option>AB-</option>
                </select>
              </div>
            </div>
          </div>

          <div className="pk-card p-5 space-y-3">
            <h3 className="font-bold text-[#0f172a]">Health Insurance — Medical &amp; Lifestyle</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-semibold mb-1">Pre-existing diseases</label>
                <select className="pk-input w-full bg-white" value={form.health.ped} onChange={(e) => setForm({ ...form, health: { ...form.health, ped: e.target.value } })}>
                  <option>None</option><option>Yes</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Disease details</label>
                <input className="pk-input w-full" value={form.health.diseaseDetails} onChange={(e) => setForm({ ...form, health: { ...form.health, diseaseDetails: e.target.value } })} />
              </div>
              <div>
                <label className="block font-semibold mb-1">Current medicines</label>
                <input className="pk-input w-full" value={form.health.currentMedicines} onChange={(e) => setForm({ ...form, health: { ...form.health, currentMedicines: e.target.value } })} />
              </div>
              <div>
                <label className="block font-semibold mb-1">Past surgeries</label>
                <input className="pk-input w-full" value={form.health.pastSurgeries} onChange={(e) => setForm({ ...form, health: { ...form.health, pastSurgeries: e.target.value } })} />
              </div>
              <div>
                <label className="block font-semibold mb-1">Hospitalization in last 4 years</label>
                <select className="pk-input w-full bg-white" value={form.health.hospitalizedLast4Yrs} onChange={(e) => setForm({ ...form, health: { ...form.health, hospitalizedLast4Yrs: e.target.value } })}>
                  <option>No</option><option>Yes</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Smoking / Alcohol</label>
                <select className="pk-input w-full bg-white" value={form.health.smoking} onChange={(e) => setForm({ ...form, health: { ...form.health, smoking: e.target.value } })}>
                  <option>No</option><option>Yes</option>
                </select>
              </div>
            </div>
          </div>

          <div className="pk-card p-5 space-y-3">
            <h3 className="font-bold text-[#0f172a]">Health Insurance — History, Consent &amp; Documents</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <FileUploadField label="Previous policy copy (PDF/JPG/PNG)" docType="Previous Policy Copy" docCategory="Health" token={token} uploadedDoc={docsMap["Previous Policy Copy"]} onUpload={handleDocUpload} />
              <FileUploadField label="Medical reports (PDF/JPG/PNG)" docType="Medical Reports" docCategory="Health" token={token} uploadedDoc={docsMap["Medical Reports"]} onUpload={handleDocUpload} />
              <FileUploadField label="Discharge summary (PDF/JPG/PNG)" docType="Discharge Summary" docCategory="Health" token={token} uploadedDoc={docsMap["Discharge Summary"]} onUpload={handleDocUpload} />
            </div>
          </div>
        </div>
      )}

      {subTab === "specific" && activeCat === "Vehicle" && (
        <div className="space-y-4 text-xs">
          <div className="pk-card p-5 space-y-3">
            <h3 className="font-bold text-[#0f172a]">Vehicle Insurance Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-semibold mb-1">Vehicle Type</label>
                <select className="pk-input w-full bg-white" value={form.vehicle.vehicleType} onChange={(e) => setForm({ ...form, vehicle: { ...form.vehicle, vehicleType: e.target.value } })}>
                  <option>Private Car</option><option>Two-Wheeler</option><option>Commercial</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Make &amp; Model</label>
                <input className="pk-input w-full" placeholder="e.g. Hyundai Creta SX" value={form.vehicle.makeModel} onChange={(e) => setForm({ ...form, vehicle: { ...form.vehicle, makeModel: e.target.value } })} />
              </div>
              <div>
                <label className="block font-semibold mb-1">Registration Number</label>
                <input className="pk-input w-full uppercase" placeholder="MH01DE4490" value={form.vehicle.regNumber} onChange={(e) => setForm({ ...form, vehicle: { ...form.vehicle, regNumber: e.target.value } })} />
              </div>
              <div>
                <label className="block font-semibold mb-1">Manufacturing Year</label>
                <input type="number" className="pk-input w-full" value={form.vehicle.mfgYear} onChange={(e) => setForm({ ...form, vehicle: { ...form.vehicle, mfgYear: e.target.value } })} />
              </div>
              <div>
                <label className="block font-semibold mb-1">Fuel Type</label>
                <select className="pk-input w-full bg-white" value={form.vehicle.fuelType} onChange={(e) => setForm({ ...form, vehicle: { ...form.vehicle, fuelType: e.target.value } })}>
                  <option>Petrol</option><option>Diesel</option><option>Electric (EV)</option><option>CNG / Hybrid</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Engine Number</label>
                <input className="pk-input w-full uppercase" placeholder="G4FLNM892341" value={form.vehicle.engineNumber} onChange={(e) => setForm({ ...form, vehicle: { ...form.vehicle, engineNumber: e.target.value } })} />
              </div>
              <div>
                <label className="block font-semibold mb-1">Chassis Number</label>
                <input className="pk-input w-full uppercase" placeholder="MALC381CLNM451209" value={form.vehicle.chassisNumber} onChange={(e) => setForm({ ...form, vehicle: { ...form.vehicle, chassisNumber: e.target.value } })} />
              </div>
              <div>
                <label className="block font-semibold mb-1">Previous Insurer</label>
                <input className="pk-input w-full" placeholder="e.g. ICICI Lombard" value={form.vehicle.previousInsurer} onChange={(e) => setForm({ ...form, vehicle: { ...form.vehicle, previousInsurer: e.target.value } })} />
              </div>
              <div>
                <label className="block font-semibold mb-1">Previous NCB %</label>
                <select className="pk-input w-full bg-white" value={form.vehicle.ncbPercent} onChange={(e) => setForm({ ...form, vehicle: { ...form.vehicle, ncbPercent: e.target.value } })}>
                  <option>0%</option><option>20%</option><option>25%</option><option>35%</option><option>45%</option><option>50%</option>
                </select>
              </div>
              <FileUploadField label="RC Book Copy (PDF/JPG/PNG) *" docType="RC Book" docCategory="Vehicle" token={token} uploadedDoc={docsMap["RC Book"]} onUpload={handleDocUpload} />
              <FileUploadField label="Driving License (PDF/JPG/PNG) *" docType="Driving License" docCategory="Vehicle" token={token} uploadedDoc={docsMap["Driving License"]} onUpload={handleDocUpload} />
              <FileUploadField label="4-Side Vehicle Photos (JPG/PNG) *" docType="Vehicle 4-Side Photos" docCategory="Vehicle" token={token} uploadedDoc={docsMap["Vehicle 4-Side Photos"]} onUpload={handleDocUpload} />
            </div>
          </div>
        </div>
      )}

      {subTab === "specific" && activeCat === "Life" && (
        <div className="space-y-4 text-xs">
          <div className="pk-card p-5 space-y-3">
            <h3 className="font-bold text-[#0f172a]">Life Insurance Details</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-semibold mb-1">Occupation</label>
                <input className="pk-input w-full" value={form.life.occupation} onChange={(e) => setForm({ ...form, life: { ...form.life, occupation: e.target.value } })} />
              </div>
              <div>
                <label className="block font-semibold mb-1">Smoker / Tobacco User</label>
                <select className="pk-input w-full bg-white" value={form.life.isSmoker} onChange={(e) => setForm({ ...form, life: { ...form.life, isSmoker: e.target.value } })}>
                  <option>No</option><option>Yes</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Cover Option</label>
                <select className="pk-input w-full bg-white" value={form.life.coverOption} onChange={(e) => setForm({ ...form, life: { ...form.life, coverOption: e.target.value } })}>
                  <option>Level Term</option><option>Increasing Cover</option><option>Whole Life</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Death Benefit Payout Mode</label>
                <select className="pk-input w-full bg-white" value={form.life.payoutMode} onChange={(e) => setForm({ ...form, life: { ...form.life, payoutMode: e.target.value } })}>
                  <option>Lump Sum</option><option>Monthly Installments</option><option>50% Lump Sum + 50% Monthly</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Existing Life Cover (₹)</label>
                <input className="pk-input w-full" placeholder="e.g. 2500000" value={form.life.existingLifeCover} onChange={(e) => setForm({ ...form, life: { ...form.life, existingLifeCover: e.target.value } })} />
              </div>
              <div>
                <label className="block font-semibold mb-1">Family Longevity / Health Note</label>
                <input className="pk-input w-full" placeholder="e.g. Parents healthy" value={form.life.familyLongevity} onChange={(e) => setForm({ ...form, life: { ...form.life, familyLongevity: e.target.value } })} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mandatory Documents Checklist */}
      <div className="pk-card p-4 space-y-2 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-bold text-[#0f172a]">
            Mandatory Documents Checklist ({requiredDocs.length - missingRequiredDocs.length}/{requiredDocs.length} uploaded)
          </span>
          {missingRequiredDocs.length === 0 ? (
            <span className="px-2.5 py-0.5 rounded-full bg-[#d1fae5] text-[#065f46] border border-[#a7f3d0] text-[11px] font-semibold">
              ✓ All mandatory documents attached
            </span>
          ) : (
            <span className="px-2.5 py-0.5 rounded-full bg-[#fef3c7] text-[#92400e] border border-[#fde68a] text-[11px] font-semibold">
              {missingRequiredDocs.length} required document(s) pending
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {requiredDocs.map((doc) => {
            const uploaded = Boolean(docsMap[doc]);
            return (
              <span
                key={doc}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[7px] text-[11px] font-medium border ${
                  uploaded
                    ? "bg-[#ecfdf5] border-[#a7f3d0] text-[#065f46]"
                    : "bg-[#fef2f2] border-[#fecaca] text-[#991b1b]"
                }`}
              >
                <span>{uploaded ? "✓" : "•"}</span>
                <span>{doc}</span>
              </span>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="bg-[#fef2f2] border border-[#fecaca] text-[#991b1b] rounded-[9px] px-4 py-2.5 text-xs font-medium">
          {error}
        </div>
      )}

      {/* Bottom Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={() => submitDraft(false)}
          disabled={saving}
          className="pk-btn border border-[#cbd5e1] bg-white hover:bg-[#f8fafc] text-[#334155] px-4 py-2.5 text-xs cursor-pointer disabled:opacity-50"
        >
          Save Draft &amp; Resume Later
        </button>
        <button
          type="button"
          onClick={() => submitDraft(true)}
          disabled={saving}
          className="pk-btn pk-btn-primary px-6 py-2.5 text-xs cursor-pointer disabled:opacity-50"
        >
          {saving ? "Saving Draft..." : "Save Draft & Continue →"}
        </button>
      </div>
    </div>
  );
}
