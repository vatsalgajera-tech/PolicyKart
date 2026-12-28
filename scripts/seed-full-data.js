const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../.env.local") });
const { Pool } = require("pg");
const bcrypt = require("bcryptjs");

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

function buildSamplePdfBuffer(title) {
  const safeTitle = String(title || "PolicyKart Document").replace(/[()\\]/g, "");
  const stream = `BT /F1 12 Tf 50 740 Td (${safeTitle}) Tj ET`;
  const pdf =
    `%PDF-1.4\n` +
    `1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n` +
    `2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n` +
    `3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n` +
    `4 0 obj << /Length ${stream.length} >> stream\n${stream}\nendstream endobj\n` +
    `5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n` +
    `xref\n0 6\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n0000000241 00000 n \n0000000340 00000 n \n` +
    `trailer << /Size 6 /Root 1 0 R >>\nstartxref\n410\n%%EOF\n`;
  return Buffer.from(pdf, "utf8");
}

function slugEmail(name) {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z\s]/g, "")
      .trim()
      .replace(/\s+/g, ".") + "@gmail.com"
  );
}

const SEED_START = new Date("2026-07-01T09:00:00+05:30");
const SEED_END = new Date("2026-12-24T15:00:00+05:30");
const SEED_CATALOG_END = new Date("2026-07-08T18:00:00+05:30");
const SEED_APPROVED_AGENT_END = new Date("2026-11-15T18:00:00+05:30");
const SEED_CUSTOMER_END = new Date("2026-12-20T18:00:00+05:30");
const SEED_PAYOUT_CUTOFF = new Date("2026-12-10T00:00:00+05:30");

function randomDateBetween(startDate, endDate) {
  const startMs = startDate instanceof Date ? startDate.getTime() : Number(startDate);
  const endMs = Math.max(startMs, endDate instanceof Date ? endDate.getTime() : Number(endDate));
  return new Date(startMs + Math.floor(Math.random() * (endMs - startMs + 1)));
}

function addClampedMs(baseDate, minMs, maxMs, capDate = SEED_END) {
  const delta = minMs + Math.floor(Math.random() * Math.max(1, maxMs - minMs + 1));
  const candidate = baseDate.getTime() + delta;
  const capMs = capDate.getTime();
  return new Date(Math.min(candidate, capMs));
}

function addDays(date, days) {
  return new Date(date.getTime() + days * 86400000);
}

function formatDateYmd(date) {
  return date.toISOString().slice(0, 10);
}

// ---------------------------------------------------------------------------
// 1. CATEGORIES (3 existing + 3 new = 6 total)
// ---------------------------------------------------------------------------
const NEW_CATEGORIES = [
  {
    name: "Travel Insurance",
    description:
      "Travel insurance is a contract in which you pay a premium and the insurer covers unexpected medical emergencies, trip cancellations, flight delays, passport loss, and checked-in baggage loss during domestic or international journeys.",
  },
  {
    name: "Home Insurance",
    description:
      "Home insurance is a contract in which you pay a premium and the insurer protects your residential building structure and household contents against fire, lightning, burglary, floods, earthquakes, and allied perils.",
  },
  {
    name: "Personal Accident Insurance",
    description:
      "Personal accident insurance is a contract in which you pay a premium and the insurer pays lump-sum or weekly compensation to you or your nominee in the event of accidental death, permanent disability, or temporary total disablement.",
  },
];

// ---------------------------------------------------------------------------
// 2. 11 NEW COMPANIES (plus 4 existing active = 15 active companies)
//    All fields populated in full detail (contact + details)
// ---------------------------------------------------------------------------
const NEW_COMPANIES = [
  {
    name: "Bajaj Allianz General Insurance Company Limited",
    short_code: "BAJAJ",
    irdai_reg_no: "IRDAI-113",
    insurance_types: ["Health", "Vehicle", "Travel", "Home", "Personal Accident"],
    contact: {
      email: "bagichelp@bajajallianz.co.in",
      phone: "020-66026666",
      website: "https://www.bajajallianz.com",
      tollFree: "1800-209-5858",
      grievName: "Rajeshwari Deshpande",
      grievEmail: "grievance.bagic@bajajallianz.co.in",
      claimsEmail: "claims.desk@bajajallianz.co.in",
      claimsPhone: "1800-209-0144",
    },
    details: {
      legalName: "Bajaj Allianz General Insurance Company Limited",
      estYear: "2001",
      companyType: "Private",
      description:
        "Joint venture between Bajaj Finserv Limited and Allianz SE providing comprehensive general insurance solutions across motor, health, travel, home, and personal accident lines across India.",
      irdaiClass: "General",
      irdaiStatus: "Active",
      irdaiDate: "2001-05-02",
      irdaiValidTill: "2031-05-01",
      cin: "U66010PN2000PLC015329",
      pan: "AABCB5730G",
      gst: "27AABCB5730G1Z8",
      incorpDate: "2000-09-19",
      regAddr1: "Bajaj Allianz House, Airport Road, Yerawada",
      city: "Pune",
      regState: "Maharashtra",
      regPin: "411006",
      sigName: "Tapan Singhel",
      sigDesig: "Managing Director & Chief Executive Officer",
      sigEmail: "md.office@bajajallianz.co.in",
      sigMobile: "9822011301",
      csr: "98.84%",
      csrYear: "2025-26",
      solvency: "3.45",
      hospitals: "18400",
      garages: "7200",
      tieUp: "Direct",
      payoutFreq: "Monthly",
      bankName: "HDFC Bank Limited",
      bankIfsc: "HDFC0000104",
      apiAvail: "Yes",
      apiUrl: "https://api.bajajallianz.com/partners/v2",
      irdaiChecked: "Yes",
      riskFlag: "Low",
      adminRemarks: "Verified Tier-1 general insurer with pan-India cashless hospital and garage network.",
    },
  },
  {
    name: "SBI Life Insurance Company Limited",
    short_code: "SBILIFE",
    irdai_reg_no: "IRDAI-111",
    insurance_types: ["Life", "Health", "Personal Accident"],
    contact: {
      email: "info@sbilife.co.in",
      phone: "022-61910000",
      website: "https://www.sbilife.co.in",
      tollFree: "1800-267-9090",
      grievName: "Subramanian Iyer",
      grievEmail: "grievance@sbilife.co.in",
      claimsEmail: "claims@sbilife.co.in",
      claimsPhone: "1800-229-090",
    },
    details: {
      legalName: "SBI Life Insurance Company Limited",
      estYear: "2001",
      companyType: "Public Listed",
      description:
        "Leading life insurer promoted by State Bank of India offering pure term protection, guaranteed savings, retirement annuity, and critical illness life solutions.",
      irdaiClass: "Life",
      irdaiStatus: "Active",
      irdaiDate: "2001-03-29",
      irdaiValidTill: "2031-03-28",
      cin: "L99999MH2000PLC129113",
      pan: "AAACS7511A",
      gst: "27AAACS7511A1Z2",
      incorpDate: "2000-10-11",
      regAddr1: "Natraj, M.V. Road & Western Express Highway Junction, Andheri East",
      city: "Mumbai",
      regState: "Maharashtra",
      regPin: "400069",
      sigName: "Amit Jhingran",
      sigDesig: "Managing Director & Chief Executive Officer",
      sigEmail: "exec.desk@sbilife.co.in",
      sigMobile: "9820111101",
      csr: "99.18%",
      csrYear: "2025-26",
      solvency: "2.15",
      hospitals: "0",
      garages: "0",
      tieUp: "Direct",
      payoutFreq: "Monthly",
      bankName: "State Bank of India",
      bankIfsc: "SBIN0000300",
      apiAvail: "Yes",
      apiUrl: "https://partner.sbilife.co.in/api/v1",
      irdaiChecked: "Yes",
      riskFlag: "Low",
      adminRemarks: "Verified public-listed life insurance leader with highest claim settlement ratio.",
    },
  },
  {
    name: "Tata AIG General Insurance Company Limited",
    short_code: "TATAAIG",
    irdai_reg_no: "IRDAI-108",
    insurance_types: ["Vehicle", "Health", "Travel", "Home", "Personal Accident"],
    contact: {
      email: "customersupport@tataaig.com",
      phone: "022-66939500",
      website: "https://www.tataaig.com",
      tollFree: "1800-266-7780",
      grievName: "Meenakshi Kulkarni",
      grievEmail: "grievance.officer@tataaig.com",
      claimsEmail: "general.claims@tataaig.com",
      claimsPhone: "1800-266-7780",
    },
    details: {
      legalName: "Tata AIG General Insurance Company Limited",
      estYear: "2001",
      companyType: "Private",
      description:
        "Joint venture between Tata Group and American International Group delivering motor, international travel, Medicare health, and residential property coverage.",
      irdaiClass: "General",
      irdaiStatus: "Active",
      irdaiDate: "2001-01-22",
      irdaiValidTill: "2031-01-21",
      cin: "U85110MH2000PLC128425",
      pan: "AABCT3807Q",
      gst: "27AABCT3807Q1Z4",
      incorpDate: "2000-08-24",
      regAddr1: "Peninsula Business Park, Tower A, 15th Floor, Ganpatrao Kadam Marg, Lower Parel",
      city: "Mumbai",
      regState: "Maharashtra",
      regPin: "400013",
      sigName: "Neelesh Garg",
      sigDesig: "Managing Director & Chief Executive Officer",
      sigEmail: "leadership@tataaig.com",
      sigMobile: "9820108108",
      csr: "98.60%",
      csrYear: "2025-26",
      solvency: "2.04",
      hospitals: "11500",
      garages: "7500",
      tieUp: "Direct",
      payoutFreq: "Monthly",
      bankName: "ICICI Bank Limited",
      bankIfsc: "ICIC0000004",
      apiAvail: "Yes",
      apiUrl: "https://api.tataaig.com/v3/partners",
      irdaiChecked: "Yes",
      riskFlag: "Low",
      adminRemarks: "Verified general insurer renowned for international travel and zero-dep motor plans.",
    },
  },
  {
    name: "Max Life Insurance Company Limited",
    short_code: "MAXLIFE",
    irdai_reg_no: "IRDAI-104",
    insurance_types: ["Life", "Health"],
    contact: {
      email: "service.helpdesk@maxlifeinsurance.com",
      phone: "0124-4219090",
      website: "https://www.maxlifeinsurance.com",
      tollFree: "1860-120-5577",
      grievName: "Anirudh Saxena",
      grievEmail: "grievance.redressal@maxlifeinsurance.com",
      claimsEmail: "claims.support@maxlifeinsurance.com",
      claimsPhone: "1860-120-5577",
    },
    details: {
      legalName: "Max Life Insurance Company Limited",
      estYear: "2000",
      companyType: "Private",
      description:
        "Joint venture between Max Financial Services and Axis Bank specializing in high-cover term plans, whole-life protection, and guaranteed income savings.",
      irdaiClass: "Life",
      irdaiStatus: "Active",
      irdaiDate: "2000-11-15",
      irdaiValidTill: "2030-11-14",
      cin: "U74899PB2000PLC045626",
      pan: "AADCM2764F",
      gst: "07AADCM2764F1Z9",
      incorpDate: "2000-07-11",
      regAddr1: "Plot No. 90C, Sector 18, Udyog Vihar",
      city: "Gurugram",
      regState: "Haryana",
      regPin: "122015",
      sigName: "Prashant Tripathy",
      sigDesig: "Managing Director & Chief Executive Officer",
      sigEmail: "md.office@maxlifeinsurance.com",
      sigMobile: "9811104104",
      csr: "99.65%",
      csrYear: "2025-26",
      solvency: "1.98",
      hospitals: "0",
      garages: "0",
      tieUp: "Direct",
      payoutFreq: "Monthly",
      bankName: "Axis Bank Limited",
      bankIfsc: "UTIB0000007",
      apiAvail: "Yes",
      apiUrl: "https://partner-api.maxlifeinsurance.com/v2",
      irdaiChecked: "Yes",
      riskFlag: "Low",
      adminRemarks: "Verified life insurer with industry-leading individual death claim settlement rate.",
    },
  },
  {
    name: "Niva Bupa Health Insurance Company Limited",
    short_code: "NIVABUPA",
    irdai_reg_no: "IRDAI-145",
    insurance_types: ["Health", "Travel", "Personal Accident"],
    contact: {
      email: "customercare@nivabupa.com",
      phone: "011-41743393",
      website: "https://www.nivabupa.com",
      tollFree: "1860-500-8888",
      grievName: "Kavita Malhotra",
      grievEmail: "grievance@nivabupa.com",
      claimsEmail: "healthclaims@nivabupa.com",
      claimsPhone: "1860-500-8888",
    },
    details: {
      legalName: "Niva Bupa Health Insurance Company Limited",
      estYear: "2008",
      companyType: "Private",
      description:
        "Standalone health insurer backed by Bupa Group offering ReAssure unlimited restoration plans, senior citizen mediclaim, international travel health, and accident cover.",
      irdaiClass: "Health",
      irdaiStatus: "Active",
      irdaiDate: "2010-02-15",
      irdaiValidTill: "2030-02-14",
      cin: "L66000DL2008PLC182918",
      pan: "AADCM7622H",
      gst: "07AADCM7622H1Z1",
      incorpDate: "2008-09-05",
      regAddr1: "14th Floor, Capital Cyberscape, Sector 59, Golf Course Extension Road",
      city: "Gurugram",
      regState: "Haryana",
      regPin: "122102",
      sigName: "Krishnan Ramachandran",
      sigDesig: "Managing Director & Chief Executive Officer",
      sigEmail: "ceo.office@nivabupa.com",
      sigMobile: "9810145145",
      csr: "97.40%",
      csrYear: "2025-26",
      solvency: "2.55",
      hospitals: "10400",
      garages: "0",
      tieUp: "Direct",
      payoutFreq: "Monthly",
      bankName: "Kotak Mahindra Bank",
      bankIfsc: "KKBK0000172",
      apiAvail: "Yes",
      apiUrl: "https://api.nivabupa.com/partner/v1",
      irdaiChecked: "Yes",
      riskFlag: "Low",
      adminRemarks: "Verified standalone health insurer with 30-minute cashless pre-authorization.",
    },
  },
  {
    name: "Reliance General Insurance Company Limited",
    short_code: "RELIANCE",
    irdai_reg_no: "IRDAI-103",
    insurance_types: ["Vehicle", "Health", "Travel", "Home"],
    contact: {
      email: "rgicl.services@relianceada.com",
      phone: "022-48903009",
      website: "https://www.reliancegeneral.co.in",
      tollFree: "1800-102-4088",
      grievName: "Sandeep Gokhale",
      grievEmail: "rgicl.grievance@relianceada.com",
      claimsEmail: "rgicl.claims@relianceada.com",
      claimsPhone: "1800-3009",
    },
    details: {
      legalName: "Reliance General Insurance Company Limited",
      estYear: "2000",
      companyType: "Private",
      description:
        "Established general insurer providing smart motor, health gain, Schengen/worldwide travel, and home shield policies across 140+ branch offices.",
      irdaiClass: "General",
      irdaiStatus: "Active",
      irdaiDate: "2000-10-23",
      irdaiValidTill: "2030-10-22",
      cin: "U66603MH2000PLC128300",
      pan: "AABCR6707Q",
      gst: "27AABCR6707Q1Z6",
      incorpDate: "2000-08-17",
      regAddr1: "6th Floor, Oberoi Commerz, International Business Park, Goregaon East",
      city: "Mumbai",
      regState: "Maharashtra",
      regPin: "400063",
      sigName: "Rakesh Jain",
      sigDesig: "Executive Director & Chief Executive Officer",
      sigEmail: "ceo.rgicl@relianceada.com",
      sigMobile: "9820103103",
      csr: "96.95%",
      csrYear: "2025-26",
      solvency: "1.78",
      hospitals: "10200",
      garages: "11000",
      tieUp: "Direct",
      payoutFreq: "Monthly",
      bankName: "Yes Bank Limited",
      bankIfsc: "YESB0000001",
      apiAvail: "Yes",
      apiUrl: "https://rgi-api.reliancegeneral.co.in/v2",
      irdaiChecked: "Yes",
      riskFlag: "Low",
      adminRemarks: "Verified general insurer with extensive cashless motor workshop footprint.",
    },
  },
  {
    name: "Care Health Insurance Limited",
    short_code: "CARE",
    irdai_reg_no: "IRDAI-148",
    insurance_types: ["Health", "Travel", "Personal Accident"],
    contact: {
      email: "customerfirst@careinsurance.com",
      phone: "0124-6288000",
      website: "https://www.careinsurance.com",
      tollFree: "1800-102-4488",
      grievName: "Deepika Bhatia",
      grievEmail: "grievance@careinsurance.com",
      claimsEmail: "claims@careinsurance.com",
      claimsPhone: "1800-102-6655",
    },
    details: {
      legalName: "Care Health Insurance Limited",
      estYear: "2012",
      companyType: "Private",
      description:
        "Specialized health insurer offering Care Supreme family floater, Care Freedom diabetes/hypertension plans, student/senior travel policies, and accident shield.",
      irdaiClass: "Health",
      irdaiStatus: "Active",
      irdaiDate: "2012-07-18",
      irdaiValidTill: "2032-07-17",
      cin: "U66000DL2007PLC161503",
      pan: "AADCR8615G",
      gst: "07AADCR8615G1Z3",
      incorpDate: "2007-04-02",
      regAddr1: "Vipul Tech Square, Tower C, 3rd Floor, Golf Course Road, Sector 43",
      city: "Gurugram",
      regState: "Haryana",
      regPin: "122009",
      sigName: "Anuj Gulati",
      sigDesig: "Managing Director & Chief Executive Officer",
      sigEmail: "md.office@careinsurance.com",
      sigMobile: "9810148148",
      csr: "97.20%",
      csrYear: "2025-26",
      solvency: "1.95",
      hospitals: "24800",
      garages: "0",
      tieUp: "Direct",
      payoutFreq: "Monthly",
      bankName: "HDFC Bank Limited",
      bankIfsc: "HDFC0000240",
      apiAvail: "Yes",
      apiUrl: "https://api.careinsurance.com/v1",
      irdaiChecked: "Yes",
      riskFlag: "Low",
      adminRemarks: "Verified standalone health insurer with 24,800+ cashless healthcare providers.",
    },
  },
  {
    name: "Kotak Mahindra Life Insurance Company Limited",
    short_code: "KOTAKLIFE",
    irdai_reg_no: "IRDAI-107",
    insurance_types: ["Life", "Health", "Personal Accident"],
    contact: {
      email: "clientservicedesk@kotak.com",
      phone: "022-66057777",
      website: "https://www.kotaklife.com",
      tollFree: "1800-209-8800",
      grievName: "Nikhil Kamath",
      grievEmail: "klife.grievance@kotak.com",
      claimsEmail: "klife.claims@kotak.com",
      claimsPhone: "1800-209-8800",
    },
    details: {
      legalName: "Kotak Mahindra Life Insurance Company Limited",
      estYear: "2001",
      companyType: "Private",
      description:
        "Wholly owned subsidiary of Kotak Mahindra Bank delivering e-Term protection, guaranteed fortune builder savings, critical illness riders, and personal accident life covers.",
      irdaiClass: "Life",
      irdaiStatus: "Active",
      irdaiDate: "2001-01-10",
      irdaiValidTill: "2031-01-09",
      cin: "U66030MH2000PLC128503",
      pan: "AABCK4745K",
      gst: "27AABCK4745K1Z5",
      incorpDate: "2000-08-29",
      regAddr1: "8th Floor, Plot # C-12, G-Block, Bandra Kurla Complex, Bandra East",
      city: "Mumbai",
      regState: "Maharashtra",
      regPin: "400051",
      sigName: "Mahesh Balasubramanian",
      sigDesig: "Managing Director",
      sigEmail: "md.kotaklife@kotak.com",
      sigMobile: "9820107107",
      csr: "98.82%",
      csrYear: "2025-26",
      solvency: "2.56",
      hospitals: "0",
      garages: "0",
      tieUp: "Direct",
      payoutFreq: "Monthly",
      bankName: "Kotak Mahindra Bank Limited",
      bankIfsc: "KKBK0000958",
      apiAvail: "Yes",
      apiUrl: "https://api.kotaklife.com/partner/v1",
      irdaiChecked: "Yes",
      riskFlag: "Low",
      adminRemarks: "Verified private life insurer with strong solvency margin of 2.56x.",
    },
  },
  {
    name: "Go Digit General Insurance Limited",
    short_code: "DIGIT",
    irdai_reg_no: "IRDAI-158",
    insurance_types: ["Vehicle", "Health", "Travel", "Home", "Personal Accident"],
    contact: {
      email: "hello@godigit.com",
      phone: "020-67495400",
      website: "https://www.godigit.com",
      tollFree: "1800-258-5956",
      grievName: "Pooja Nambiar",
      grievEmail: "grievance@godigit.com",
      claimsEmail: "claims@godigit.com",
      claimsPhone: "1800-258-4242",
    },
    details: {
      legalName: "Go Digit General Insurance Limited",
      estYear: "2017",
      companyType: "Public Listed",
      description:
        "Digital-first general insurance provider known for paperless smartphone-enabled claims across motor, health, international travel, home, and personal accident categories.",
      irdaiClass: "General",
      irdaiStatus: "Active",
      irdaiDate: "2017-09-20",
      irdaiValidTill: "2032-09-19",
      cin: "L66010PN2016PLC167410",
      pan: "AAGCG0650L",
      gst: "27AAGCG0650L1Z2",
      incorpDate: "2016-12-07",
      regAddr1: "1 to 6 Floors, Ananta One (AR One), Pride Hotel Lane, Narveer Tanaji Wadi, Shivajinagar",
      city: "Pune",
      regState: "Maharashtra",
      regPin: "411005",
      sigName: "Jasleen Kohli",
      sigDesig: "Managing Director & Chief Executive Officer",
      sigEmail: "ceo@godigit.com",
      sigMobile: "9822158158",
      csr: "97.80%",
      csrYear: "2025-26",
      solvency: "2.18",
      hospitals: "16400",
      garages: "6400",
      tieUp: "Direct",
      payoutFreq: "Monthly",
      bankName: "ICICI Bank Limited",
      bankIfsc: "ICIC0000005",
      apiAvail: "Yes",
      apiUrl: "https://partner-api.godigit.com/v2",
      irdaiChecked: "Yes",
      riskFlag: "Low",
      adminRemarks: "Verified digital general insurer with instant video-inspection motor settlements.",
    },
  },
  {
    name: "The New India Assurance Company Limited",
    short_code: "NEWINDIA",
    irdai_reg_no: "IRDAI-190",
    insurance_types: ["Health", "Vehicle", "Home", "Travel", "Personal Accident"],
    contact: {
      email: "customercare@newindia.co.in",
      phone: "022-22708100",
      website: "https://www.newindia.co.in",
      tollFree: "1800-209-1415",
      grievName: "Venkatesh Rao",
      grievEmail: "gro@newindia.co.in",
      claimsEmail: "claims.support@newindia.co.in",
      claimsPhone: "1800-209-1415",
    },
    details: {
      legalName: "The New India Assurance Company Limited",
      estYear: "1919",
      companyType: "Public Sector",
      description:
        "India's largest public sector general insurance multinational offering Mediclaim, Bharat Griha Raksha home, motor, overseas travel, and Janata personal accident policies.",
      irdaiClass: "General",
      irdaiStatus: "Active",
      irdaiDate: "2000-11-01",
      irdaiValidTill: "2030-10-31",
      cin: "L66000MH1919GOI000526",
      pan: "AAACN4165C",
      gst: "27AAACN4165C1Z0",
      incorpDate: "1919-07-23",
      regAddr1: "New India Assurance Building, 87 M.G. Road, Fort",
      city: "Mumbai",
      regState: "Maharashtra",
      regPin: "400001",
      sigName: "Girija Subramanian",
      sigDesig: "Chairman & Managing Director",
      sigEmail: "cmd.office@newindia.co.in",
      sigMobile: "9820190190",
      csr: "96.45%",
      csrYear: "2025-26",
      solvency: "1.86",
      hospitals: "12000",
      garages: "5400",
      tieUp: "Direct",
      payoutFreq: "Monthly",
      bankName: "Bank of Baroda",
      bankIfsc: "BARB0FORTXX",
      apiAvail: "Yes",
      apiUrl: "https://api.newindia.co.in/portal/v1",
      irdaiChecked: "Yes",
      riskFlag: "Low",
      adminRemarks: "Verified Government of India public sector general insurance enterprise.",
    },
  },
  {
    name: "Aditya Birla Health Insurance Company Limited",
    short_code: "ADITYABIRLA",
    irdai_reg_no: "IRDAI-153",
    insurance_types: ["Health", "Personal Accident", "Travel"],
    contact: {
      email: "care.healthinsurance@adityabirlacapital.com",
      phone: "022-62257600",
      website: "https://www.adityabirlahealth.com",
      tollFree: "1800-270-7000",
      grievName: "Shalini Chatterjee",
      grievEmail: "grievance.healthinsurance@adityabirlacapital.com",
      claimsEmail: "claims.abhicl@adityabirlacapital.com",
      claimsPhone: "1800-270-7000",
    },
    details: {
      legalName: "Aditya Birla Health Insurance Company Limited",
      estYear: "2015",
      companyType: "Private",
      description:
        "Health-first insurer under Aditya Birla Capital offering Activ One plans with up to 100% HealthReturns wellness rewards, chronic care from Day 1, and personal accident cover.",
      irdaiClass: "Health",
      irdaiStatus: "Active",
      irdaiDate: "2016-07-11",
      irdaiValidTill: "2031-07-10",
      cin: "U66000MH2015PLC263677",
      pan: "AANCA2099P",
      gst: "27AANCA2099P1Z8",
      incorpDate: "2015-04-22",
      regAddr1: "9th Floor, Tower 1, One World Centre, Jupiter Mills Compound, 841 Senapati Bapat Marg, Elphinstone Road",
      city: "Mumbai",
      regState: "Maharashtra",
      regPin: "400013",
      sigName: "Mayank Bathwal",
      sigDesig: "Chief Executive Officer",
      sigEmail: "ceo.abhicl@adityabirlacapital.com",
      sigMobile: "9820153153",
      csr: "97.60%",
      csrYear: "2025-26",
      solvency: "2.05",
      hospitals: "11000",
      garages: "0",
      tieUp: "Direct",
      payoutFreq: "Monthly",
      bankName: "Axis Bank Limited",
      bankIfsc: "UTIB0000233",
      apiAvail: "Yes",
      apiUrl: "https://api.adityabirlahealth.com/v2",
      irdaiChecked: "Yes",
      riskFlag: "Low",
      adminRemarks: "Verified wellness-linked standalone health insurer.",
    },
  },
];

// ---------------------------------------------------------------------------
// 3. POLICIES (6-9 detailed policies per new company + 6 for MedKart)
//    All 6 categories represented with rich benefits, exclusions, terms,
//    eligibility_rules, and product_details.
// ---------------------------------------------------------------------------
const POLICIES_BY_COMPANY = {
  // Existing active company with 0 policies (ensure all 15 active companies have 6-9 policies)
  Med: [
    {
      cat: "Health Insurance",
      uin: "MEDHLIP25001V012526",
      name: "MedKart Comprehensive Family Shield",
      coverage: 1000000,
      premium: 15800,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 15,
      benefits:
        "Cashless hospitalization across 9,500+ network hospitals\n100% automatic sum insured restoration twice per policy year\n60 days pre-hospitalization and 180 days post-hospitalization coverage\nDaycare procedures and AYUSH inpatient treatment covered up to sum insured\nAnnual preventive health check-up for every insured adult\nTax deduction benefits under Section 80D",
      exclusions:
        "30-day initial waiting period (except accidental hospitalization)\n24-month waiting period for listed slow-growing ailments\n36-month pre-existing disease waiting period\nCosmetic, aesthetic, and experimental procedures\nSelf-inflicted injuries or substance abuse",
      terms:
        "Lifelong renewability with 30-day grace period; 10% cumulative no-claim bonus per claim-free year up to 100%.",
      eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 250000 },
      product_details: {
        coverType: "Individual / Family Floater",
        csr: "97.4%",
        paymentFrequency: "Yearly / Half-Yearly",
        gstPercent: 18,
        copayText: "0% Co-pay up to age 60",
        claimProcess: "Cashless pre-authorization within 2 hours at network hospitals; 7-day reimbursement SLA.",
        networkHospitals: "9,500+",
        roomRentLimit: "Single Private A/C Room",
      },
    },
    {
      cat: "Health Insurance",
      uin: "MEDHLIP25002V012526",
      name: "MedKart Super Top-Up Care Plus",
      coverage: 2500000,
      premium: 7200,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 14,
      benefits:
        "High-value aggregate deductible super top-up over ₹5,00,000 threshold\nCovers hospitalization, ICU charges, and organ donor expenses\nConsumables cover included for surgical procedures\nSeamless integration with base corporate or retail health policies",
      exclusions:
        "Medical bills below the annual aggregate deductible of ₹5,00,000\n30-day initial waiting period and 36-month pre-existing disease waiting\nOutpatient dental or vision check-ups",
      terms:
        "Deductible applies once in aggregate per policy year across all covered members.",
      eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 250000 },
      product_details: {
        coverType: "Super Top-Up Floater",
        csr: "97.4%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "₹5,00,000 Aggregate Deductible",
        claimProcess: "Digital claim upload via MedKart portal with 5-day settlement.",
        deductible: "₹5,00,000",
      },
    },
    {
      cat: "Health Insurance",
      uin: "MEDHLIP25003V012526",
      name: "MedKart Senior Wellness Protect",
      coverage: 1000000,
      premium: 24500,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 13,
      benefits:
        "Tailored coverage for senior citizens aged 60 to 80 years\nHome healthcare and domiciliary hospitalization included\nCataract, knee replacement, and cardiac procedures covered after 24 months\nQuarterly tele-consultation with specialist physicians",
      exclusions:
        "20% co-payment applicable on pre-existing disease claims\n30-day initial waiting period except accidental injuries\nNon-allopathic outpatient consultations",
      terms:
        "Pre-policy medical screening waived for standard sum insured up to ₹5,00,000.",
      eligibility_rules: { minAge: 60, maxAge: 80, minIncome: 150000 },
      product_details: {
        coverType: "Senior Citizen Individual / Couple",
        csr: "97.4%",
        paymentFrequency: "Yearly / Half-Yearly",
        gstPercent: 18,
        copayText: "20% Co-pay on Pre-existing Claims",
        claimProcess: "Priority senior care desk with cashless pre-authorization within 90 minutes.",
      },
    },
    {
      cat: "Health Insurance",
      uin: "MEDHLIP25004V012526",
      name: "MedKart Critical Illness 40 Guard",
      coverage: 2000000,
      premium: 10800,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 16,
      benefits:
        "100% lump-sum benefit payout on diagnosis of 40 listed major critical illnesses\nCovers cancer, first heart attack, stroke, coronary bypass, and kidney failure\nIndependent payout irrespective of actual hospital bill\nTax benefit under Section 80D",
      exclusions:
        "90-day initial waiting period from policy inception\n30-day survival period following confirmed diagnosis\nPre-existing critical illnesses declared prior to inception",
      terms:
        "Policy terminates after full 100% lump-sum claim payout.",
      eligibility_rules: { minAge: 18, maxAge: 60, minIncome: 300000 },
      product_details: {
        coverType: "Benefit-Based Critical Illness",
        csr: "97.4%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "0% Co-pay (100% Lump Sum)",
        claimProcess: "Submit specialist diagnosis and pathology reports for 10-day lump-sum NEFT payout.",
      },
    },
    {
      cat: "Health Insurance",
      uin: "MEDHLIP25005V012526",
      name: "MedKart Young Professional Optima",
      coverage: 750000,
      premium: 8900,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 14,
      benefits:
        "Affordable individual health plan for young adults aged 18 to 40\n25% no-claim bonus every year up to 100%\nModern treatments including robotic surgery and immunotherapy covered\nMental healthcare hospitalization and preventive check-up included",
      exclusions:
        "30-day initial waiting period and 24-month specific illness waiting\n36-month pre-existing condition waiting period\nCosmetic dental or weight-loss treatments",
      terms: "Instant digital issuance with zero pre-policy medical check-up up to age 40.",
      eligibility_rules: { minAge: 18, maxAge: 40, minIncome: 200000 },
      product_details: {
        coverType: "Individual Health",
        csr: "97.4%",
        paymentFrequency: "Yearly / Monthly",
        gstPercent: 18,
        copayText: "0% Co-pay",
        claimProcess: "Paperless app submission and cashless network across 9,500+ hospitals.",
      },
    },
    {
      cat: "Health Insurance",
      uin: "MEDHLIP25006V012526",
      name: "MedKart Maternity & Newborn Care",
      coverage: 1200000,
      premium: 19600,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 15,
      benefits:
        "Covers normal and C-section delivery expenses up to ₹1,00,000 after 24-month waiting\nNewborn baby covered from Day 1 including first-year vaccinations\nPre and post-natal outpatient diagnostic tests covered\n100% restoration for non-maternity hospitalization",
      exclusions:
        "24-month waiting period for maternity claims\nInfertility, IVF, and assisted reproductive treatments\nVoluntary termination of pregnancy",
      terms: "Covers up to two deliveries during lifetime of continuous renewal.",
      eligibility_rules: { minAge: 21, maxAge: 45, minIncome: 300000 },
      product_details: {
        coverType: "Family Floater with Maternity",
        csr: "97.4%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "0% Co-pay",
        claimProcess: "Cashless delivery pre-authorization at empaneled maternity hospitals.",
      },
    },
  ],

  // 1. Bajaj Allianz (8 policies across Health, Vehicle, Travel, Home, Personal Accident)
  BAJAJ: [
    {
      cat: "Health Insurance",
      uin: "BAJHLIP25011V012526",
      name: "Bajaj Allianz Health Guard Gold Plus",
      coverage: 1500000,
      premium: 21400,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 15,
      benefits:
        "Cashless hospitalization across 18,400+ network hospitals\n100% sum insured refill for related and unrelated illnesses\n60 days pre and 90 days post-hospitalization expenses\nAyurvedic and Homeopathic inpatient hospitalization covered\nConvalescence benefit of ₹5,000 for stays exceeding 10 days\nTax benefit under Section 80D",
      exclusions:
        "30-day initial waiting period\n24-month waiting period for listed surgeries\n36-month pre-existing disease waiting period\nCosmetic surgery and substance abuse",
      terms: "Lifelong renewability with 10% cumulative bonus per claim-free year up to 100%.",
      eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 300000 },
      product_details: {
        coverType: "Individual / Family Floater",
        csr: "98.84%",
        paymentFrequency: "Yearly / Multi-Year",
        gstPercent: 18,
        copayText: "0% Co-pay across all zones",
        claimProcess: "60-minute cashless pre-authorization via Caringly Yours app.",
        networkHospitals: "18,400+",
      },
    },
    {
      cat: "Health Insurance",
      uin: "BAJHLIP25012V012526",
      name: "Bajaj Allianz My Health Care Plan",
      coverage: 1000000,
      premium: 14900,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 14,
      benefits:
        "Consumables cover for gloves, masks, and surgical kits\nBariatric surgery and modern robotic treatments covered\nAir ambulance up to ₹5,00,000 per policy year\nPreventive annual health check-up from year 1",
      exclusions:
        "30-day initial waiting period and 36-month PED waiting\nExperimental or unproven therapies\nWar or nuclear perils",
      terms: "Unlimited tele-consultations and wellness discount up to 15% on renewal.",
      eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 200000 },
      product_details: {
        coverType: "Individual / Family Floater",
        csr: "98.84%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "0% Co-pay",
        claimProcess: "100% digital claim upload and cashless desk.",
      },
    },
    {
      cat: "Vehicle Insurance",
      uin: "BAJMOTP25013V012526",
      name: "Bajaj Allianz DriveSmart Zero-Dep Car",
      coverage: 1200000,
      premium: 16200,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 12,
      benefits:
        "Zero depreciation bumper-to-bumper claim settlement\nEngine protector covering hydrostatic lock and oil leakage\n24x7 spot roadside assistance and key replacement cover\nPersonal accident cover of ₹15,00,000 for owner-driver",
      exclusions:
        "Driving without valid license or under influence of alcohol\nRegular mechanical wear and tear\nUsage for commercial hire or speed racing",
      terms: "Up to 2 zero-depreciation claims per policy year; cashless repairs at 7,200+ garages.",
      eligibility_rules: { vehicleAgeMaxYears: 5, vehicleType: "Four-Wheeler" },
      product_details: {
        coverType: "Comprehensive + Zero Dep + Engine Protect",
        csr: "98.84%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "₹1,000 compulsory deductible",
        claimProcess: "Motor On-The-Spot self-survey in 20 minutes via app.",
        cashlessGarages: "7,200+",
      },
    },
    {
      cat: "Vehicle Insurance",
      uin: "BAJMOTP25014V012526",
      name: "Bajaj Allianz Two-Wheeler Shield",
      coverage: 150000,
      premium: 2750,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 10,
      benefits:
        "Own damage protection against accident, theft, fire, and flood\nThird-party property and bodily injury legal liability\n₹15,00,000 owner-driver personal accident cover\nUp to 50% No-Claim Bonus transfer",
      exclusions:
        "Riding without valid helmet/license or under intoxication\nConsequential damage and electrical breakdown",
      terms: "Instant digital issuance with cashless repairs across preferred bike workshops.",
      eligibility_rules: { vehicleAgeMaxYears: 10, vehicleType: "Two-Wheeler" },
      product_details: {
        coverType: "Comprehensive Two-Wheeler",
        csr: "98.84%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "₹100 compulsory deductible",
        claimProcess: "Instant video inspection claim settlement.",
      },
    },
    {
      cat: "Travel Insurance",
      uin: "BAJTRVP25015V012526",
      name: "Bajaj Allianz Travel Ace Worldwide",
      coverage: 5000000,
      premium: 3850,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 16,
      benefits:
        "Emergency medical hospitalization and evacuation overseas up to USD 100,000\nChecked-in baggage loss, flight delay, and trip cancellation cover\nLoss of passport and emergency cash advance assistance\nPersonal liability and hijack distress allowance",
      exclusions:
        "Pre-existing medical conditions unless life-threatening emergency\nTravelling against medical advice or adventure sports\nClaims arising in sanctioned war zones",
      terms: "Multi-trip annual corporate & leisure cover with maximum 45 days per single trip.",
      eligibility_rules: { minAge: 18, maxAge: 70, minIncome: 250000 },
      product_details: {
        coverType: "Annual Multi-Trip Worldwide",
        csr: "98.84%",
        paymentFrequency: "Single / Yearly",
        gstPercent: 18,
        copayText: "USD 100 deductible on medical claims",
        claimProcess: "24x7 global toll-free assistance with direct hospital billing.",
      },
    },
    {
      cat: "Travel Insurance",
      uin: "BAJTRVP25016V012526",
      name: "Bajaj Allianz Student Companion Overseas",
      coverage: 7500000,
      premium: 6900,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 15,
      benefits:
        "Meets US, UK, Canada, and Schengen university insurance mandates\nStudy interruption and sponsor protection benefit\nCompassionate family visit and bail bond cover\nEmergency dental pain relief and checked baggage loss",
      exclusions:
        "Routine health check-ups and non-emergency dental/optical care\nAlcohol or drug-related incidents",
      terms: "Renewable up to 4 years of university enrollment.",
      eligibility_rules: { minAge: 18, maxAge: 35, minIncome: 0 },
      product_details: {
        coverType: "International Student Travel",
        csr: "98.84%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "USD 100 per medical claim",
        claimProcess: "Cashless overseas university clinic billing.",
      },
    },
    {
      cat: "Home Insurance",
      uin: "BAJHOMP25017V012526",
      name: "Bajaj Allianz Bharat Griha Raksha Plus",
      coverage: 4500000,
      premium: 4200,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 14,
      benefits:
        "Protects residential building structure and household contents\nCovers fire, explosion, storm, cyclone, flood, earthquake, and landslide\nBurglary, theft, and domestic appliance breakdown add-on\nAlternate accommodation rent cover if home becomes uninhabitable",
      exclusions:
        "Willful negligence, wear and tear, or gradual seepage\nUnoccupied home beyond 30 consecutive days without intimation\nWar, nuclear perils, and unexplained shortages",
      terms: "Reinstatement value basis without depreciation deduction on building structure.",
      eligibility_rules: { minAge: 18, maxAge: 75, minIncome: 200000 },
      product_details: {
        coverType: "Building Structure + Contents",
        csr: "98.84%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "5% or ₹10,000 minimum excess for Act of God perils",
        claimProcess: "Surveyor inspection within 48 hours of loss intimation.",
      },
    },
    {
      cat: "Personal Accident Insurance",
      uin: "BAJPACP25018V012526",
      name: "Bajaj Allianz Personal Guard Platinum",
      coverage: 3000000,
      premium: 3400,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 16,
      benefits:
        "100% sum insured payout for accidental death and permanent total disability\nPermanent partial disability compensation as per IRDAI schedule\nTemporary total disability weekly payout up to 100 weeks\nChildren education grant up to ₹2,00,000 and fracture care benefit",
      exclusions:
        "Self-inflicted injury, suicide, or intoxication\nParticipation in hazardous adventure sports or military service\nIllness or natural disease without external violent accident",
      terms: "24x7 worldwide coverage regardless of occupation hazard class I/II.",
      eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 200000 },
      product_details: {
        coverType: "Worldwide 24x7 Personal Accident",
        csr: "98.84%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "0% Co-pay",
        claimProcess: "Submit FIR, hospital treatment notes, and disability certificate.",
      },
    },
  ],

  // 2. SBI Life (7 policies across Life, Health, Personal Accident)
  SBILIFE: [
    {
      cat: "Life Insurance",
      uin: "SBILIFP25021V012526",
      name: "SBI Life eShield Next Term Plan",
      coverage: 15000000,
      premium: 17400,
      term_months: 300,
      free_look_days: 30,
      commission_rate: 16,
      benefits:
        "Pure term protection with Level, Increasing, or Future Proofing cover options\nTerminal illness accelerated payout up to ₹2,00,00,000\nFlexible death benefit payout as lump sum or monthly income\nSpecial discounted rates for non-smokers and women\nTax benefits under Section 80C and 10(10D)",
      exclusions:
        "Suicide within 12 months from policy commencement (80% of premiums refunded)",
      terms: "30-day grace period for annual mode; revival within 5 years from first unpaid premium.",
      eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 400000 },
      product_details: {
        coverType: "Pure Term Life",
        csr: "99.18%",
        paymentFrequency: "Yearly / Half-Yearly / Monthly",
        gstPercent: 18,
        copayText: "100% Lump Sum or Staggered Payout",
        claimProcess: "Express death claim settlement within 7 working days.",
      },
    },
    {
      cat: "Life Insurance",
      uin: "SBILIFP25022V012526",
      name: "SBI Life Smart Platina Assure",
      coverage: 2000000,
      premium: 54000,
      term_months: 180,
      free_look_days: 15,
      commission_rate: 15,
      benefits:
        "Guaranteed additions of 5.25% to 5.75% of annualized premium each year\nLimited premium payment term of 7 or 10 years\nLife risk cover throughout the 15-year policy term\nLoan facility up to 80% of surrender value",
      exclusions: "Standard 12-month suicide clause applies.",
      terms: "Guaranteed maturity benefit unaffected by equity market fluctuations.",
      eligibility_rules: { minAge: 18, maxAge: 60, minIncome: 350000 },
      product_details: {
        coverType: "Guaranteed Non-Linked Endowment",
        csr: "99.18%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "Guaranteed Maturity Addition",
        claimProcess: "Automatic NEFT credit on maturity or death claim verification.",
      },
    },
    {
      cat: "Life Insurance",
      uin: "SBILIFP25023V012526",
      name: "SBI Life Smart Swadhan Plus",
      coverage: 2500000,
      premium: 22800,
      term_months: 240,
      free_look_days: 15,
      commission_rate: 15,
      benefits:
        "Term insurance with 100% return of total premiums paid on survival to maturity\nHigh life cover during earning years with zero net cost on survival\nChoice of single, limited, or regular premium payment",
      exclusions: "Suicide within 12 months of commencement or revival.",
      terms: "Surrender value acquired after payment of two full policy years' premiums.",
      eligibility_rules: { minAge: 18, maxAge: 60, minIncome: 250000 },
      product_details: {
        coverType: "Term with Return of Premium",
        csr: "99.18%",
        paymentFrequency: "Yearly / Half-Yearly",
        gstPercent: 18,
        copayText: "100% Premium Return on Maturity",
        claimProcess: "Dedicated SBI Life claim assistance across 950+ branches.",
      },
    },
    {
      cat: "Life Insurance",
      uin: "SBILIFP25024V012526",
      name: "SBI Life Smart Annuity Plus",
      coverage: 3000000,
      premium: 75000,
      term_months: 360,
      free_look_days: 30,
      commission_rate: 12,
      benefits:
        "Guaranteed lifelong regular pension immediately or after deferment period\nJoint-life annuity option continuing 100% pension to spouse\nReturn of purchase price option to nominee\nHigher annuity rates for larger corpus",
      exclusions: "No exclusion on natural or accidental death after vesting.",
      terms: "Irrevocable annuity contract once free-look period ends.",
      eligibility_rules: { minAge: 30, maxAge: 75, minIncome: 300000 },
      product_details: {
        coverType: "Guaranteed Retirement Annuity",
        csr: "99.18%",
        paymentFrequency: "Yearly / Single",
        gstPercent: 18,
        copayText: "Guaranteed Lifetime Income",
        claimProcess: "Direct monthly/annual pension transfer via NACH.",
      },
    },
    {
      cat: "Life Insurance",
      uin: "SBILIFP25025V012526",
      name: "SBI Life Poorna Suraksha Term & CI",
      coverage: 5000000,
      premium: 24600,
      term_months: 240,
      free_look_days: 30,
      commission_rate: 16,
      benefits:
        "Auto-rebalancing between life cover and 36 critical illness cover every year\nPremium waiver on diagnosis of any covered critical illness\nLevel premium guaranteed for the entire policy term",
      exclusions:
        "90-day waiting period and 30-day survival clause for critical illness\n12-month suicide clause for life cover",
      terms: "80:20 initial split shifts towards critical illness cover as age increases.",
      eligibility_rules: { minAge: 18, maxAge: 60, minIncome: 350000 },
      product_details: {
        coverType: "Life + 36 Critical Illnesses",
        csr: "99.18%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "Inbuilt Premium Waiver",
        claimProcess: "Dual-benefit claim settlement desk.",
      },
    },
    {
      cat: "Health Insurance",
      uin: "SBILIFH25026V012526",
      name: "SBI Life Sampoorn Cancer Suraksha",
      coverage: 2000000,
      premium: 6400,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 15,
      benefits:
        "Payout across minor, major, and advanced stages of cancer\n25% payout on minor stage, 100% on major stage, and 150% on advanced stage\nMonthly income benefit of 1.2% of sum insured for 5 years on major cancer\nPremium waiver for 3 years on early stage diagnosis",
      exclusions:
        "180-day initial waiting period from inception\nSkin cancer (except invasive melanoma) and pre-existing cancer",
      terms: "Sum insured increases by 10% every claim-free year up to 50%.",
      eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 200000 },
      product_details: {
        coverType: "Fixed-Benefit Cancer Health Plan",
        csr: "99.18%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "0% Co-pay",
        claimProcess: "Lump-sum payout on biopsy and oncologist report.",
      },
    },
    {
      cat: "Personal Accident Insurance",
      uin: "SBILIFP25027V012526",
      name: "SBI Life Accidental Death & Disability Guard",
      coverage: 4000000,
      premium: 4100,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 15,
      benefits:
        "100% lump-sum payout on accidental death or permanent total disability\nDouble indemnity payout for public transport accidents\nFamily support allowance and ambulance reimbursement",
      exclusions:
        "Self-inflicted injury, racing, and aviation other than fare-paying passenger\nInfluence of alcohol or unprescribed narcotics",
      terms: "Worldwide 24-hour protection.",
      eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 200000 },
      product_details: {
        coverType: "Accidental Death & Disability",
        csr: "99.18%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "0% Co-pay",
        claimProcess: "Submit police panchnama and medical certificate.",
      },
    },
  ],

  // 3. Tata AIG (8 policies across Vehicle, Health, Travel, Home, Personal Accident)
  TATAAIG: [
    {
      cat: "Vehicle Insurance",
      uin: "TATMOTP25031V012526",
      name: "Tata AIG Auto Secure Private Car Platinum",
      coverage: 1500000,
      premium: 18400,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 12,
      benefits:
        "Zero depreciation + Return to Invoice + Engine Secure bundle\nConsumables, tyre secure, and key replacement included\nDaily conveyance allowance during garage repair\nCashless repairs across 7,500+ Tata AIG preferred workshops",
      exclusions:
        "Unlicensed driver, DUI, commercial use, or general wear and tear",
      terms: "No-Claim Bonus protection up to 50% on 1 claim per year.",
      eligibility_rules: { vehicleAgeMaxYears: 5, vehicleType: "Four-Wheeler" },
      product_details: {
        coverType: "Comprehensive Car + RTI + Zero Dep",
        csr: "98.60%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "₹1,000 compulsory deductible",
        claimProcess: "Live video claim inspection with 24-hour garage authorization.",
        cashlessGarages: "7,500+",
      },
    },
    {
      cat: "Vehicle Insurance",
      uin: "TATMOTP25032V012526",
      name: "Tata AIG Two-Wheeler Comprehensive Shield",
      coverage: 160000,
      premium: 2890,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 11,
      benefits:
        "Protects bike/scooter against road accidents, fire, flood, and theft\nZero depreciation add-on for bikes up to 5 years old\nMandatory ₹15,00,000 personal accident cover for owner-driver",
      exclusions:
        "Mechanical breakdown, riding without valid DL, or speed racing",
      terms: "Instant online renewal with NCB retention.",
      eligibility_rules: { vehicleAgeMaxYears: 10, vehicleType: "Two-Wheeler" },
      product_details: {
        coverType: "Comprehensive Two-Wheeler",
        csr: "98.60%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "₹100 compulsory deductible",
        claimProcess: "Express digital bike claim via Tata AIG app.",
      },
    },
    {
      cat: "Health Insurance",
      uin: "TATHLIP25033V012526",
      name: "Tata AIG MediCare Premier",
      coverage: 2500000,
      premium: 27900,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 15,
      benefits:
        "Global emergency and planned medical treatment cover up to sum insured\n50% cumulative bonus every year up to 100%\n100% consumables benefit and bariatric surgery covered\nMaternity, newborn baby, and OPD dental care included\nZero room rent capping across 11,500+ network hospitals",
      exclusions:
        "30-day initial waiting period and 36-month PED waiting\n24-month specific illness waiting period\nCosmetic surgery and substance abuse",
      terms: "Lifelong renewability with 100% automatic restoration once per policy year.",
      eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 400000 },
      product_details: {
        coverType: "Individual / Family Floater",
        csr: "98.60%",
        paymentFrequency: "Yearly / Multi-Year",
        gstPercent: 18,
        copayText: "0% Co-pay",
        claimProcess: "Cashless pre-authorization within 2 hours.",
        networkHospitals: "11,500+",
      },
    },
    {
      cat: "Health Insurance",
      uin: "TATHLIP25034V012526",
      name: "Tata AIG MediCare Protect Plus",
      coverage: 1000000,
      premium: 13600,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 14,
      benefits:
        "In-patient hospitalization, 60 days pre and 90 days post-hospitalization\nAYUSH treatments and 540+ daycare procedures covered\n100% restoration of base sum insured on unrelated illness\nAnnual preventive check-up every 2 policy years",
      exclusions:
        "30-day initial waiting period and 36-month PED waiting\nNon-medical items unless rider opted",
      terms: "50% cumulative bonus up to 100% on claim-free renewals.",
      eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 200000 },
      product_details: {
        coverType: "Individual / Family Floater",
        csr: "98.60%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "0% Co-pay",
        claimProcess: "Online cashless and 7-day reimbursement desk.",
      },
    },
    {
      cat: "Travel Insurance",
      uin: "TATTRVP25035V012526",
      name: "Tata AIG Travel Guard Gold",
      coverage: 8000000,
      premium: 4950,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 17,
      benefits:
        "Schengen and worldwide medical expense cover up to USD 250,000\nAutomatic extension up to 7 days in case of flight delay/hospitalization\nMissed connection, trip curtailment, and baggage delay cover\nZero medical check-up up to age 70",
      exclusions:
        "Pre-existing illnesses unless life-saving stabilization\nProfessional sports, war, and travelling against physician advice",
      terms: "Instant visa-compliant certificate generation.",
      eligibility_rules: { minAge: 18, maxAge: 70, minIncome: 250000 },
      product_details: {
        coverType: "International Single / Multi-Trip",
        csr: "98.60%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "USD 100 deductible",
        claimProcess: "Global 24x7 Europ Assistance cashless network.",
      },
    },
    {
      cat: "Travel Insurance",
      uin: "TATTRVP25036V012526",
      name: "Tata AIG Domestic Air & Rail Travel Cover",
      coverage: 1000000,
      premium: 1450,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 15,
      benefits:
        "Covers domestic flight/train delays over 3 hours and trip cancellations\nEmergency medical hospitalization during domestic travel\nBaggage loss and hotel booking cancellation protection",
      exclusions: "Alcohol intoxication and pre-existing medical conditions.",
      terms: "Valid for unlimited domestic trips across the 12-month policy period.",
      eligibility_rules: { minAge: 18, maxAge: 75, minIncome: 100000 },
      product_details: {
        coverType: "Domestic Annual Travel",
        csr: "98.60%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "0% Co-pay",
        claimProcess: "Instant flight delay payout on PNR verification.",
      },
    },
    {
      cat: "Home Insurance",
      uin: "TATHOMP25037V012526",
      name: "Tata AIG My Home Secure Elite",
      coverage: 6000000,
      premium: 5400,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 15,
      benefits:
        "Comprehensive building + valuables + jewellery + electronics all-risk cover\nProtects against fire, flood, earthquake, burst pipes, and burglary\nPublic liability cover up to ₹10,00,000 and domestic staff accident cover",
      exclusions:
        "Wear and tear, gradual dampness, and unexplained inventory loss\nHome left vacant over 30 days without notice",
      terms: "Agreed value basis for declared jewellery and fine arts.",
      eligibility_rules: { minAge: 18, maxAge: 75, minIncome: 300000 },
      product_details: {
        coverType: "Comprehensive Home & Valuables",
        csr: "98.60%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "₹5,000 standard deductible",
        claimProcess: "Dedicated property loss assessor within 24 hours.",
      },
    },
    {
      cat: "Personal Accident Insurance",
      uin: "TATPACP25038V012526",
      name: "Tata AIG Accident Guard Supreme",
      coverage: 5000000,
      premium: 4950,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 16,
      benefits:
        "100% death and permanent total disability payout + 125% for common carrier accidents\nWeekly temporary disability benefit up to ₹25,000/week for 104 weeks\nBroken bones, burns, and coma lump-sum benefits included",
      exclusions: "Suicide, self-injury, war, and adventure racing.",
      terms: "24x7 global personal accident coverage.",
      eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 300000 },
      product_details: {
        coverType: "Comprehensive Personal Accident",
        csr: "98.60%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "0% Co-pay",
        claimProcess: "Fast-track claim settlement within 7 working days.",
      },
    },
  ],

  // 4. Max Life (6 policies across Life, Health)
  MAXLIFE: [
    {
      cat: "Life Insurance",
      uin: "MAXLIFP25041V012526",
      name: "Max Life Smart Secure Plus Term Plan",
      coverage: 10000000,
      premium: 13900,
      term_months: 300,
      free_look_days: 30,
      commission_rate: 17,
      benefits:
        "100% terminal illness accelerated benefit up to ₹1,00,00,000\nSpecial exit value returning all premiums at age 60 if policy surrendered\nOptional joint-life cover for spouse and premium break holiday\n99.65% claim settlement ratio assurance",
      exclusions: "Suicide within 12 months from risk commencement.",
      terms: "InstaClaim payout within 1 working day for eligible policies above 3 years.",
      eligibility_rules: { minAge: 18, maxAge: 60, minIncome: 300000 },
      product_details: {
        coverType: "Pure Term Protection",
        csr: "99.65%",
        paymentFrequency: "Yearly / Half-Yearly / Monthly",
        gstPercent: 18,
        copayText: "Lump Sum or Monthly Income",
        claimProcess: "One-day InstaClaim settlement desk.",
      },
    },
    {
      cat: "Life Insurance",
      uin: "MAXLIFP25042V012526",
      name: "Max Life Smart Wealth Advantage Guarantee",
      coverage: 1800000,
      premium: 60000,
      term_months: 240,
      free_look_days: 15,
      commission_rate: 16,
      benefits:
        "100% guaranteed long-term income or lump sum maturity return\nLoyalty additions and income boosters from year 11\nLife cover equal to 11x annualized premium throughout term",
      exclusions: "12-month suicide exclusion clause.",
      terms: "Limited pay options of 5, 8, 10, or 12 years.",
      eligibility_rules: { minAge: 18, maxAge: 60, minIncome: 400000 },
      product_details: {
        coverType: "Guaranteed Income & Savings",
        csr: "99.65%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "Guaranteed Non-Market Return",
        claimProcess: "Automated scheduled payouts via NACH.",
      },
    },
    {
      cat: "Life Insurance",
      uin: "MAXLIFP25043V012526",
      name: "Max Life Whole Life Super Shield",
      coverage: 5000000,
      premium: 46500,
      term_months: 420,
      free_look_days: 15,
      commission_rate: 16,
      benefits:
        "Life cover up to age 100 with cash bonus payouts from 6th policy year\nLegacy wealth transfer to nominee tax-free under Section 10(10D)\nOptional accidental death and disability rider",
      exclusions: "Suicide within first 12 months.",
      terms: "Flexible bonus options: cash payout, premium offset, or paid-up additions.",
      eligibility_rules: { minAge: 18, maxAge: 55, minIncome: 350000 },
      product_details: {
        coverType: "Whole Life Participating",
        csr: "99.65%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "Whole-Life Protection to Age 100",
        claimProcess: "Dedicated relationship claims manager.",
      },
    },
    {
      cat: "Life Insurance",
      uin: "MAXLIFP25044V012526",
      name: "Max Life Smart Term Return of Premium",
      coverage: 7500000,
      premium: 26400,
      term_months: 240,
      free_look_days: 30,
      commission_rate: 15,
      benefits:
        "High term life cover plus 100% refund of all base premiums paid at maturity\nInbuilt critical illness waiver of premium option\nTax deductions under Section 80C",
      exclusions: "12-month suicide clause.",
      terms: "Guaranteed surrender value after 2 full years of premium payment.",
      eligibility_rules: { minAge: 18, maxAge: 60, minIncome: 300000 },
      product_details: {
        coverType: "Term with Return of Premium",
        csr: "99.65%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "100% Premium Return",
        claimProcess: "Digital claim tracking portal.",
      },
    },
    {
      cat: "Health Insurance",
      uin: "MAXHLIP25045V012526",
      name: "Max Life Critical Illness & Disability Secure",
      coverage: 2500000,
      premium: 11200,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 16,
      benefits:
        "Covers 64 major and minor critical illnesses including cardiac, cancer, and neurological conditions\nImmediate 100% lump-sum payout on major condition diagnosis\n25% early-stage payout without terminating main cover",
      exclusions:
        "90-day initial waiting period and 30-day survival period\nPre-existing diseases and self-inflicted harm",
      terms: "Renewable annually up to age 75.",
      eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 300000 },
      product_details: {
        coverType: "64 Critical Illness Fixed Benefit",
        csr: "99.65%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "0% Co-pay",
        claimProcess: "10-day lump-sum payout on specialist diagnosis.",
      },
    },
    {
      cat: "Health Insurance",
      uin: "MAXHLIP25046V012526",
      name: "Max Life Hospital Cash & Surgical Shield",
      coverage: 1000000,
      premium: 8700,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 14,
      benefits:
        "Fixed ₹5,000 daily hospital cash benefit doubled to ₹10,000/day in ICU\nSurgical lump-sum benefit up to ₹5,00,000 independent of hospital bills\nRecovery benefit for hospitalization over 7 days",
      exclusions:
        "30-day general waiting period and 24-month listed surgery waiting\nMaternity and cosmetic procedures",
      terms: "Maximum 60 hospital days covered per policy year.",
      eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 200000 },
      product_details: {
        coverType: "Daily Hospital Cash + Surgical",
        csr: "99.65%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "Fixed Benefit Payout",
        claimProcess: "Upload discharge summary for direct bank transfer.",
      },
    },
  ],

  // 5. Niva Bupa (7 policies across Health, Travel, Personal Accident)
  NIVABUPA: [
    {
      cat: "Health Insurance",
      uin: "NIVHLIP25051V012526",
      name: "Niva Bupa ReAssure 2.0 Titanium+",
      coverage: 2000000,
      premium: 24800,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 16,
      benefits:
        "ReAssure Forever: unlimited automatic restoration triggered from very first claim\nLock the Clock: pay entry age premium until your first claim\nBooster+: carry forward unused base sum insured up to 10X\nSafeguard+ covers all non-medical consumables\nZero room rent capping across 10,400+ hospitals",
      exclusions:
        "30-day initial waiting period and 36-month PED waiting\n24-month specific illness waiting period\nCosmetic and infertility treatments",
      terms: "Lifelong renewability with 30-minute cashless pre-authorization.",
      eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 300000 },
      product_details: {
        coverType: "Individual / Family Floater",
        csr: "97.40%",
        paymentFrequency: "Yearly / Multi-Year",
        gstPercent: 18,
        copayText: "0% Co-pay",
        claimProcess: "30-minute cashless approval at 10,400+ hospitals.",
        networkHospitals: "10,400+",
      },
    },
    {
      cat: "Health Insurance",
      uin: "NIVHLIP25052V012526",
      name: "Niva Bupa Aspire Gold+",
      coverage: 1500000,
      premium: 17900,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 15,
      benefits:
        "M-iracle maternity and newborn cover with unused maternity carry-forward\nBooster+ 100% annual sum insured accumulation\nCashBack loyalty discount up to 30% on renewal\nCovers modern treatments and AYUSH hospitalization",
      exclusions:
        "24-month maternity waiting period and 36-month PED waiting\nSubstance abuse and hazardous sports",
      terms: "Lock the Clock entry-age pricing included by default.",
      eligibility_rules: { minAge: 18, maxAge: 45, minIncome: 250000 },
      product_details: {
        coverType: "Young Family Health Floater",
        csr: "97.40%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "0% Co-pay",
        claimProcess: "Instant Niva Bupa Health app claim processing.",
      },
    },
    {
      cat: "Health Insurance",
      uin: "NIVHLIP25053V012526",
      name: "Niva Bupa Senior First Gold",
      coverage: 1000000,
      premium: 27400,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 14,
      benefits:
        "No pre-policy medical check-up required for entry ages 61–75\n24-month reduced waiting period for pre-existing diseases\nReAssure unlimited restoration for same or different illness\nHome care and annual geriatric check-up included",
      exclusions:
        "20% optional co-pay on PED claims in Silver tier; 0% in Gold tier\n30-day initial waiting period",
      terms: "Includes unlimited tele-consultations and dedicated senior helpline.",
      eligibility_rules: { minAge: 60, maxAge: 75, minIncome: 200000 },
      product_details: {
        coverType: "Senior Citizen Floater",
        csr: "97.40%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "0% Co-pay in Gold Variant",
        claimProcess: "Dedicated senior care cashless desk.",
      },
    },
    {
      cat: "Health Insurance",
      uin: "NIVHLIP25054V012526",
      name: "Niva Bupa Health Recharge Super Top-Up",
      coverage: 3000000,
      premium: 6600,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 14,
      benefits:
        "High ₹30,00,000 protection above ₹5,00,000 annual aggregate deductible\nCovers inpatient hospitalization, daycare, and organ donor\nZero room rent restriction and 60/90 days pre/post hospitalization",
      exclusions: "Aggregate claims below ₹5,00,000 annual deductible.",
      terms: "Seamless top-up over any existing retail or employer policy.",
      eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 250000 },
      product_details: {
        coverType: "Super Top-Up",
        csr: "97.40%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "₹5,00,000 Deductible",
        claimProcess: "Cashless or reimbursement across 10,400+ hospitals.",
      },
    },
    {
      cat: "Health Insurance",
      uin: "NIVHLIP25055V012526",
      name: "Niva Bupa CritiCare 20 Illness Plan",
      coverage: 1500000,
      premium: 9400,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 15,
      benefits:
        "Lump-sum payout on diagnosis of 20 major critical illnesses\nImmediate financial buffer for income loss and specialized recovery\nSecond medical opinion from international specialists",
      exclusions: "90-day waiting period and 30-day survival period.",
      terms: "Tax deduction under Section 80D.",
      eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 250000 },
      product_details: {
        coverType: "Critical Illness Benefit",
        csr: "97.40%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "100% Lump Sum",
        claimProcess: "Direct bank payout upon medical board verification.",
      },
    },
    {
      cat: "Travel Insurance",
      uin: "NIVTRVP25056V012526",
      name: "Niva Bupa Travel Assure Global",
      coverage: 6000000,
      premium: 4400,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 16,
      benefits:
        "Worldwide emergency medical & hospital cashless cover\nCovers adventure sports, flight delays, missed departures, and baggage loss\nEmergency dental, medical evacuation, and repatriation included",
      exclusions: "Travelling for planned medical treatment or against doctor advice.",
      terms: "Single and annual multi-trip coverage up to 60 days per trip.",
      eligibility_rules: { minAge: 18, maxAge: 70, minIncome: 250000 },
      product_details: {
        coverType: "Global Travel Health & Baggage",
        csr: "97.40%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "USD 100 deductible",
        claimProcess: "24x7 global cashless medical assistance.",
      },
    },
    {
      cat: "Personal Accident Insurance",
      uin: "NIVPACP25057V012526",
      name: "Niva Bupa Accident Care Plus",
      coverage: 2500000,
      premium: 2950,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 15,
      benefits:
        "Accidental death, permanent total/partial disability, and temporary disability\nEducation fund for dependent children and EMI protector up to 3 months\nAccidental hospitalization medical reimbursement add-on",
      exclusions: "Intentional self-injury, intoxication, and war perils.",
      terms: "5% cumulative bonus per claim-free year up to 50%.",
      eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 200000 },
      product_details: {
        coverType: "Personal Accident",
        csr: "97.40%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "0% Co-pay",
        claimProcess: "Fast digital claim upload via mobile app.",
      },
    },
  ],

  // 6. Reliance General (8 policies across Vehicle, Health, Travel, Home)
  RELIANCE: [
    {
      cat: "Vehicle Insurance",
      uin: "RELMOTP25061V012526",
      name: "Reliance Car Secure Comprehensive+",
      coverage: 1000000,
      premium: 13800,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 12,
      benefits:
        "Nil depreciation + consumables + roadside assistance cover\nCashless repairs across 11,000+ authorized garages nationwide\nEngine protector and NCB retention option\n₹15,00,000 personal accident cover for owner-driver",
      exclusions: "Unlicensed driving, DUI, racing, or electrical/mechanical failure.",
      terms: "24x7 toll-free towing assistance up to 100 km.",
      eligibility_rules: { vehicleAgeMaxYears: 7, vehicleType: "Four-Wheeler" },
      product_details: {
        coverType: "Comprehensive Four-Wheeler",
        csr: "96.95%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "₹1,000 compulsory deductible",
        claimProcess: "Insta-claim video survey on Reliance Self-i app.",
        cashlessGarages: "11,000+",
      },
    },
    {
      cat: "Vehicle Insurance",
      uin: "RELMOTP25062V012526",
      name: "Reliance Two-Wheeler Smart Package",
      coverage: 130000,
      premium: 2450,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 10,
      benefits:
        "Covers accident, theft, fire, flood, and third-party liability\nHelmet and pillion rider personal accident add-on\nInstant policy renewal with up to 50% NCB",
      exclusions: "Riding without valid license or mechanical wear and tear.",
      terms: "1-year and multi-year tenure options.",
      eligibility_rules: { vehicleAgeMaxYears: 10, vehicleType: "Two-Wheeler" },
      product_details: {
        coverType: "Comprehensive Two-Wheeler",
        csr: "96.95%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "₹100 compulsory deductible",
        claimProcess: "Paperless digital motor claim.",
      },
    },
    {
      cat: "Vehicle Insurance",
      uin: "RELMOTP25063V012526",
      name: "Reliance Commercial EV & Fleet Protect",
      coverage: 1600000,
      premium: 22400,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 11,
      benefits:
        "Dedicated EV battery pack, BMS, and home wall-charger coverage\nProtects commercial passenger & cargo vehicles against transit damage and theft\nIMT-23 electrical and accessories coverage included",
      exclusions: "Overloading beyond RC permit capacity or unauthorized tampering.",
      terms: "Includes surge, short-circuit, and water-ingression battery protection.",
      eligibility_rules: { vehicleAgeMaxYears: 5, vehicleType: "EV / Commercial" },
      product_details: {
        coverType: "Commercial & EV Motor",
        csr: "96.95%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "₹1,500 compulsory deductible",
        claimProcess: "Priority commercial fleet claim inspection.",
      },
    },
    {
      cat: "Health Insurance",
      uin: "RELHLIP25064V012526",
      name: "Reliance Health Gain Plus",
      coverage: 1500000,
      premium: 19200,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 15,
      benefits:
        "Double cover restoration + 33.33% cumulative bonus per claim-free year up to 100%\n60 days pre and 60 days post-hospitalization expenses\nUnlimited automatic reinstatement for unrelated illness\nConsumables cover and home healthcare included",
      exclusions:
        "30-day initial waiting period and 36-month PED waiting\n24-month listed disease waiting period",
      terms: "Cashless treatment across 10,200+ network hospitals.",
      eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 250000 },
      product_details: {
        coverType: "Individual / Family Floater",
        csr: "96.95%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "0% Co-pay",
        claimProcess: "Cashless pre-authorization within 2 hours.",
        networkHospitals: "10,200+",
      },
    },
    {
      cat: "Health Insurance",
      uin: "RELHLIP25065V012526",
      name: "Reliance Health Infinity Global",
      coverage: 3000000,
      premium: 28500,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 16,
      benefits:
        "MoreTime, MoreCover, and MoreGlobal unlimited options\nCovers maternity, newborn, OPD consultations, and global emergency care\nZero room rent limit including suite category",
      exclusions: "30-day initial waiting period; cosmetic and fertility procedures.",
      terms: "Lifelong renewability with 5% wellness discount.",
      eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 400000 },
      product_details: {
        coverType: "Premium Family Floater",
        csr: "96.95%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "0% Co-pay",
        claimProcess: "VIP concierge cashless settlement.",
      },
    },
    {
      cat: "Travel Insurance",
      uin: "RELTRVP25066V012526",
      name: "Reliance Travel Care Schengen & Asia",
      coverage: 4500000,
      premium: 3400,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 16,
      benefits:
        "Compliant with Schengen EUR 30,000 visa requirement\nMedical evacuation, emergency dental, passport loss, and baggage delay\nHome burglary cover while travelling overseas",
      exclusions: "Pre-existing conditions and travelling against medical advice.",
      terms: "Instant PDF policy issuance with embassy-ready seal.",
      eligibility_rules: { minAge: 18, maxAge: 70, minIncome: 200000 },
      product_details: {
        coverType: "Schengen & Asia Travel",
        csr: "96.95%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "USD 100 deductible",
        claimProcess: "24x7 international travel assistance helpline.",
      },
    },
    {
      cat: "Travel Insurance",
      uin: "RELTRVP25067V012526",
      name: "Reliance Senior Citizen Overseas Travel",
      coverage: 5000000,
      premium: 8900,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 14,
      benefits:
        "Specialized international travel medical cover for parents aged 61 to 80\nCovers emergency life-threatening stabilization of pre-existing conditions\nCompassionate family visit and trip cancellation protection",
      exclusions: "Planned overseas surgeries and routine outpatient check-ups.",
      terms: "Valid for trips up to 90 days.",
      eligibility_rules: { minAge: 60, maxAge: 80, minIncome: 150000 },
      product_details: {
        coverType: "Senior Overseas Travel",
        csr: "96.95%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "USD 150 deductible",
        claimProcess: "Global cashless hospital network.",
      },
    },
    {
      cat: "Home Insurance",
      uin: "RELHOMP25068V012526",
      name: "Reliance Home Guard Multi-Peril",
      coverage: 3500000,
      premium: 3600,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 14,
      benefits:
        "Protects owned or rented apartment contents and structure\nCovers fire, storm, flood, earthquake, burglary, and domestic appliance surge\nIncludes tenant liability and temporary rent benefit",
      exclusions: "Gradual wear and tear or unforced entry without signs of burglary.",
      terms: "Annual or 3-year policy discount available.",
      eligibility_rules: { minAge: 18, maxAge: 75, minIncome: 200000 },
      product_details: {
        coverType: "Owner / Tenant Home Shield",
        csr: "96.95%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "₹5,000 standard excess",
        claimProcess: "Video and surveyor assessment within 48 hours.",
      },
    },
  ],

  // 7. Care Health (7 policies across Health, Travel, Personal Accident)
  CARE: [
    {
      cat: "Health Insurance",
      uin: "CARHLIP25071V012526",
      name: "Care Supreme Super Saver",
      coverage: 1500000,
      premium: 18700,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 16,
      benefits:
        "Unlimited automatic recharge of sum insured forever\nCumulative bonus super adds 50% per year up to 500% regardless of claims\nUp to 30% wellness discount via step-count goals\nAccess to 24,800+ cashless healthcare providers nationwide",
      exclusions:
        "30-day initial waiting period and 36-month PED waiting\n24-month listed illness waiting period",
      terms: "Zero room rent capping and lifelong renewability.",
      eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 250000 },
      product_details: {
        coverType: "Individual / Family Floater",
        csr: "97.20%",
        paymentFrequency: "Yearly / Multi-Year",
        gstPercent: 18,
        copayText: "0% Co-pay",
        claimProcess: "In-house claim settlement within 2 hours for cashless.",
        networkHospitals: "24,800+",
      },
    },
    {
      cat: "Health Insurance",
      uin: "CARHLIP25072V012526",
      name: "Care Advantage High-Sum Plan",
      coverage: 5000000,
      premium: 26400,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 15,
      benefits:
        "Ultra-high ₹50,00,000 base cover for comprehensive tertiary care\nCovers robotic surgery, stem cell therapy, and organ transplant\n60 days pre and 180 days post-hospitalization expenses\nOptional global coverage for specified critical illnesses",
      exclusions: "30-day initial waiting period and 36-month PED waiting.",
      terms: "Single private A/C room with zero sub-limits on ICU.",
      eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 400000 },
      product_details: {
        coverType: "High-Sum Family Floater",
        csr: "97.20%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "0% Co-pay",
        claimProcess: "Dedicated Care concierge pre-authorization.",
      },
    },
    {
      cat: "Health Insurance",
      uin: "CARHLIP25073V012526",
      name: "Care Freedom Diabetes & Cardiac Plan",
      coverage: 1000000,
      premium: 21900,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 14,
      benefits:
        "Designed for individuals with Type-2 diabetes, hypertension, or high BMI\nReduced 24-month pre-existing disease waiting period\nAnnual comprehensive health check-up including HbA1c and lipid profile\nHome care and dialysis expenses covered",
      exclusions: "20% mandatory co-payment across claims; 30-day initial waiting.",
      terms: "No pre-policy medical check-up required for entry.",
      eligibility_rules: { minAge: 18, maxAge: 70, minIncome: 200000 },
      product_details: {
        coverType: "Chronic Condition Health Plan",
        csr: "97.20%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "20% Co-pay",
        claimProcess: "24,800+ cashless hospital network.",
      },
    },
    {
      cat: "Health Insurance",
      uin: "CARHLIP25074V012526",
      name: "Care Heart Comprehensive Cardiac Plan",
      coverage: 1500000,
      premium: 23800,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 15,
      benefits:
        "Covers individuals with pre-existing heart conditions or prior angioplasty/CABG\nCovers 16 cardiac procedures plus all non-cardiac hospitalizations\nAnnual cardiac health check-up including ECG and Echo\nAutomatic recharge of sum insured",
      exclusions: "90-day initial waiting period for cardiac hospitalization.",
      terms: "24-month pre-existing cardiac waiting reduced on renewal.",
      eligibility_rules: { minAge: 18, maxAge: 75, minIncome: 250000 },
      product_details: {
        coverType: "Cardiac Specialty Health Plan",
        csr: "97.20%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "0% Co-pay",
        claimProcess: "Priority cardiac hospital cashless desk.",
      },
    },
    {
      cat: "Travel Insurance",
      uin: "CARTRVP25075V012526",
      name: "Care Explore International Travel",
      coverage: 6500000,
      premium: 4150,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 17,
      benefits:
        "Overseas medical, emergency dental, and air evacuation cover\nCovers trip cancellation, flight delay, loss of passport, and baggage loss\nAutomatic extension up to 30 days during hospitalization\nCashless outpatient and inpatient billing worldwide",
      exclusions: "Pre-existing ailments except life-threatening emergency stabilization.",
      terms: "Instant digital certificate valid for all embassies.",
      eligibility_rules: { minAge: 18, maxAge: 70, minIncome: 200000 },
      product_details: {
        coverType: "International Multi-Trip",
        csr: "97.20%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "USD 100 deductible",
        claimProcess: "24x7 global toll-free travel desk.",
      },
    },
    {
      cat: "Travel Insurance",
      uin: "CARTRVP25076V012526",
      name: "Care Student Explore Overseas",
      coverage: 7000000,
      premium: 6500,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 16,
      benefits:
        "Covers tuition fee loss on study interruption and sponsor protection\nMental health counseling, maternity complication, and sports injury cover\n2-way compassionate visit ticket for parents",
      exclusions: "Routine optical check-ups and elective cosmetic procedures.",
      terms: "Accepted by US, UK, EU, and Australian universities.",
      eligibility_rules: { minAge: 18, maxAge: 35, minIncome: 0 },
      product_details: {
        coverType: "Global Student Travel",
        csr: "97.20%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "USD 100 deductible",
        claimProcess: "Global campus network cashless billing.",
      },
    },
    {
      cat: "Personal Accident Insurance",
      uin: "CARPACP25077V012526",
      name: "Care Secure Personal Accident Shield",
      coverage: 3500000,
      premium: 3750,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 16,
      benefits:
        "100% death and permanent total disability compensation\nChild higher education grant and home/vehicle modification benefit\nWeekly income replacement up to ₹20,000/week for temporary disablement\nAccidental hospitalization medical cover up to ₹2,00,000",
      exclusions: "Self-harm, intoxication, and hazardous professional sports.",
      terms: "Worldwide 24x7 accidental coverage.",
      eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 200000 },
      product_details: {
        coverType: "24x7 Personal Accident",
        csr: "97.20%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "0% Co-pay",
        claimProcess: "Digital claim settlement in 7 days.",
      },
    },
  ],

  // 8. Kotak Mahindra Life (6 policies across Life, Health, Personal Accident)
  KOTAKLIFE: [
    {
      cat: "Life Insurance",
      uin: "KOTLIFP25081V012526",
      name: "Kotak e-Term Pure Protection",
      coverage: 10000000,
      premium: 13200,
      term_months: 300,
      free_look_days: 30,
      commission_rate: 16,
      benefits:
        "Affordable pure term cover up to age 75 with Life, Life Plus, and Life Secure options\nStep-up option to increase cover on marriage or childbirth without medicals\nPayout flexibility: lump sum, recurring monthly income, or both",
      exclusions: "Suicide within 12 months from date of commencement.",
      terms: "Lower rates for non-tobacco users and female lives.",
      eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 300000 },
      product_details: {
        coverType: "Pure Term Life",
        csr: "98.82%",
        paymentFrequency: "Yearly / Half-Yearly",
        gstPercent: 18,
        copayText: "Lump Sum or Income",
        claimProcess: "Dedicated Kotak Life claim concierge.",
      },
    },
    {
      cat: "Life Insurance",
      uin: "KOTLIFP25082V012526",
      name: "Kotak Guaranteed Fortune Builder",
      coverage: 2200000,
      premium: 58000,
      term_months: 180,
      free_look_days: 15,
      commission_rate: 15,
      benefits:
        "Guaranteed maturity lump sum or guaranteed annual income payouts\nLife risk cover equal to 10x annualized premium\nGuaranteed additions starting from the 1st policy year",
      exclusions: "Standard 12-month suicide clause.",
      terms: "Loan facility available once policy acquires surrender value.",
      eligibility_rules: { minAge: 18, maxAge: 60, minIncome: 350000 },
      product_details: {
        coverType: "Guaranteed Endowment Savings",
        csr: "98.82%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "Guaranteed Maturity Value",
        claimProcess: "Direct electronic maturity credit.",
      },
    },
    {
      cat: "Life Insurance",
      uin: "KOTLIFP25083V012526",
      name: "Kotak Gen2Gen Protect Whole Life",
      coverage: 6000000,
      premium: 49200,
      term_months: 360,
      free_look_days: 15,
      commission_rate: 15,
      benefits:
        "Intergenerational protection transferring cover to child after age 60/65\n100% return of total premiums paid option at age 60\nTax-free legacy corpus under Section 10(10D)",
      exclusions: "12-month suicide clause.",
      terms: "Flexible limited pay terms of 10 or 15 years.",
      eligibility_rules: { minAge: 18, maxAge: 55, minIncome: 400000 },
      product_details: {
        coverType: "Whole Life Multi-Generation",
        csr: "98.82%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "Whole Life Transferable",
        claimProcess: "Relationship manager assisted claim desk.",
      },
    },
    {
      cat: "Life Insurance",
      uin: "KOTLIFP25084V012526",
      name: "Kotak Premier Income Plan",
      coverage: 2500000,
      premium: 44800,
      term_months: 240,
      free_look_days: 15,
      commission_rate: 14,
      benefits:
        "Guaranteed annual income of 9% to 12% of basic sum assured after PPT\nMaturity lump sum with accrued reversionary and terminal bonuses\nTax benefits under Section 80C and 10(10D)",
      exclusions: "Suicide within first 12 months.",
      terms: "8-year, 10-year, or 12-year premium payment terms.",
      eligibility_rules: { minAge: 18, maxAge: 55, minIncome: 300000 },
      product_details: {
        coverType: "Participating Income & Maturity",
        csr: "98.82%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "Annual Guaranteed Income + Bonus",
        claimProcess: "Automated annual NACH income credits.",
      },
    },
    {
      cat: "Health Insurance",
      uin: "KOTHLIP25085V012526",
      name: "Kotak Health Shield Critical & Cardiac",
      coverage: 2000000,
      premium: 11400,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 15,
      benefits:
        "Covers cardiac, cancer, neuro, and liver/kidney critical conditions\nEarly-stage 25% payout + Major-stage 100% payout + 100% loss of income benefit\nPremium waiver for remaining term on early stage claim",
      exclusions: "90-day initial waiting period and 30-day survival clause.",
      terms: "Tax deduction under Section 80D.",
      eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 250000 },
      product_details: {
        coverType: "Comprehensive Critical Health Shield",
        csr: "98.82%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "Fixed Benefit Payout",
        claimProcess: "10-day NEFT payout upon diagnostic verification.",
      },
    },
    {
      cat: "Personal Accident Insurance",
      uin: "KOTPACP25086V012526",
      name: "Kotak Accident & Disability Care",
      coverage: 3000000,
      premium: 3250,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 15,
      benefits:
        "100% sum insured payout for accidental death or permanent total disablement\nPermanent partial disablement proportional payout\nAccidental medical reimbursement and ambulance benefit",
      exclusions: "Self-injury, DUI, and high-risk professional racing.",
      terms: "24x7 worldwide protection.",
      eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 200000 },
      product_details: {
        coverType: "Personal Accident Shield",
        csr: "98.82%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "0% Co-pay",
        claimProcess: "Online document upload with 7-day settlement.",
      },
    },
  ],

  // 9. Go Digit (9 policies across Vehicle, Health, Travel, Home, Personal Accident)
  DIGIT: [
    {
      cat: "Vehicle Insurance",
      uin: "DIGMOTP25091V012526",
      name: "Digit Private Car Zero-Dep D2C",
      coverage: 1100000,
      premium: 13100,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 12,
      benefits:
        "Zero depreciation + consumables + return-to-invoice protection\nSmartphone self-inspection claim settlement with zero paperwork\n6,400+ cashless garages with 6-month repair warranty\n24x7 roadside assistance across India",
      exclusions: "Unlicensed driving, DUI, or racing/speed testing.",
      terms: "Doorstep pickup, repair, and drop at partner garages.",
      eligibility_rules: { vehicleAgeMaxYears: 5, vehicleType: "Four-Wheeler" },
      product_details: {
        coverType: "Comprehensive Car + Zero Dep",
        csr: "97.80%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "₹1,000 compulsory deductible",
        claimProcess: "Audio-visual smartphone claim approval in 7 minutes.",
        cashlessGarages: "6,400+",
      },
    },
    {
      cat: "Vehicle Insurance",
      uin: "DIGMOTP25092V012526",
      name: "Digit Two-Wheeler Instant Shield",
      coverage: 145000,
      premium: 2290,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 10,
      benefits:
        "Covers accident, fire, theft, flood, and third-party liability\nZero-depreciation option and ₹15,00,000 PA owner-driver cover\nPay-as-you-drive mileage discount available",
      exclusions: "Riding without helmet/valid DL or general wear and tear.",
      terms: "Instant digital policy copy in 60 seconds.",
      eligibility_rules: { vehicleAgeMaxYears: 10, vehicleType: "Two-Wheeler" },
      product_details: {
        coverType: "Comprehensive Two-Wheeler",
        csr: "97.80%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "₹100 compulsory deductible",
        claimProcess: "Paperless self-inspection claim flow.",
      },
    },
    {
      cat: "Vehicle Insurance",
      uin: "DIGMOTP25093V012526",
      name: "Digit Electric Car Battery Protect",
      coverage: 1800000,
      premium: 21800,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 12,
      benefits:
        "Dedicated lithium-ion EV battery pack & BMS protection against water/surge\nCovers home & portable EV charging cable and wall-box unit\nFlatbed towing assistance to nearest fast-charging station",
      exclusions: "Manufacturer recall defects and unauthorized battery modification.",
      terms: "Zero depreciation applies to high-voltage battery assembly up to 5 years.",
      eligibility_rules: { vehicleAgeMaxYears: 5, vehicleType: "EV / Commercial" },
      product_details: {
        coverType: "EV Comprehensive + Battery Protect",
        csr: "97.80%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "₹1,000 compulsory deductible",
        claimProcess: "EV specialist garage cashless repairs.",
      },
    },
    {
      cat: "Health Insurance",
      uin: "DIGHLIP25094V012526",
      name: "Digit Health Care Plus Double Wallet",
      coverage: 1500000,
      premium: 17400,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 15,
      benefits:
        "Zero room rent capping and zero disease-wise sub-limits\nUnlimited 100% sum insured backup for unrelated & related claims\n10% to 50% cumulative bonus up to 100% even if minor claim made\n16,400+ cashless hospitals nationwide",
      exclusions:
        "30-day initial waiting period and 36-month PED waiting\n24-month listed ailment waiting period",
      terms: "Covers psychiatric hospitalization, modern treatments, and road ambulance.",
      eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 250000 },
      product_details: {
        coverType: "Individual / Family Floater",
        csr: "97.80%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "0% Co-pay",
        claimProcess: "Paperless digital claim tracking with 2-hour cashless SLA.",
        networkHospitals: "16,400+",
      },
    },
    {
      cat: "Health Insurance",
      uin: "DIGHLIP25095V012526",
      name: "Digit Aarogya Sanjeevani Family",
      coverage: 500000,
      premium: 7800,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 12,
      benefits:
        "IRDAI standardized affordable health protection plan\nCovers hospitalization, ICU up to ₹10,000/day, cataract, and AYUSH\n5% cumulative bonus per claim-free year up to 50%",
      exclusions: "Standard 5% mandatory co-payment across all claims.",
      terms: "Uniform standardized policy wordings.",
      eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 100000 },
      product_details: {
        coverType: "Standardized Family Floater",
        csr: "97.80%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "5% Mandatory Co-pay",
        claimProcess: "Cashless across 16,400+ hospitals.",
      },
    },
    {
      cat: "Travel Insurance",
      uin: "DIGTRVP25096V012526",
      name: "Digit On-The-Move International Travel",
      coverage: 5500000,
      premium: 3650,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 16,
      benefits:
        "Zero-deductible flight delay & missed connection automatic payout\nEmergency overseas hospitalization up to USD 100,000\nCovers adventure sports, passport loss, and checked baggage delay",
      exclusions: "Pre-existing diseases except emergency life-saving intervention.",
      terms: "Instant WhatsApp & email policy kit with embassy certificate.",
      eligibility_rules: { minAge: 18, maxAge: 70, minIncome: 200000 },
      product_details: {
        coverType: "International Travel",
        csr: "97.80%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "USD 50 medical deductible",
        claimProcess: "Real-time flight tracking automatic delay credit.",
      },
    },
    {
      cat: "Travel Insurance",
      uin: "DIGTRVP25097V012526",
      name: "Digit Domestic Flight & Trip Protect",
      coverage: 800000,
      premium: 1250,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 15,
      benefits:
        "Automatic payout on domestic flight delays exceeding 90 minutes\nTrip cancellation, missed flight, and emergency medical cover\nBaggage loss and hotel cancellation protection",
      exclusions: "Weather disruptions known prior to booking.",
      terms: "Valid across all domestic airlines and trains for 12 months.",
      eligibility_rules: { minAge: 18, maxAge: 75, minIncome: 100000 },
      product_details: {
        coverType: "Domestic Annual Travel",
        csr: "97.80%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "0% Co-pay",
        claimProcess: "Automated PNR-linked claim settlement.",
      },
    },
    {
      cat: "Home Insurance",
      uin: "DIGHOMP25098V012526",
      name: "Digit Sweet Home Structure & Contents",
      coverage: 4000000,
      premium: 3900,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 15,
      benefits:
        "All-risk protection for house structure, furniture, electronics, and jewellery\nCovers fire, earthquake, flood, storm, burglary, and accidental breakage\nAlternative accommodation rent up to ₹25,000/month",
      exclusions: "Wear and tear, gradual leakage, and unoccupied premises > 30 days.",
      terms: "Quick smartphone video inspection for high-value contents.",
      eligibility_rules: { minAge: 18, maxAge: 75, minIncome: 200000 },
      product_details: {
        coverType: "Home Building + Contents",
        csr: "97.80%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "₹5,000 excess",
        claimProcess: "Video survey claim approval within 24 hours.",
      },
    },
    {
      cat: "Personal Accident Insurance",
      uin: "DIGPACP25099V012526",
      name: "Digit Personal Accident 360",
      coverage: 2500000,
      premium: 2800,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 16,
      benefits:
        "100% accidental death and permanent total disability payout\nBroken bones, burns, coma, and weekly temporary disability allowance\nAccidental OPD and ambulance charges covered",
      exclusions: "Self-injury, DUI, and professional extreme sports.",
      terms: "24x7 global cover with instant digital issuance.",
      eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 150000 },
      product_details: {
        coverType: "24x7 Personal Accident",
        csr: "97.80%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "0% Co-pay",
        claimProcess: "100% digital paperless claims.",
      },
    },
  ],

  // 10. New India Assurance (8 policies across Health, Vehicle, Home, Travel, Personal Accident)
  NEWINDIA: [
    {
      cat: "Health Insurance",
      uin: "NIAHLIP25101V012526",
      name: "New India Premier Mediclaim",
      coverage: 1500000,
      premium: 19800,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 13,
      benefits:
        "PSU backed comprehensive hospitalization across 12,000+ hospitals\nCovers maternity, cataract, robotic surgery, and AYUSH treatment\nPre (30 days) and Post (60 days) hospitalization expenses\nNo-claim cumulative bonus up to 50%",
      exclusions:
        "30-day initial waiting period and 36-month PED waiting\n24-month specific illness waiting period",
      terms: "Lifelong renewability with zone-based premium pricing.",
      eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 250000 },
      product_details: {
        coverType: "Individual / Family Floater",
        csr: "96.45%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "0% Co-pay",
        claimProcess: "Cashless TPA authorization at 12,000+ hospitals.",
        networkHospitals: "12,000+",
      },
    },
    {
      cat: "Health Insurance",
      uin: "NIAHLIP25102V012526",
      name: "New India Senior Citizen Mediclaim",
      coverage: 800000,
      premium: 22400,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 12,
      benefits:
        "Dedicated PSU mediclaim policy for Indian seniors aged 60–80\nReduced 18-month pre-existing disease waiting period\nCovers hypertension and diabetes complications with 10% add-on",
      exclusions: "10% mandatory co-payment on listed ailments.",
      terms: "Renewable lifelong after entry up to age 80.",
      eligibility_rules: { minAge: 60, maxAge: 80, minIncome: 150000 },
      product_details: {
        coverType: "Senior Citizen Health",
        csr: "96.45%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "10% Co-pay",
        claimProcess: "Cashless and branch reimbursement support.",
      },
    },
    {
      cat: "Vehicle Insurance",
      uin: "NIAMOTP25103V012526",
      name: "New India Private Car Enhancement Cover",
      coverage: 950000,
      premium: 13200,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 11,
      benefits:
        "Comprehensive own damage + third party liability + nil depreciation\nEngine protect, consumables, and return-to-invoice add-ons available\nCashless repairs at 5,400+ PSU-empaneled workshops",
      exclusions: "Unlicensed driver, DUI, or consequential mechanical failure.",
      terms: "50% maximum No-Claim Bonus protection.",
      eligibility_rules: { vehicleAgeMaxYears: 7, vehicleType: "Four-Wheeler" },
      product_details: {
        coverType: "Comprehensive Four-Wheeler",
        csr: "96.45%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "₹1,000 compulsory deductible",
        claimProcess: "Branch surveyor and cashless garage settlement.",
        cashlessGarages: "5,400+",
      },
    },
    {
      cat: "Vehicle Insurance",
      uin: "NIAMOTP25104V012526",
      name: "New India Two-Wheeler Bharat Shield",
      coverage: 120000,
      premium: 2250,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 10,
      benefits:
        "Affordable bike and scooter protection against accident, theft, and flood\nMandatory ₹15,00,000 personal accident cover for owner-driver\nThird-party liability coverage as per Motor Vehicles Act",
      exclusions: "Driving without valid license or speed racing.",
      terms: "Instant online NCB transfer.",
      eligibility_rules: { vehicleAgeMaxYears: 12, vehicleType: "Two-Wheeler" },
      product_details: {
        coverType: "Comprehensive Two-Wheeler",
        csr: "96.45%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "₹100 compulsory deductible",
        claimProcess: "Fast digital assessment via New India app.",
      },
    },
    {
      cat: "Home Insurance",
      uin: "NIAHOMP25105V012526",
      name: "New India Bharat Griha Raksha Standard",
      coverage: 5000000,
      premium: 4100,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 13,
      benefits:
        "IRDAI standard home building and general contents insurance\nCovers fire, lightning, explosion, storm, flood, earthquake, and riot\nWaiver of underinsurance penalty up to 15%\nIncludes architect fees and debris removal up to 2% of claim",
      exclusions: "Gradual wear and tear, war, or home vacant > 30 days.",
      terms: "Automatic annual sum insured escalation of 10% for long-term policies.",
      eligibility_rules: { minAge: 18, maxAge: 80, minIncome: 200000 },
      product_details: {
        coverType: "Standardized Home & Contents",
        csr: "96.45%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "₹10,000 excess for natural calamities",
        claimProcess: "Licensed PSU loss assessor survey within 48 hours.",
      },
    },
    {
      cat: "Home Insurance",
      uin: "NIAHOMP25106V012526",
      name: "New India Householders Package Policy",
      coverage: 3000000,
      premium: 3450,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 13,
      benefits:
        "Multi-section home policy covering fire, burglary, all-risk jewellery, and TV/appliances\nCovers plate glass, baggage during domestic travel, and public liability",
      exclusions: "Unexplained disappearance or damage due to defective wiring.",
      terms: "Requires itemized list for valuables above ₹1,00,000.",
      eligibility_rules: { minAge: 18, maxAge: 75, minIncome: 200000 },
      product_details: {
        coverType: "Multi-Section Householders",
        csr: "96.45%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "₹2,500 standard deductible",
        claimProcess: "Branch claim processing across 1,600+ offices.",
      },
    },
    {
      cat: "Travel Insurance",
      uin: "NIATRVP25107V012526",
      name: "New India Overseas Mediclaim Travel",
      coverage: 5000000,
      premium: 3900,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 14,
      benefits:
        "Overseas emergency illness & accident hospitalization cover\nEmergency dental, medical evacuation, baggage loss, and flight delay\nAccepted across Schengen, USA, UK, and Asia-Pacific embassies",
      exclusions: "Pre-existing ailments unless urgent life-saving stabilization.",
      terms: "Instant digital issuance for corporate and leisure travellers.",
      eligibility_rules: { minAge: 18, maxAge: 70, minIncome: 200000 },
      product_details: {
        coverType: "Overseas Travel Medical",
        csr: "96.45%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "USD 100 deductible",
        claimProcess: "International TPA cashless assistance.",
      },
    },
    {
      cat: "Personal Accident Insurance",
      uin: "NIAPACP25108V012526",
      name: "New India Rasta Aapatti & Personal Shield",
      coverage: 2000000,
      premium: 2400,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 14,
      benefits:
        "100% compensation on accidental death or permanent total disablement\nWeekly compensation up to 1% of sum insured for temporary disablement\nChildren education bonus and carriage of dead body expenses",
      exclusions: "Suicide, intoxication, and hazardous adventure sports.",
      terms: "5% cumulative bonus per claim-free year up to 50%.",
      eligibility_rules: { minAge: 18, maxAge: 70, minIncome: 150000 },
      product_details: {
        coverType: "Individual / Family Personal Accident",
        csr: "96.45%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "0% Co-pay",
        claimProcess: "Direct branch & digital claim settlement.",
      },
    },
  ],

  // 11. Aditya Birla Health (7 policies across Health, Personal Accident, Travel)
  ADITYABIRLA: [
    {
      cat: "Health Insurance",
      uin: "ABHHLIP25111V012526",
      name: "Aditya Birla Activ One Max",
      coverage: 2000000,
      premium: 23400,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 16,
      benefits:
        "100% HealthReturns: earn up to 100% of premium back via Active Dayz fitness tracking\nSuper Reload: unlimited 100% restoration for related & unrelated illnesses\nSuper Credit: 100% bonus every year up to 500% regardless of claims\nClaim Protect covers all non-medical consumables\nZero room rent limit across 11,000+ cashless hospitals",
      exclusions:
        "30-day initial waiting period and 36-month PED waiting\n24-month specific illness waiting period",
      terms: "Lifelong renewability with Chronic Care Day-1 add-on.",
      eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 300000 },
      product_details: {
        coverType: "Wellness-Linked Family Floater",
        csr: "97.60%",
        paymentFrequency: "Yearly / Multi-Year",
        gstPercent: 18,
        copayText: "0% Co-pay",
        claimProcess: "Cashless pre-authorization within 2 hours via Activ Health app.",
        networkHospitals: "11,000+",
      },
    },
    {
      cat: "Health Insurance",
      uin: "ABHHLIP25112V012526",
      name: "Aditya Birla Activ One VYTL Chronic Care",
      coverage: 1500000,
      premium: 21200,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 15,
      benefits:
        "Day-1 coverage for Asthma, Blood Pressure, Cholesterol, and Diabetes\nZero waiting period for declared chronic lifestyle ailments\nChronic Management Program with subsidized diagnostic tests and doctor consults\n100% HealthReturns fitness cashback",
      exclusions: "30-day waiting for non-chronic acute infections; cosmetic procedures.",
      terms: "Includes dedicated health coach support.",
      eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 250000 },
      product_details: {
        coverType: "Day-1 Chronic Care Floater",
        csr: "97.60%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "0% Co-pay",
        claimProcess: "11,000+ cashless hospitals.",
      },
    },
    {
      cat: "Health Insurance",
      uin: "ABHHLIP25113V012526",
      name: "Aditya Birla Activ Fit Young Adult",
      coverage: 1000000,
      premium: 11800,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 15,
      benefits:
        "10% early-bird discount for buyers aged 18–35\n50% binge-free cumulative bonus every year up to 100%\nCovers modern treatments, maternity option, and OPD wellness vouchers",
      exclusions: "30-day initial waiting and 36-month PED waiting.",
      terms: "Zero medical tests up to age 40.",
      eligibility_rules: { minAge: 18, maxAge: 40, minIncome: 200000 },
      product_details: {
        coverType: "Young Adult Health",
        csr: "97.60%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "0% Co-pay",
        claimProcess: "Paperless Activ Health app claim upload.",
      },
    },
    {
      cat: "Health Insurance",
      uin: "ABHHLIP25114V012526",
      name: "Aditya Birla Super Top-Up Activ Assure",
      coverage: 3000000,
      premium: 6950,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 14,
      benefits:
        "High-value super top-up over ₹5,00,000 aggregate annual deductible\nCovers inpatient hospitalization, ICU, daycare, and organ transplant\n150% sum insured reload feature",
      exclusions: "Bills below aggregate annual deductible of ₹5,00,000.",
      terms: "Pairs cleanly with corporate group mediclaim.",
      eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 250000 },
      product_details: {
        coverType: "Super Top-Up",
        csr: "97.60%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "₹5,00,000 Aggregate Deductible",
        claimProcess: "Direct cashless coordination.",
      },
    },
    {
      cat: "Personal Accident Insurance",
      uin: "ABHPACP25115V012526",
      name: "Aditya Birla Activ Secure Personal Accident",
      coverage: 4000000,
      premium: 4200,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 16,
      benefits:
        "100% death and permanent total disability payout + 5% annual wellness bonus\nTemporary total disability weekly cash benefit up to 104 weeks\nBroken bones, burns, coma, and child education benefit included\nWorldwide 24x7 accident protection",
      exclusions: "Self-injury, substance abuse, and professional racing.",
      terms: "Includes EMI protection and trauma counseling.",
      eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 250000 },
      product_details: {
        coverType: "Comprehensive Personal Accident",
        csr: "97.60%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "0% Co-pay",
        claimProcess: "Fast-track digital claim verification.",
      },
    },
    {
      cat: "Personal Accident Insurance",
      uin: "ABHPACP25116V012526",
      name: "Aditya Birla Family Accident & Hospital Cash",
      coverage: 2000000,
      premium: 2900,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 15,
      benefits:
        "Family floater personal accident protection for self, spouse, and children\n₹3,000/day accidental hospitalization cash benefit\nCovers road, rail, air, and domestic accidental injuries",
      exclusions: "Natural sickness, suicide, and hazardous adventure sports.",
      terms: "Single policy covers entire nuclear family.",
      eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 150000 },
      product_details: {
        coverType: "Family Personal Accident",
        csr: "97.60%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "0% Co-pay",
        claimProcess: "App-based document submission.",
      },
    },
    {
      cat: "Travel Insurance",
      uin: "ABHTRVP25117V012526",
      name: "Aditya Birla Global Health & Travel Assist",
      coverage: 6000000,
      premium: 4300,
      term_months: 12,
      free_look_days: 15,
      commission_rate: 16,
      benefits:
        "Global emergency medical hospitalization & air ambulance evacuation\nFlight delay, trip cancellation, baggage loss, and passport loss cover\n24x7 multilingual international medical concierge",
      exclusions: "Travelling specifically for medical treatment or against physician advice.",
      terms: "Covers multi-trip leisure & business travel up to 45 days per trip.",
      eligibility_rules: { minAge: 18, maxAge: 70, minIncome: 250000 },
      product_details: {
        coverType: "Global Business & Leisure Travel",
        csr: "97.60%",
        paymentFrequency: "Yearly",
        gstPercent: 18,
        copayText: "USD 100 deductible",
        claimProcess: "Cashless overseas hospital billing.",
      },
    },
  ],
};

// ---------------------------------------------------------------------------
// 4. 49 UNIQUE AGENTS (24 approved, 12 pending, 7 rejected, 6 suspended)
//    All emails strictly <unique_name>@gmail.com, password = 'agent123'
// ---------------------------------------------------------------------------
const CITIES = [
  { city: "Mumbai", state: "Maharashtra", pin: "400051", street: "Bandra Kurla Complex" },
  { city: "Pune", state: "Maharashtra", pin: "411004", street: "Fergusson College Road" },
  { city: "Ahmedabad", state: "Gujarat", pin: "380054", street: "SG Highway, Bodakdev" },
  { city: "Surat", state: "Gujarat", pin: "395007", street: "VIP Road, Vesu" },
  { city: "Vadodara", state: "Gujarat", pin: "390007", street: "Alkapuri Main Road" },
  { city: "Rajkot", state: "Gujarat", pin: "360001", street: "Kalawad Road" },
  { city: "Bengaluru", state: "Karnataka", pin: "560001", street: "MG Road, Ashok Nagar" },
  { city: "Chennai", state: "Tamil Nadu", pin: "600006", street: "Nungambakkam High Road" },
  { city: "Hyderabad", state: "Telangana", pin: "500081", street: "HITEC City, Madhapur" },
  { city: "New Delhi", state: "Delhi", pin: "110001", street: "Connaught Place, Outer Circle" },
  { city: "Gurugram", state: "Haryana", pin: "122002", street: "DLF Cyber City, Phase 2" },
  { city: "Noida", state: "Uttar Pradesh", pin: "201301", street: "Sector 18 Commercial Hub" },
  { city: "Jaipur", state: "Rajasthan", pin: "302001", street: "MI Road, Panch Batti" },
  { city: "Indore", state: "Madhya Pradesh", pin: "452001", street: "AB Road, Vijay Nagar" },
  { city: "Kolkata", state: "West Bengal", pin: "700016", street: "Park Street" },
  { city: "Chandigarh", state: "Chandigarh", pin: "160017", street: "Sector 17-C" },
  { city: "Kochi", state: "Kerala", pin: "682016", street: "MG Road, Ravipuram" },
  { city: "Nagpur", state: "Maharashtra", pin: "440010", street: "Dharampeth, West High Court Road" },
  { city: "Lucknow", state: "Uttar Pradesh", pin: "226010", street: "Gomti Nagar, Vibhuti Khand" },
  { city: "Bhopal", state: "Madhya Pradesh", pin: "462011", street: "MP Nagar, Zone II" },
];

const AGENT_DEFINITIONS = [
  // 24 APPROVED AGENTS
  { name: "Aaraiv Kulkarni", agency: "Kulkarni Wealth & Risk Advisory", status: "approved" },
  { name: "Ananya Deshpande", agency: "Deshpande Insurance Consultants", status: "approved" },
  { name: "Rohan Chatterjee", agency: "Chatterjee FinProtect Partners", status: "approved" },
  { name: "Meera Subramanian", agency: "Subramanian Shield Advisory", status: "approved" },
  { name: "Siddharth Malhotra", agency: "Malhotra Risk & Wealth Desk", status: "approved" },
  { name: "Neha Rajpurohit", agency: "Rajpurohit Suraksha Solutions", status: "approved" },
  { name: "Karanveer Gill", agency: "Gill Assurance & FinServe", status: "approved" },
  { name: "Ishita Banerjee", agency: "Banerjee Family Protection Hub", status: "approved" },
  { name: "Devansh Parekh", agency: "Parekh Prime Insurance Brokers", status: "approved" },
  { name: "Pooja Venkataraman", agency: "Venkataraman Risk Advisors", status: "approved" },
  { name: "Nikhil Joshi", agency: "Joshi Comprehensive Cover Studio", status: "approved" },
  { name: "Tanvi Gokhale", agency: "Gokhale Assurance Partners", status: "approved" },
  { name: "Harshvardhan Rathore", agency: "Rathore Heritage Risk Advisory", status: "approved" },
  { name: "Shreya Menon", agency: "Menon Financial & Insurance Desk", status: "approved" },
  { name: "PranavBhatt", display: "Pranav Bhatt", agency: "Bhatt PolicyCare Consultants", status: "approved" },
  { name: "Divya Nambiar", agency: "Nambiar Shield Financial Services", status: "approved" },
  { name: "Varun Saxena", agency: "Saxena Capital & Risk Solutions", status: "approved" },
  { name: "Ritika Chawla", agency: "Chawla Suraksha Advisory", status: "approved" },
  { name: "Gaurav Agarwal", agency: "Agarwal Trust Insurance Hub", status: "approved" },
  { name: "Swati Tiwari", agency: "Tiwari Policy & Wealth Partners", status: "approved" },
  { name: "Abhishek Hegde", agency: "Hegde Coastal Risk Consultants", status: "approved" },
  { name: "Kavya Iyer", agency: "Iyer Protection & Planning Desk", status: "approved" },
  { name: "Manish Soni", agency: "Soni Assurance & Claims Advisory", status: "approved" },
  { name: "Nandini Rao", agency: "Rao FinGuard Insurance Services", status: "approved" },

  // 12 PENDING AGENTS
  { name: "Yashwant Trivedi", agency: "Trivedi Risk Planners", status: "pending" },
  { name: "Pallavi Patwardhan", agency: "Patwardhan Life & Health Desk", status: "pending" },
  { name: "Raghavendra Shetty", agency: "Shetty Coastal Assurance", status: "pending" },
  { name: "Sakshi Bhardwaj", agency: "Bhardwaj Financial Care", status: "pending" },
  { name: "Chinmay Modak", agency: "Modak Suraksha Consultants", status: "pending" },
  { name: "Aishwarya Kamath", agency: "Kamath Shield Advisors", status: "pending" },
  { name: "Vivek Upadhyay", agency: "Upadhyay Heritage Insurance", status: "pending" },
  { name: "Madhuri Sawant", agency: "Sawant Family Cover Studio", status: "pending" },
  { name: "Tushar Sengupta", agency: "Sengupta FinProtect Agency", status: "pending" },
  { name: "Priyanka Khatri", agency: "Khatri Risk & Protection Hub", status: "pending" },
  { name: "Saurabh Mishra", agency: "Mishra Assurance Consultants", status: "pending" },
  { name: "Bhavna Chauhan", agency: "Chauhan Trust Advisory", status: "pending" },

  // 7 REJECTED AGENTS
  {
    name: "Deepak Wagh",
    agency: "Wagh Direct Policy Desk",
    status: "rejected",
    reason: "Submitted IRDAI composite license certificate has expired on 2026-08-15 and requires renewal.",
  },
  {
    name: "Komal Ahluwalia",
    agency: "Ahluwalia Risk Services",
    status: "rejected",
    reason: "KYC PAN name mismatch against uploaded IRDAI Point-of-Sale Person registration record.",
  },
  {
    name: "Rajeshwar Sinha",
    agency: "Sinha Assurance Bureau",
    status: "rejected",
    reason: "Uploaded license document scan is illegible; please resubmit a clear PDF copy.",
  },
  {
    name: "Urvashi Jadeja",
    agency: "Jadeja Capital Protection",
    status: "rejected",
    reason: "IRDAI registration number could not be verified on the IIB intermediary portal.",
  },
  {
    name: "Hemant Vyas",
    agency: "Vyas Wealth Shield",
    status: "rejected",
    reason: "Incomplete agency address verification and missing cancelled cheque details.",
  },
  {
    name: "Sonalika Bose",
    agency: "Bose Financial Advisors",
    status: "rejected",
    reason: "Duplicate IRDAI license number detected against an existing deactivated entity.",
  },
  {
    name: "Maheshwar Naidu",
    agency: "Naidu Insurance Point",
    status: "rejected",
    reason: "Applicant failed mandatory compliance verification interview during onboarding audit.",
  },

  // 6 SUSPENDED AGENTS
  {
    name: "Kunal Phadke",
    agency: "Phadke Assurance Advisory",
    status: "suspended",
    reason: "Temporarily suspended pending audit of two disputed proposal disclosure declarations.",
  },
  {
    name: "Shraddha Kulkarni",
    agency: "Shraddha Shield Consultants",
    status: "suspended",
    reason: "Suspended due to non-submission of annual IRDAI continuing education renewal certificate.",
  },
  {
    name: "Nitin Deshmukh",
    agency: "Deshmukh Metro Risk Partners",
    status: "suspended",
    reason: "Account under compliance review for delayed customer query responses beyond 14-day SLA.",
  },
  {
    name: "Geetanjali Verma",
    agency: "Verma FinGuard Associates",
    status: "suspended",
    reason: "Temporarily paused pending bank IFSC re-verification for commission payout settlement.",
  },
  {
    name: "Ritesh Bhandari",
    agency: "Bhandari Protection Group",
    status: "suspended",
    reason: "Suspended for 30 days following customer complaint regarding policy term misrepresentation.",
  },
  {
    name: "Vandana Narayanan",
    agency: "Narayanan Risk & Cover Desk",
    status: "suspended",
    reason: "Temporarily suspended during mandatory quarterly KYC and address re-attestation.",
  },
];

// ---------------------------------------------------------------------------
// 5. 150 COMPLETELY UNIQUE CUSTOMER FULL NAMES (no overlap with agents/existing)
// ---------------------------------------------------------------------------
const CUSTOMER_FIRST_NAMES_M = [
  "Advait", "Akshay", "Alok", "Amey", "Aniket", "Aniruddha", "Arjun", "Aryan", "Ashish", "Atharva",
  "Bharat", "Bhavesh", "Chetan", "Darshan", "Dhruv", "Dinesh", "Eshan", "Gautam", "Girish", "Harish",
  "Himanshu", "Hrithik", "Ishan", "Jagdish", "Jayesh", "Kabir", "Kailash", "Kartik", "Kaushik", "Kiran",
  "Krish", "Lakshya", "Madhav", "Manoj", "Mayank", "Mihir", "Mohit", "Mukesh", "Nakul", "Narendra",
  "Neeraj", "Nilesh", "Nishant", "Omkar", "Pankaj", "Parth", "Pradeep", "Prakash", "Prashant", "Pratik",
  "Prem", "Punit", "Rajat", "Rakesh", "Ramesh", "Ranbir", "Ravi", "Rishabh", "Rohan", "Rohit",
  "Ronak", "Sagar", "Sahil", "Sandeep", "Sanjay", "Sarthak", "Satish", "Shailesh", "Shantanu", "Shubham",
  "Soham", "Subhash", "Sudhir", "Sumeet", "Sunil", "Suresh", "Tanmay", "Tejas", "Uday", "Umang",
];

const CUSTOMER_FIRST_NAMES_F = [
  "Aakanksha", "Aarti", "Aditi", "Akshata", "Alka", "Amrita", "Anjali", "Ankita", "Anupama", "Apoorva",
  "Archana", "Arpita", "Asmita", "Avani", "Barkha", "Bhagyashree", "Charu", "Chhavi", "Damini", "Deepa",
  "Deepali", "Devika", "Disha", "Ekta", "Falguni", "Garima", "Gayatri", "Gauri", "Harsha", "Hema",
  "Ira", "Jagruti", "Janaki", "Jaya", "Juhi", "Kajal", "Kalpana", "Kamini", "Kanika", "Karishma",
  "Kirti", "Kruti", "Lata", "Lavanya", "Leena", "Maitri", "Malati", "Mamta", "Manasi", "Mandira",
  "Meenal", "Mitali", "Monica", "Mrinal", "Namrata", "Navya", "Neelam", "Niharika", "Nisha", "Nivedita",
  "Nupur", "Padma", "Payal", "Prachi", "Pragati", "Pratibha", "Preeti", "Radhika", "Rajni", "Rashmi",
];

const CUSTOMER_LAST_NAMES = [
  "Apte", "Bansal", "Barot", "Bhatnagar", "Bhide", "Chakraborty", "Chaudhari", "Chitale", "Contractor", "Dalal",
  "Dandekar", "Datta", "Dave", "Desai", "Dewan", "Dhar", "Dixit", "Doshi", "Dwivedi", "Gandhi",
  "Ganguly", "Ghai", "Ghosh", "Goel", "Goswami", "Goyal", "Guha", "Gupta", "Halder", "Hingorani",
  "Inamdar", "Jadhav", "Jain", "Jaiswal", "Jhaveri", "Jog", "Juneja", "Kadam", "Kale", "Kalra",
  "Kamat", "Kapadia", "Kapoor", "Karkare", "Karlekar", "Kaul", "Kelkar", "Khandelwal", "Khanna", "Khare",
  "Kothari", "Kulkarni", "Lakhani", "Lal", "Lele", "Limaye", "Lohia", "Madan", "Mahajan", "Majumdar",
  "Makhija", "Malik", "Mallya", "Mandal", "Mangal", "Marathe", "Mathur", "Mazumdar", "Mehta", "Merchant",
  "Mistry", "Mitra", "Modi", "Mody", "Mohan", "Moorthy", "Mukherjee", "Mundra", "Murthy", "Nadkarni",
  "Nagpal", "Naik", "Nair", "Nanda", "Narang", "Natarajan", "Nayak", "Nigam", "Oak", "Oberoi",
  "Oza", "Padmanabhan", "Pai", "Panchal", "Pandey", "Pandit", "Panicker", "Paranjape", "Parikh", "Patel",
  "Pathak", "Patil", "Pawar", "Pendse", "Pillai", "Poddar", "Prabhu", "Pradhan", "Prasad", "Punjabi",
  "Puri", "Purohit", "Raghavan", "Raina", "Rajan", "Rajput", "Ramachandran", "Raman", "Rane", "Ranganathan",
  "Rastogi", "Rawat", "Ray", "Reddy", "Rege", "Roy", "Sabharwal", "Saha", "Sahni", "Sahu",
  "Salvi", "Samant", "Sane", "Sanghvi", "Sankaran", "Sanyal", "Sapre", "Saraf", "Saran", "Sarkar",
  "Sastry", "Sathe", "Saxena", "Sen", "Seth", "Sethi", "Shah", "Shankar", "Sharma", "Shastri",
];

function generate150UniqueCustomers(forbiddenNamesSet) {
  const customers = [];
  const usedNames = new Set(forbiddenNamesSet);
  const usedEmails = new Set();

  const occupations = [
    { occ: "Senior Software Engineer", emp: "Infosys Limited", income: 1650000, edu: "B.Tech" },
    { occ: "Chartered Accountant", emp: "Deloitte Haskins & Sells LLP", income: 2100000, edu: "Chartered Accountant" },
    { occ: "Product Manager", emp: "Tata Consultancy Services", income: 2400000, edu: "MBA" },
    { occ: "Consultant Physician", emp: "Apollo Hospitals Enterprise", income: 2800000, edu: "MD Medicine" },
    { occ: "Proprietor - Textiles", emp: "Self-Employed Business", income: 1450000, edu: "B.Com" },
    { occ: "Operations Lead", emp: "Larsen & Toubro Limited", income: 1320000, edu: "B.E. Mechanical" },
    { occ: "Assistant Professor", emp: "Symbiosis International University", income: 960000, edu: "Ph.D" },
    { occ: "Bank Branch Manager", emp: "HDFC Bank Limited", income: 1580000, edu: "MBA Finance" },
    { occ: "Civil Architect", emp: "Studio Urban Design LLP", income: 1200000, edu: "B.Arch" },
    { occ: "Supply Chain Analyst", emp: "Mahindra Logistics Limited", income: 880000, edu: "BBA" },
    { occ: "Retired Government Officer", emp: "Pensioner", income: 620000, edu: "M.A." },
    { occ: "UI/UX Design Lead", emp: "Wipro Digital", income: 1400000, edu: "B.Des" },
  ];

  const bloodGroups = ["A+", "B+", "O+", "AB+", "A-", "B-", "O-"];

  for (let i = 0; i < 150; i++) {
    const isFemale = i % 2 === 1;
    const firstPool = isFemale ? CUSTOMER_FIRST_NAMES_F : CUSTOMER_FIRST_NAMES_M;
    const firstIdx = Math.floor(i / 2) % firstPool.length;
    const first = firstPool[firstIdx];

    // Pick a unique last name for each customer (150 distinct last names available!)
    let lastIdx = i % CUSTOMER_LAST_NAMES.length;
    let last = CUSTOMER_LAST_NAMES[lastIdx];
    let fullName = `${first} ${last}`;
    let email = slugEmail(fullName);

    let step = 1;
    while (usedNames.has(fullName.toLowerCase()) || usedEmails.has(email)) {
      last = CUSTOMER_LAST_NAMES[(lastIdx + step) % CUSTOMER_LAST_NAMES.length];
      fullName = `${first} ${last}`;
      email = slugEmail(fullName);
      step++;
    }

    usedNames.add(fullName.toLowerCase());
    usedEmails.add(email);

    const cityMeta = CITIES[i % CITIES.length];
    const occMeta = occupations[i % occupations.length];
    const age = occMeta.occ.startsWith("Retired") ? 61 + (i % 9) : 23 + ((i * 3) % 36);
    const birthYear = 2026 - age;
    const birthMonth = String((i % 12) + 1).padStart(2, "0");
    const birthDay = String(((i * 3) % 28) + 1).padStart(2, "0");
    const dob = `${birthYear}-${birthMonth}-${birthDay}`;

    customers.push({
      firstName: first,
      lastName: last,
      name: fullName,
      email,
      mobile: `97${String(10000001 + i).padStart(8, "0")}`,
      gender: isFemale ? "Female" : "Male",
      age,
      dob,
      maritalStatus: age >= 28 ? "Married" : "Single",
      bloodGroup: bloodGroups[i % bloodGroups.length],
      city: cityMeta.city,
      state: cityMeta.state,
      pincode: cityMeta.pin,
      address: `${101 + (i % 80)}, ${cityMeta.street}, ${cityMeta.city}, ${cityMeta.state} - ${cityMeta.pin}`,
      occupation: occMeta.occ,
      employer: occMeta.emp,
      income: occMeta.income + (i % 5) * 50000,
      education: occMeta.edu,
      panNumber: `${first.slice(0, 3).toUpperCase()}P${last[0].toUpperCase()}${String(1000 + i)}K`,
      aadhaarLast4: String(4000 + i),
    });
  }

  return customers;
}

// ---------------------------------------------------------------------------
// 6. FULL FORM DATA & REQUIREMENTS BUILDERS
// ---------------------------------------------------------------------------
function buildCustomerRequirements(c, assignedCats) {
  const types = Array.from(new Set(assignedCats.map((cat) => cat.replace(/\s*Insurance$/i, "").trim())));
  return {
    types,
    age: c.age,
    income: c.income,
    gender: c.gender,
    city: c.city,
    health: {
      planType: c.maritalStatus === "Married" ? "Family Floater" : "Individual",
      membersCount: c.maritalStatus === "Married" ? 3 : 1,
      hasPed: c.age > 55,
      pedDetails: c.age > 55 ? "Controlled mild hypertension" : "None",
    },
    vehicle: {
      type: c.age % 3 === 0 ? "Two-Wheeler" : "Four-Wheeler",
      age: (c.age % 4) + 1,
      fuelType: c.age % 5 === 0 ? "Electric" : "Petrol",
    },
    life: {
      isSmoker: false,
      coverGoal: "Family Income Replacement & Mortgage Protection",
      desiredTermYears: 20,
    },
    travel: {
      destinationRegion: "Worldwide excluding USA/Canada",
      tripFrequency: "Annual Multi-Trip",
    },
    home: {
      ownership: "Owned Apartment",
      propertyAgeYears: 5,
    },
    notes: `Comprehensive advisory profile prepared for ${c.name} in ${c.city}, ${c.state}.`,
  };
}

function buildDetailedFormData(c, policy, catName, paymentFreq, appDate) {
  const isMarried = c.maritalStatus === "Married";
  const nomineeName = isMarried ? `Spouse of ${c.firstName} ${c.lastName}` : `Parent of ${c.firstName} ${c.lastName}`;
  const nomineeRelation = isMarried ? "Spouse" : "Parent";
  const base = {
    title: c.gender === "Female" ? (isMarried ? "Mrs." : "Ms.") : "Mr.",
    firstName: c.firstName,
    middleName: "",
    lastName: c.lastName,
    gender: c.gender,
    dob: c.dob,
    age: String(c.age),
    maritalStatus: c.maritalStatus,
    nationality: "Indian",
    residentialStatus: "Resident Indian",
    education: c.education,
    occupationType: c.occupation === "Proprietor - Textiles" ? "Self-Employed" : c.age >= 60 ? "Retired" : "Salaried",
    designation: c.occupation,
    employerName: c.employer,
    annualIncome: String(c.income),
    sourceOfIncome: c.age >= 60 ? "Pension & Investments" : "Salary / Business Income",
    incomeProofType: "ITR / Form 16",
    mobile: c.mobile,
    email: c.email,
    address: c.address,
    city: c.city,
    district: c.city,
    state: c.state,
    pinCode: c.pincode,
    permanentSame: true,
    pan: c.panNumber,
    aadhaar: `XXXX-XXXX-${c.aadhaarLast4}`,
    idProofType: "PAN Card",
    addressProofType: "Aadhaar Card",
    nomineeName,
    nomineeRelation,
    nomineeGender: c.gender === "Female" ? "Male" : "Female",
    nomineeDob: `${Number(c.dob.slice(0, 4)) - (isMarried ? 1 : -26)}-06-15`,
    nomineeMobile: c.mobile,
    nomineeAddress: c.address,
    sharePercent: "100",
    bankName: "HDFC Bank Limited",
    branch: `${c.city} Main Branch`,
    accountHolderName: c.name,
    accountNumber: `50100${c.aadhaarLast4}8821`,
    ifscCode: "HDFC0000104",
    planName: policy.name,
    sumInsured: String(policy.coverage),
    policyTerm: policy.term_months >= 12 && policy.term_months % 12 === 0 ? `${policy.term_months / 12} Years` : `${policy.term_months} Months`,
    paymentFrequency: paymentFreq,
    policyStartDate: formatDateYmd(appDate),
    existingPolicy: "No",
    declTruth: true,
    declTerms: true,
    declDpdp: true,
    eSignName: c.name,
    eSignPlace: c.city,
    eSignDate: formatDateYmd(appDate),
  };

  const lowerCat = catName.toLowerCase();
  if (lowerCat.includes("health")) {
    base.health = {
      planType: isMarried ? "Family Floater" : "Individual",
      membersCount: isMarried ? "3" : "1",
      memberNames: c.name,
      memberRelations: "Self",
      memberGenders: c.gender,
      memberDobs: c.dob,
      bloodGroup: c.bloodGroup,
      heightCm: c.gender === "Female" ? "162" : "174",
      weightKg: c.gender === "Female" ? "58" : "74",
      ped: c.age > 55 ? "Mild Hypertension" : "None",
      smoking: "No",
      alcohol: "No",
      tobacco: "No",
      hospitalizedLast4Yrs: "No",
      previousClaims: "No",
      previousRejection: "No",
      hazardousOccupation: "No",
      preMedicalConsent: true,
    };
  } else if (lowerCat.includes("vehicle")) {
    const isTwoWheeler = String(policy.eligibility_rules?.vehicleType || "").toLowerCase().includes("two");
    base.vehicle = {
      vehicleType: isTwoWheeler ? "Two-Wheeler" : "Private Car",
      makeModel: isTwoWheeler ? "Honda Activa 6G Deluxe" : "Hyundai Creta SX(O) IVT",
      mfgYear: "2024",
      fuelType: String(policy.eligibility_rules?.vehicleType || "").toLowerCase().includes("ev") ? "Electric" : "Petrol",
      regNumber: `${c.state.slice(0, 2).toUpperCase()}-01-PK-${c.aadhaarLast4}`,
      engineNumber: `ENG${c.aadhaarLast4}88912`,
      chassisNumber: `CHS${c.aadhaarLast4}991045`,
      ncbPercent: "20%",
      previousInsurer: "Self Renewal",
    };
  } else if (lowerCat.includes("life")) {
    base.life = {
      isSmoker: "No",
      occupation: base.occupationType,
      payoutMode: "Lump Sum + Monthly Income",
      coverOption: "Level Term",
      existingLifeCover: "0",
      familyLongevity: "Good",
    };
  } else if (lowerCat.includes("travel")) {
    base.travel = {
      destination: "United Kingdom & Schengen Area",
      tripType: "Annual Multi-Trip",
      passportNumber: `Z${c.aadhaarLast4}112`,
      departureDate: formatDateYmd(addDays(appDate, 15)),
      returnDate: formatDateYmd(addDays(appDate, 30)),
      preExistingCondition: "None",
    };
  } else if (lowerCat.includes("home")) {
    base.home = {
      propertyType: "Residential Flat / Apartment",
      ownershipStatus: "Self-Owned",
      builtUpAreaSqFt: "1350",
      constructionType: "RCC Pucca Structure",
      yearOfConstruction: "2021",
      securityFeatures: "24x7 Gated Security & CCTV",
    };
  } else {
    base.personalAccident = {
      riskClass: "Class I - Administrative / Professional",
      existingAccidentCover: "0",
      adventureSportsParticipation: "No",
      weeklyBenefitOpted: "Yes",
    };
  }

  return base;
}

// ---------------------------------------------------------------------------
// MAIN SEED EXECUTION
// ---------------------------------------------------------------------------
(async () => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    console.log("Connected to PostgreSQL. Starting comprehensive seed...");

    // 0. Ensure admin & active settings exist
    const adminRes = await client.query(`SELECT id, email FROM users WHERE role = 'admin' ORDER BY id ASC LIMIT 1`);
    const adminId = adminRes.rows[0]?.id;
    if (!adminId) throw new Error("No admin user found in database.");

    const settingRes = await client.query(`SELECT * FROM settings ORDER BY id DESC LIMIT 1`);
    let setting = settingRes.rows[0];
    if (!setting) {
      const insSet = await client.query(
        `INSERT INTO settings (platform_charge_rate, gst_rate, tds_rate, registration_fee, created_by, updated_by)
         VALUES (5, 18, 5, 1000, $1, $1) RETURNING *`,
        [adminId]
      );
      setting = insSet.rows[0];
    }
    const regFee = Number(setting.registration_fee || 1000);

    const firstSeededAgentEmail = slugEmail(AGENT_DEFINITIONS[0].display || AGENT_DEFINITIONS[0].name);
    const alreadySeededRes = await client.query(`SELECT id FROM users WHERE lower(email) = $1 LIMIT 1`, [
      firstSeededAgentEmail,
    ]);
    if (alreadySeededRes.rows.length > 0) {
      await client.query("ROLLBACK");
      console.log(`Seed data is already present in PostgreSQL (${firstSeededAgentEmail} exists). Skipping duplicate seed.`);
      return;
    }

    // Fetch existing document binary templates so we copy file_data directly from existing DB documents
    const docTemplatesRes = await client.query(`
      SELECT id, document_type, file_name, mime_type, file_size
      FROM documents
      WHERE file_data IS NOT NULL AND deleted_at IS NULL
      ORDER BY file_size ASC, id ASC
    `);
    const templateByType = new Map();
    for (const t of docTemplatesRes.rows) {
      const key = String(t.document_type || "").toLowerCase();
      if (!templateByType.has(key)) templateByType.set(key, t);
    }
    const fallbackTemplate = docTemplatesRes.rows[0] || null;
    if (fallbackTemplate) {
      console.log(`Loaded ${docTemplatesRes.rows.length} existing document binary templates (copying file_data from existing DB documents).`);
    }

    async function insertSeedDocument({
      ownerUserId,
      applicationId = null,
      claimId = null,
      docType,
      baseFileName,
      status,
      remarks,
      createdAt,
      createdBy,
      updatedBy,
    }) {
      const tpl = templateByType.get(String(docType || "").toLowerCase()) || fallbackTemplate;
      if (tpl) {
        const ext = path.extname(tpl.file_name || "") || (tpl.mime_type === "image/png" ? ".png" : ".pdf");
        const finalFileName = `${baseFileName}${ext}`;
        const ins = await client.query(
          `INSERT INTO documents (
            owner_user_id, application_id, claim_id, document_type, file_path, file_name, mime_type,
            file_size, file_data, status, remarks, created_at, updated_at, created_by, updated_by
          )
          SELECT $1, $2, $3, $4, $5::text, $5::varchar, t.mime_type, t.file_size, t.file_data, $6, $7, $8, $8, $9, $10
          FROM documents t
          WHERE t.id = $11
          RETURNING id`,
          [ownerUserId, applicationId, claimId, docType, finalFileName, status, remarks, createdAt, createdBy, updatedBy, tpl.id]
        );
        const docId = ins.rows[0].id;
        await client.query(`UPDATE documents SET file_path = $1 WHERE id = $2`, [`/api/v1/documents/${docId}`, docId]);
        return docId;
      }

      const finalFileName = `${baseFileName}.pdf`;
      const pdfBuf = buildSamplePdfBuffer(`${docType} - ${baseFileName}`);
      const ins = await client.query(
        `INSERT INTO documents (
          owner_user_id, application_id, claim_id, document_type, file_path, file_name, mime_type,
          file_size, file_data, status, remarks, created_at, updated_at, created_by, updated_by
        ) VALUES ($1, $2, $3, $4, $5::text, $5::varchar, 'application/pdf', $6, $7, $8, $9, $10, $10, $11, $12)
        RETURNING id`,
        [ownerUserId, applicationId, claimId, docType, finalFileName, pdfBuf.length, pdfBuf, status, remarks, createdAt, createdBy, updatedBy]
      );
      const docId = ins.rows[0].id;
      await client.query(`UPDATE documents SET file_path = $1 WHERE id = $2`, [`/api/v1/documents/${docId}`, docId]);
      return docId;
    }

    // 1. Ensure base categories + 3 new categories (total 6)
    const BASE_CATEGORIES = [
      { name: "Life Insurance", description: "Term life, endowment, whole life, and ULIP protection plans." },
      { name: "Vehicle Insurance", description: "Comprehensive and third-party motor cover for cars and two-wheelers." },
      { name: "Health Insurance", description: "Individual and family floater hospitalization and critical illness plans." },
    ];
    for (const cat of [...BASE_CATEGORIES, ...NEW_CATEGORIES]) {
      const catCreatedAt = randomDateBetween(SEED_START, SEED_CATALOG_END);
      await client.query(
        `INSERT INTO categories (name, description, is_active, created_at, updated_at, created_by, updated_by)
         VALUES ($1, $2, true, $3, $3, $4, $4)
         ON CONFLICT (name) DO UPDATE SET
           description = EXCLUDED.description,
           is_active = true,
           deleted_at = NULL,
           updated_by = $4,
           updated_at = $3`,
        [cat.name, cat.description, catCreatedAt, adminId]
      );
    }

    const allCatsRes = await client.query(
      `SELECT id, name FROM categories WHERE is_active = true AND deleted_at IS NULL ORDER BY id ASC`
    );
    const categoryIdByName = new Map(allCatsRes.rows.map((r) => [r.name, r.id]));
    console.log(`Categories active (${allCatsRes.rows.length}):`, allCatsRes.rows.map((c) => c.name));

    // 2. Ensure MedKart + 11 new detailed companies
    const BASE_COMPANIES = [
      {
        name: "MedKart Health Insurance",
        short_code: "Med",
        irdai_reg_no: "IRDAI-101",
        insurance_types: ["Health", "Personal Accident"],
        contact: { email: "support@medkart.in", phone: "1800-102-6335" },
        details: { headquarters: "Mumbai, Maharashtra" },
      },
    ];
    for (const comp of [...BASE_COMPANIES, ...NEW_COMPANIES]) {
      const compCreatedAt = randomDateBetween(SEED_START, SEED_CATALOG_END);
      await client.query(
        `INSERT INTO companies (
          name, short_code, irdai_reg_no, insurance_types,
          verification_status, is_active, contact, details, created_at, updated_at, created_by, updated_by
        ) VALUES ($1,$2,$3,$4,'verified',true,$5,$6,$7,$7,$8,$8)
        ON CONFLICT (short_code) DO UPDATE SET
          name = EXCLUDED.name,
          irdai_reg_no = EXCLUDED.irdai_reg_no,
          insurance_types = EXCLUDED.insurance_types,
          verification_status = 'verified',
          is_active = true,
          deleted_at = NULL,
          contact = EXCLUDED.contact,
          details = EXCLUDED.details,
          updated_by = $8,
          updated_at = $7`,
        [
          comp.name,
          comp.short_code,
          comp.irdai_reg_no,
          JSON.stringify(comp.insurance_types),
          JSON.stringify(comp.contact),
          JSON.stringify(comp.details),
          compCreatedAt,
          adminId,
        ]
      );
    }

    const activeCompsRes = await client.query(
      `SELECT id, name, short_code FROM companies WHERE is_active = true AND deleted_at IS NULL ORDER BY id ASC`
    );
    const companyIdByCode = new Map(activeCompsRes.rows.map((c) => [c.short_code, c.id]));
    console.log(`Active companies (${activeCompsRes.rows.length}):`, activeCompsRes.rows.map((c) => c.short_code));

    // 3. Seed 6-9 detailed policies for all 11 new companies + MedKart
    let policiesUpserted = 0;
    for (const [shortCode, policyList] of Object.entries(POLICIES_BY_COMPANY)) {
      const companyId = companyIdByCode.get(shortCode);
      if (!companyId) throw new Error(`Missing active company for code ${shortCode}`);

      for (const p of policyList) {
        const categoryId = categoryIdByName.get(p.cat);
        if (!categoryId) throw new Error(`Missing category ${p.cat}`);
        const polCreatedAt = randomDateBetween(SEED_START, SEED_CATALOG_END);

        await client.query(
          `INSERT INTO policies (
            company_id, category_id, uin, name, coverage, premium, term_months,
            free_look_days, benefits, exclusions, terms, commission_rate,
            eligibility_rules, product_details, brochure_path, status, created_at, updated_at, created_by, updated_by
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,'active',$16,$16,$17,$17)
          ON CONFLICT (uin) DO UPDATE SET
            company_id = EXCLUDED.company_id,
            category_id = EXCLUDED.category_id,
            name = EXCLUDED.name,
            coverage = EXCLUDED.coverage,
            premium = EXCLUDED.premium,
            term_months = EXCLUDED.term_months,
            free_look_days = EXCLUDED.free_look_days,
            benefits = EXCLUDED.benefits,
            exclusions = EXCLUDED.exclusions,
            terms = EXCLUDED.terms,
            commission_rate = EXCLUDED.commission_rate,
            eligibility_rules = EXCLUDED.eligibility_rules,
            product_details = EXCLUDED.product_details,
            status = 'active',
            deleted_at = NULL,
            updated_by = $17,
            updated_at = $16`,
          [
            companyId,
            categoryId,
            p.uin,
            p.name,
            p.coverage,
            p.premium,
            p.term_months,
            p.free_look_days,
            p.benefits,
            p.exclusions,
            p.terms,
            p.commission_rate,
            JSON.stringify(p.eligibility_rules),
            JSON.stringify(p.product_details),
            `/brochures/${p.uin}.pdf`,
            polCreatedAt,
            adminId,
          ]
        );
        policiesUpserted++;
      }
    }
    console.log(`Upserted ${policiesUpserted} policies across ${Object.keys(POLICIES_BY_COMPANY).length} companies.`);

    // Fetch all active policies across all active companies
    const activePoliciesRes = await client.query(`
      SELECT p.*, c.short_code AS company_code, c.name AS company_name, cat.name AS category_name
      FROM policies p
      JOIN companies c ON c.id = p.company_id AND c.is_active = true AND c.deleted_at IS NULL
      JOIN categories cat ON cat.id = p.category_id AND cat.is_active = true AND cat.deleted_at IS NULL
      WHERE p.status = 'active' AND p.deleted_at IS NULL
      ORDER BY p.id ASC
    `);
    const allActivePolicies = activePoliciesRes.rows;
    console.log(`Total active policies ready for distribution: ${allActivePolicies.length}`);

    // 4. Pre-hash passwords once for fast seeding
    const agentPasswordHash = await bcrypt.hash("agent123", 10);
    const customerPasswordHash = await bcrypt.hash("customer123", 10);

    // Track existing emails/names/mobiles so everything generated is 100% unique
    const existingUsersRes = await client.query(`SELECT id, role, name, email, mobile, agent_status FROM users ORDER BY id ASC`);
    const forbiddenNames = new Set(existingUsersRes.rows.map((u) => u.name.toLowerCase()));
    const existingEmails = new Set(existingUsersRes.rows.map((u) => u.email.toLowerCase()));
    const existingMobiles = new Set(existingUsersRes.rows.map((u) => String(u.mobile || "")));

    // 5. Seed 49 new agents (24 approved, 12 pending, 7 rejected, 6 suspended) -> total 50 agents
    const activeCompanyIds = activeCompsRes.rows.map((c) => Number(c.id));
    const newlyInsertedAgents = [];

    for (let i = 0; i < AGENT_DEFINITIONS.length; i++) {
      const def = AGENT_DEFINITIONS[i];
      const fullName = def.display || def.name;
      const email = slugEmail(fullName);
      if (existingEmails.has(email)) throw new Error(`Duplicate agent email: ${email}`);
      existingEmails.add(email);
      forbiddenNames.add(fullName.toLowerCase());

      let mobile = `98${String(20000001 + i).padStart(8, "0")}`;
      while (existingMobiles.has(mobile)) {
        mobile = String(Number(mobile) + 1);
      }
      existingMobiles.add(mobile);

      const cityMeta = CITIES[i % CITIES.length];
      const licenseNo = `IRDAI-AGT-${String(50101 + i)}`;
      const basicDetails = {
        agencyName: def.agency,
        address: `${201 + i * 2}, ${cityMeta.street}, ${cityMeta.city}, ${cityMeta.state} - ${cityMeta.pin}`,
        city: cityMeta.city,
        state: cityMeta.state,
        pincode: cityMeta.pin,
        experienceYears: 3 + (i % 14),
        panNumber: `${fullName.slice(0, 3).toUpperCase()}PA${String(2100 + i)}M`,
        bankName: "ICICI Bank Limited",
        ifscCode: "ICIC0000004",
        specialization: "Multi-Line Insurance Advisory (Health, Life, Motor, Travel & Home)",
      };

      const createdAt =
        def.status === "approved"
          ? randomDateBetween(SEED_CATALOG_END, SEED_APPROVED_AGENT_END)
          : randomDateBetween(SEED_CATALOG_END, SEED_END);
      const agentUpdatedAt =
        def.status === "pending" ? createdAt : addClampedMs(createdAt, 3600000, 48 * 3600000);
      const userIns = await client.query(
        `INSERT INTO users (
          role, name, email, mobile, password_hash, license_no, agent_status, status_reason,
          basic_details, created_at, updated_at, created_by, updated_by
        ) VALUES ('agent', $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $11)
        RETURNING id, user_code, name, email, agent_status`,
        [
          fullName,
          email,
          mobile,
          agentPasswordHash,
          licenseNo,
          def.status,
          def.reason || null,
          JSON.stringify(basicDetails),
          createdAt,
          agentUpdatedAt,
          adminId,
        ]
      );
      const agentRow = userIns.rows[0];
      agentRow.createdAt = createdAt;
      newlyInsertedAgents.push(agentRow);

      // KYC Document (copying file_data from existing DB documents)
      const kycStatus = def.status === "pending" ? "pending" : def.status === "rejected" ? "rejected" : "approved";
      await insertSeedDocument({
        ownerUserId: agentRow.id,
        applicationId: null,
        docType: "kyc_license",
        baseFileName: `${fullName.replace(/\s+/g, "_")}_IRDAI_KYC`,
        status: kycStatus,
        remarks: def.reason || (kycStatus === "approved" ? "Verified against IRDAI intermediary registry." : null),
        createdAt: addClampedMs(createdAt, 300000, 1800000),
        createdBy: agentRow.id,
        updatedBy: adminId,
      });

      // Agent Registration Fee Payment
      await client.query(
        `INSERT INTO payments (
          payer_user_id, application_id, payment_type, amount, status,
          gateway_order_id, gateway_txn_id, created_at, updated_at, created_by, updated_by
        ) VALUES ($1, NULL, 'registration_fee', $2, 'success', $3, $4, $5, $5, $1, $1)`,
        [
          agentRow.id,
          regFee,
          `REG-SEED-${agentRow.id}-${1000 + i}`,
          `TXN-REG-${agentRow.id}-${5000 + i}`,
          addClampedMs(createdAt, 600000, 3600000),
        ]
      );

      // Agent-Company partnerships across all 15 active companies
      // Ensure every approved agent gets 8-10 companies (majority approved) covering all 15 companies evenly
      const countCompanies = def.status === "approved" ? 9 : 3;
      const startOffset = (i * 4) % activeCompanyIds.length;
      for (let j = 0; j < countCompanies; j++) {
        const compId = activeCompanyIds[(startOffset + j) % activeCompanyIds.length];
        let reqStatus = "pending";
        let rejectReason = null;
        if (def.status === "approved") {
          if (j < 7) reqStatus = "approved";
          else if (j === 7) reqStatus = "pending";
          else {
            reqStatus = "rejected";
            rejectReason = "Partner code awaiting active branch mapping confirmation from insurer desk.";
          }
        } else if (def.status === "rejected") {
          reqStatus = "rejected";
          rejectReason = "Agent onboarding KYC verification rejected by platform compliance.";
        } else if (def.status === "suspended") {
          reqStatus = j === 0 ? "approved" : "pending";
        }

        const acCreatedAt = addClampedMs(createdAt, 600000, 3600000);
        const acUpdatedAt = reqStatus === "pending" ? acCreatedAt : addClampedMs(acCreatedAt, 3600000, 72 * 3600000);

        await client.query(
          `INSERT INTO agent_companies (
            agent_id, company_id, agent_code, status, reject_reason, created_at, updated_at, created_by, updated_by
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $1, $8)
          ON CONFLICT (agent_id, company_id) DO NOTHING`,
          [
            agentRow.id,
            compId,
            `PK-${compId}-${String(agentRow.id).padStart(3, "0")}-${10 + j}`,
            reqStatus,
            rejectReason,
            acCreatedAt,
            acUpdatedAt,
            reqStatus === "pending" ? agentRow.id : adminId,
          ]
        );
      }
    }

    // Collect ALL 25 approved agents (existing Prince + 24 new approved agents)
    const approvedAgentsRes = await client.query(`
      SELECT id, name, email, created_at FROM users
      WHERE role = 'agent' AND agent_status = 'approved' AND deleted_at IS NULL
      ORDER BY id ASC
    `);
    const approvedAgents = approvedAgentsRes.rows;
    console.log(`Approved agents total: ${approvedAgents.length}`);

    // Guarantee every approved agent has approved company partnerships for querying & selling
    const agentApprovedCompaniesRes = await client.query(`
      SELECT ac.agent_id, ac.company_id
      FROM agent_companies ac
      JOIN companies c ON c.id = ac.company_id AND c.is_active = true AND c.deleted_at IS NULL
      WHERE ac.status = 'approved' AND ac.deleted_at IS NULL
    `);
    const approvedCompanyIdsByAgent = new Map();
    for (const row of agentApprovedCompaniesRes.rows) {
      if (!approvedCompanyIdsByAgent.has(row.agent_id)) approvedCompanyIdsByAgent.set(row.agent_id, new Set());
      approvedCompanyIdsByAgent.get(row.agent_id).add(Number(row.company_id));
    }

    // Verify all 15 active companies have at least one approved agent among the 25 approved agents
    for (const compId of activeCompanyIds) {
      const covered = approvedAgents.some((ag) => approvedCompanyIdsByAgent.get(ag.id)?.has(compId));
      if (!covered) {
        const targetAg = approvedAgents[compId % approvedAgents.length];
        await client.query(
          `INSERT INTO agent_companies (agent_id, company_id, agent_code, status, created_by, updated_by)
           VALUES ($1, $2, $3, 'approved', $1, $4)
           ON CONFLICT (agent_id, company_id) DO UPDATE SET status = 'approved', deleted_at = NULL`,
          [targetAg.id, compId, `PK-${compId}-${targetAg.id}`, adminId]
        );
        if (!approvedCompanyIdsByAgent.has(targetAg.id)) approvedCompanyIdsByAgent.set(targetAg.id, new Set());
        approvedCompanyIdsByAgent.get(targetAg.id).add(compId);
      }
    }

    // 6. Generate & Seed 150 Unique Customers (6 per approved agent across all 25 approved agents)
    const customersData = generate150UniqueCustomers(forbiddenNames);
    const insertedCustomers = [];

    for (let i = 0; i < customersData.length; i++) {
      const c = customersData[i];
      if (existingEmails.has(c.email)) throw new Error(`Duplicate customer email: ${c.email}`);
      existingEmails.add(c.email);
      while (existingMobiles.has(c.mobile)) {
        c.mobile = String(Number(c.mobile) + 1);
      }
      existingMobiles.add(c.mobile);

      const assignedAgent = approvedAgents[i % approvedAgents.length];
      const agentStart = new Date(
        Math.max(SEED_START.getTime(), new Date(assignedAgent.created_at || SEED_START).getTime() + 7200000)
      );
      const custCreatedAt = randomDateBetween(
        agentStart.getTime() < SEED_CUSTOMER_END.getTime() ? agentStart : SEED_START,
        SEED_CUSTOMER_END
      );

      const custIns = await client.query(
        `INSERT INTO users (
          role, name, email, mobile, password_hash, basic_details,
          created_at, updated_at, created_by, updated_by
        ) VALUES ('customer', $1, $2, $3, $4, $5, $6, $6, $7, $7)
        RETURNING id, user_code, name, email`,
        [
          c.name,
          c.email,
          c.mobile,
          customerPasswordHash,
          JSON.stringify({
            age: c.age,
            dob: c.dob,
            gender: c.gender,
            city: c.city,
            state: c.state,
            pincode: c.pincode,
            address: c.address,
            occupation: c.occupation,
            annualIncome: c.income,
            maritalStatus: c.maritalStatus,
            bloodGroup: c.bloodGroup,
            panNumber: c.panNumber,
            aadhaarLast4: c.aadhaarLast4,
            education: c.education,
          }),
          custCreatedAt,
          assignedAgent.id,
        ]
      );
      insertedCustomers.push({
        ...c,
        id: custIns.rows[0].id,
        user_code: custIns.rows[0].user_code,
        agentId: assignedAgent.id,
        agentName: assignedAgent.name,
        createdAt: custCreatedAt,
      });
    }
    console.log(`Inserted ${insertedCustomers.length} unique customers across ${approvedAgents.length} approved agents.`);

    // 7. Seed 3-4 Applications per Customer (~525 total) across ALL policies, ALL 15 companies, ALL 6 categories
    //    60% approved (315 of 525), remaining 40% across pending, query, draft, rejected
    const totalPlannedApps = insertedCustomers.reduce((sum, _c, idx) => sum + (idx % 2 === 0 ? 4 : 3), 0); // 75*4 + 75*3 = 525
    const targetApprovedCount = Math.round(totalPlannedApps * 0.6); // 315 (60.0%)
    const statusesList = [];
    for (let k = 0; k < totalPlannedApps; k++) {
      if (k < targetApprovedCount) statusesList.push("approved");
      else if (k < targetApprovedCount + 79) statusesList.push("pending");
      else if (k < targetApprovedCount + 79 + 53) statusesList.push("query");
      else if (k < targetApprovedCount + 79 + 53 + 42) statusesList.push("draft");
      else statusesList.push("rejected");
    }
    // Deterministically interleave statuses across customers
    const shuffledStatuses = [];
    for (let offset = 0; offset < 25; offset++) {
      for (let k = offset; k < statusesList.length; k += 25) {
        shuffledStatuses.push(statusesList[k]);
      }
    }

    const policiesByCompanyId = new Map();
    for (const pol of allActivePolicies) {
      const cid = Number(pol.company_id);
      if (!policiesByCompanyId.has(cid)) policiesByCompanyId.set(cid, []);
      policiesByCompanyId.get(cid).push(pol);
    }

    const PAYMENT_FREQS = ["yearly", "half-yearly", "quarterly", "monthly"];
    const REJECT_REASONS = [
      "Disclosed medical history requires specialist stress-echo clearance prior to underwriting approval.",
      "Submitted vehicle RC chassis number does not match proposal form details; please reapply with corrected RC.",
      "Income proof uploaded does not satisfy minimum annual income threshold for the selected ₹1 Cr term sum insured.",
      "KYC identity document photograph is blurred and failed automated verification checks.",
    ];
    const QUERY_PROMPTS = [
      "Please upload a clearer scan of your PAN Card and latest 3 months' salary slips or ITR acknowledgement.",
      "Kindly confirm previous policy claim-free status and upload prior policy schedule copy for NCB verification.",
      "Please provide recent HbA1c / lipid profile lab report and doctor prescription for declared medical disclosure.",
      "Kindly verify nominee date of birth and upload address proof matching the current residential city.",
    ];

    let appCounter = 0;
    let policyCursor = 0;
    const statusTotals = { approved: 0, pending: 0, query: 0, draft: 0, rejected: 0 };
    const touchedPolicyIds = new Set();
    const seededApprovedApps = [];
    let totalPaymentsCreated = 0;

    for (let ci = 0; ci < insertedCustomers.length; ci++) {
      const cust = insertedCustomers[ci];
      const numApps = ci % 2 === 0 ? 4 : 3;

      // Pick `numApps` distinct policies covering all active policies systematically,
      // prioritizing policies from companies the customer's agent is approved for
      const agentApprovedCompIds = approvedCompanyIdsByAgent.get(cust.agentId) || new Set();
      const agentEligiblePolicies = allActivePolicies.filter((p) =>
        agentApprovedCompIds.has(Number(p.company_id))
      );
      const poolToPick = agentEligiblePolicies.length >= numApps ? agentEligiblePolicies : allActivePolicies;

      const selectedPolicies = [];
      const pickedIds = new Set();

      // First pass: ensure globally untouched active policies get picked if agent supports their company
      for (const pol of poolToPick) {
        if (selectedPolicies.length >= numApps) break;
        if (!touchedPolicyIds.has(pol.id) && !pickedIds.has(pol.id)) {
          selectedPolicies.push(pol);
          pickedIds.add(pol.id);
          touchedPolicyIds.add(pol.id);
        }
      }
      // Second pass: round-robin across eligible pool ensuring distinct policies & diverse categories
      let guard = 0;
      while (selectedPolicies.length < numApps && guard < poolToPick.length * 2) {
        const cand = poolToPick[(policyCursor + guard) % poolToPick.length];
        if (!pickedIds.has(cand.id)) {
          selectedPolicies.push(cand);
          pickedIds.add(cand.id);
          touchedPolicyIds.add(cand.id);
        }
        guard++;
      }
      policyCursor = (policyCursor + numApps) % allActivePolicies.length;

      // Ensure customer_insure_require exists with types matching selected policies
      const selectedCatNames = selectedPolicies.map((p) => p.category_name);
      const requirements = buildCustomerRequirements(cust, selectedCatNames);
      await client.query(
        `INSERT INTO customer_insure_require (
          agent_user_id, customer_user_id, requirements, created_at, updated_at, created_by, updated_by
        ) VALUES ($1, $2, $3, $4, $4, $1, $1)
        ON CONFLICT (agent_user_id, customer_user_id) DO UPDATE SET
          requirements = EXCLUDED.requirements,
          deleted_at = NULL,
          updated_at = NOW()`,
        [cust.agentId, cust.id, JSON.stringify(requirements), cust.createdAt]
      );

      // Create Shared Link + shared_link_policies for this customer
      const linkToken = `LNK-PK-${String(cust.id).padStart(4, "0")}-${100 + ci}`;
      const linkCreatedAt = addClampedMs(cust.createdAt, 900000, 6 * 3600000, SEED_CUSTOMER_END);
      const linkOpenedAt = addClampedMs(linkCreatedAt, 600000, 2 * 3600000, SEED_END);
      const linkRes = await client.query(
        `INSERT INTO shared_links (
          agent_id, customer_id, token, message, expires_at, opened_at, created_at, updated_at, created_by, updated_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $7, $1, $1)
        RETURNING id`,
        [
          cust.agentId,
          cust.id,
          linkToken,
          `Curated insurance recommendations prepared by ${cust.agentName} for ${cust.name}.`,
          addDays(linkCreatedAt, 7),
          linkOpenedAt,
          linkCreatedAt,
        ]
      );
      const sharedLinkId = linkRes.rows[0].id;

      for (const pol of selectedPolicies) {
        await client.query(
          `INSERT INTO shared_link_policies (shared_link_id, policy_id, created_at, created_by)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT DO NOTHING`,
          [sharedLinkId, pol.id, linkCreatedAt, cust.agentId]
        );
      }

      // Create each of the 3-4 applications randomly spread up to 24 Dec 2026
      const appWindowStart = addClampedMs(linkOpenedAt, 900000, 4 * 3600000, SEED_END);
      for (let pi = 0; pi < selectedPolicies.length; pi++) {
        const pol = selectedPolicies[pi];
        const status = shuffledStatuses[appCounter];
        statusTotals[status]++;
        appCounter++;

        const paymentFreq = PAYMENT_FREQS[(ci + pi) % PAYMENT_FREQS.length];
        const gstPercent = Number(pol.product_details?.gstPercent ?? 18);
        const premiumAmt = Number(pol.premium);
        const taxFeeAmt = Math.round((premiumAmt * gstPercent) / 100);
        const totalPayable = premiumAmt + taxFeeAmt;

        const appCreatedAt = randomDateBetween(appWindowStart, SEED_END);
        const payTime = addClampedMs(appCreatedAt, 300000, 2700000, SEED_END);
        const approvedAt = status === "approved" ? addClampedMs(payTime, 3600000, 36 * 3600000, SEED_END) : null;
        const decisionTime =
          status === "approved"
            ? approvedAt
            : status === "rejected" || status === "query"
              ? addClampedMs(payTime, 3600000, 24 * 3600000, SEED_END)
              : payTime;
        const validFrom = status === "approved" ? formatDateYmd(approvedAt) : null;
        const commissionPaidAt =
          status === "approved" && approvedAt < SEED_PAYOUT_CUTOFF
            ? addClampedMs(approvedAt, 3 * 86400000, 12 * 86400000, SEED_END)
            : null;
        const policyNumber =
          status === "approved" ? `PK-POL-26-${String(appCounter).padStart(4, "0")}-${pol.company_code.slice(0, 3)}` : null;
        const rejectReason = status === "rejected" ? REJECT_REASONS[(ci + pi) % REJECT_REASONS.length] : null;
        const formData = buildDetailedFormData(cust, pol, pol.category_name, paymentFreq, appCreatedAt);

        const appIns = await client.query(
          `INSERT INTO applications (
            customer_id, agent_id, policy_id, shared_link_id, status, form_data,
            sum_insured, premium_amount, tax_fee_amount, term_months, payment_frequency,
            consent_at, reject_reason, policy_number, approved_at, valid_from,
            commission_rate, setting_id, commission_paid_at, created_at, updated_at, created_by, updated_by
          ) VALUES (
            $1, $2, $3, $4, $5, $6,
            $7, $8, $9, $10, $11,
            $12, $13, $14, $15, $16,
            $17, $18, $19, $12, $20, $1, $21
          ) RETURNING id`,
          [
            cust.id,
            cust.agentId,
            pol.id,
            sharedLinkId,
            status,
            JSON.stringify(formData),
            Number(pol.coverage),
            premiumAmt,
            taxFeeAmt,
            Number(pol.term_months),
            paymentFreq,
            appCreatedAt,
            rejectReason,
            policyNumber,
            approvedAt,
            validFrom,
            status === "approved" ? Number(pol.commission_rate) : null,
            status === "approved" ? setting.id : null,
            commissionPaidAt,
            status === "draft" ? appCreatedAt : decisionTime,
            status === "draft" ? cust.id : cust.agentId,
          ]
        );
        const appId = appIns.rows[0].id;
        if (status === "approved") {
          seededApprovedApps.push({
            appId,
            cust,
            pol,
            approvedAt,
            policyNumber,
            formData,
          });
        }

        // Supporting documents (copying file_data directly from existing DB documents)
        const docTypes = ["Photo", "ID Proof", "Address Proof"];
        if (pol.category_name.toLowerCase().includes("vehicle")) docTypes.push("RC Book", "Driving License");
        else if (pol.category_name.toLowerCase().includes("health")) docTypes.push("Previous Policy Copy");

        const docStatus = status === "approved" ? "approved" : status === "rejected" ? "rejected" : "pending";
        for (const dType of docTypes) {
          await insertSeedDocument({
            ownerUserId: cust.id,
            applicationId: appId,
            docType: dType,
            baseFileName: `${cust.firstName}_${cust.lastName}_${dType.replace(/\s+/g, "_")}`,
            status: docStatus,
            remarks: docStatus === "approved" ? "Document verified by advisor." : null,
            createdAt: appCreatedAt,
            createdBy: cust.id,
            updatedBy: docStatus === "pending" ? cust.id : cust.agentId,
          });
        }

        // Payments handling
        if (status !== "draft") {
          const payIns = await client.query(
            `INSERT INTO payments (
              payer_user_id, application_id, payment_type, amount, status,
              gateway_order_id, gateway_txn_id, created_at, updated_at, created_by, updated_by
            ) VALUES ($1, $2, 'policy_premium', $3, 'success', $4, $5, $6, $6, $1, $1)
            RETURNING id`,
            [
              cust.id,
              appId,
              totalPayable,
              `PAY-PK-${String(appId).padStart(5, "0")}-${100 + appCounter}`,
              `TXN-PK-${String(appId).padStart(5, "0")}-${500 + appCounter}`,
              payTime,
            ]
          );
          totalPaymentsCreated++;
          await client.query(`UPDATE applications SET payment_id = $1 WHERE id = $2`, [payIns.rows[0].id, appId]);
        } else if (appCounter % 2 === 0) {
          // Record a failed payment attempt on half of draft applications
          await client.query(
            `INSERT INTO payments (
              payer_user_id, application_id, payment_type, amount, status,
              gateway_order_id, gateway_txn_id, created_at, updated_at, created_by, updated_by
            ) VALUES ($1, $2, 'policy_premium', $3, 'failed', $4, NULL, $5, $5, $1, $1)`,
            [
              cust.id,
              appId,
              totalPayable,
              `PAY-FAIL-${String(appId).padStart(5, "0")}-${100 + appCounter}`,
              payTime,
            ]
          );
          totalPaymentsCreated++;
        }

        // Queries for 'query' applications
        if (status === "query") {
          await client.query(
            `INSERT INTO queries (application_id, sender_user_id, message, created_at, created_by)
             VALUES ($1, $2, $3, $4, $2)`,
            [
              appId,
              cust.agentId,
              QUERY_PROMPTS[(ci + pi) % QUERY_PROMPTS.length],
              decisionTime,
            ]
          );
        }

        // Tracking history timeline
        await client.query(
          `INSERT INTO tracking_history (
            user_id, user_role, category, event, entity_type, entity_id,
            application_id, from_status, to_status, remarks, details, created_at
          ) VALUES ($1, 'customer', 'application', 'application_saved_draft', 'applications', $2, $2, NULL, 'draft', $3, '{}'::jsonb, $4)`,
          [cust.id, appId, `Application saved as Draft for ${pol.name}`, appCreatedAt]
        );

        if (status !== "draft") {
          await client.query(
            `INSERT INTO tracking_history (
              user_id, user_role, category, event, entity_type, entity_id,
              application_id, from_status, to_status, remarks, details, created_at
            ) VALUES ($1, 'customer', 'payment', 'payment_success', 'applications', $2, $2, 'draft', 'pending', $3, '{}'::jsonb, $4)`,
            [
              cust.id,
              appId,
              `Paid ₹${totalPayable.toLocaleString("en-IN")} (incl. GST). Submitted for advisor review.`,
              payTime,
            ]
          );
        }
        if (status === "query") {
          await client.query(
            `INSERT INTO tracking_history (
              user_id, user_role, category, event, entity_type, entity_id,
              application_id, from_status, to_status, remarks, details, created_at
            ) VALUES ($1, 'agent', 'query', 'query_raised', 'applications', $2, $2, 'pending', 'query', $3, '{}'::jsonb, $4)`,
            [
              cust.agentId,
              appId,
              QUERY_PROMPTS[(ci + pi) % QUERY_PROMPTS.length],
              decisionTime,
            ]
          );
        } else if (status === "approved") {
          await client.query(
            `INSERT INTO tracking_history (
              user_id, user_role, category, event, entity_type, entity_id,
              application_id, from_status, to_status, remarks, details, created_at
            ) VALUES ($1, 'agent', 'application', 'application_approved', 'applications', $2, $2, 'pending', 'approved', $3, '{}'::jsonb, $4)`,
            [cust.agentId, appId, `Approved & issued policy ${policyNumber}`, approvedAt]
          );
        } else if (status === "rejected") {
          await client.query(
            `INSERT INTO tracking_history (
              user_id, user_role, category, event, entity_type, entity_id,
              application_id, from_status, to_status, remarks, details, created_at
            ) VALUES ($1, 'agent', 'application', 'application_rejected', 'applications', $2, $2, 'pending', 'rejected', $3, '{}'::jsonb, $4)`,
            [cust.agentId, appId, rejectReason, decisionTime]
          );
        }
      }
    }

    // 8. Seed Claims for 50% of approved running policies (with category-matched details, docs, queries & timelines)
    const eligibleForClaims = seededApprovedApps.filter(
      (item) => item.approvedAt.getTime() < SEED_END.getTime() - 12 * 3600000
    );
    const targetClaimCount = Math.round(seededApprovedApps.length * 0.5);
    // Shuffle deterministically or pick evenly across eligible approved policies
    const claimCandidates = eligibleForClaims.slice(0, targetClaimCount);
    if (claimCandidates.length < targetClaimCount) {
      for (const item of seededApprovedApps) {
        if (claimCandidates.length >= targetClaimCount) break;
        if (!claimCandidates.includes(item)) claimCandidates.push(item);
      }
    }

    const claimStatusesPlan = [];
    for (let k = 0; k < claimCandidates.length; k++) {
      if (k < Math.round(claimCandidates.length * 0.35)) claimStatusesPlan.push("approved");
      else if (k < Math.round(claimCandidates.length * 0.5)) claimStatusesPlan.push("settled");
      else if (k < Math.round(claimCandidates.length * 0.59)) claimStatusesPlan.push("submitted");
      else if (k < Math.round(claimCandidates.length * 0.65)) claimStatusesPlan.push("pending");
      else if (k < Math.round(claimCandidates.length * 0.7)) claimStatusesPlan.push("under_investigation");
      else if (k < Math.round(claimCandidates.length * 0.85)) claimStatusesPlan.push("query");
      else if (k < Math.round(claimCandidates.length * 0.95)) claimStatusesPlan.push("rejected");
      else claimStatusesPlan.push("draft");
    }
    const shuffledClaimStatuses = [];
    for (let off = 0; off < 10; off++) {
      for (let k = off; k < claimStatusesPlan.length; k += 10) {
        shuffledClaimStatuses.push(claimStatusesPlan[k]);
      }
    }

    const HOSPITALS = [
      "Apollo Hospitals, Jubilee Hills",
      "Fortis Memorial Research Institute",
      "Kokilaben Dhirubhai Ambani Hospital",
      "Manipal Hospital, Old Airport Road",
      "Max Super Speciality Hospital",
      "Zydus Hospitals, SG Highway",
      "MIOT International Hospital",
      "Ruby Hall Clinic",
    ];
    const GARAGES = [
      "Authorized Hyundai Service Hub",
      "Apex Motors Cashless Workshop",
      "Metro Auto Body & Paint Center",
      "Prime Two-Wheeler Care Center",
    ];
    const CLAIM_QUERY_MSGS = [
      "Please upload the original itemized hospital pharmacy breakup and treating doctor's indoor case notes.",
      "Kindly provide a clear copy of the driving license and surveyor damage photographs for claim verification.",
      "Please submit original boarding pass, airline Property Irregularity Report (PIR), and passport entry stamps.",
      "Kindly attach the cancelled cheque matching the policyholder's bank account for NEFT settlement.",
    ];
    const CLAIM_REJECT_REASONS = [
      "Claimed procedure falls within the mandatory 30-day initial waiting period from policy inception.",
      "Submitted repair invoice includes pre-existing panel scratches unrelated to the reported incident date.",
      "Requested documents were not submitted within the 30-day deficiency notice window.",
      "Diagnosis falls under standard permanent policy exclusions specified in Section 4 of policy wordings.",
    ];

    const claimStatusTotals = {
      approved: 0,
      settled: 0,
      submitted: 0,
      pending: 0,
      under_investigation: 0,
      query: 0,
      rejected: 0,
      draft: 0,
    };

    for (let idx = 0; idx < claimCandidates.length; idx++) {
      const item = claimCandidates[idx];
      const { appId, cust, pol, approvedAt, policyNumber, formData } = item;
      const clStatus = shuffledClaimStatuses[idx] || "submitted";
      claimStatusTotals[clStatus]++;

      const catLower = pol.category_name.toLowerCase();
      const coverageCap = Number(pol.coverage || 500000);
      let claimType = "Standard Claim";
      let claimAmount = 35000;
      let description = "";
      let claimDocTypes = ["Claim Form", "ID Proof"];
      const details = {
        claimantName: cust.name,
        relationship: "Self",
        incidentPlace: cust.city,
        settlementMode: "Bank Account (NEFT/IMPS)",
        bankAccount: formData.accountNumber,
        ifscCode: formData.ifscCode,
      };

      if (catLower.includes("health")) {
        claimType = idx % 2 === 0 ? "Cashless Hospitalization" : "Reimbursement Claim";
        claimAmount = Math.min(Math.round(coverageCap * 0.15), 42000 + (idx % 12) * 14500);
        const hosp = HOSPITALS[idx % HOSPITALS.length];
        details.hospitalName = hosp;
        details.admissionType = idx % 2 === 0 ? "Cashless" : "Reimbursement";
        description =
          idx % 2 === 0
            ? `In-patient hospitalization at ${hosp} for acute viral fever and dengue platelet management (4 days stay).`
            : `Planned laparoscopic surgical admission and post-discharge diagnostic follow-up at ${hosp}.`;
        claimDocTypes = ["Hospital Bills", "Discharge Summary", "Medical Reports"];
      } else if (catLower.includes("vehicle")) {
        claimType = idx % 4 === 0 ? "Glass & Windshield Damage" : "Own Damage";
        claimAmount = Math.min(Math.round(coverageCap * 0.25), 16500 + (idx % 10) * 8200);
        const garage = GARAGES[idx % GARAGES.length];
        details.vehicleRegNo = formData.vehicle?.regNumber || "MH-01-PK-4012";
        details.driverDl = `DL-${cust.state.slice(0, 2).toUpperCase()}-2020-00${100 + idx}`;
        details.garageOrFir = garage;
        description = `Accidental front bumper, headlamp assembly, and fender denting repair at ${garage}.`;
        claimDocTypes = ["Repair Estimate", "Surveyor Photos", "Driving License"];
      } else if (catLower.includes("life")) {
        claimType = idx % 2 === 0 ? "Critical Illness Rider Benefit" : "Terminal Illness Benefit";
        claimAmount = Math.min(Math.round(coverageCap * 0.25), 250000 + (idx % 6) * 75000);
        const hosp = HOSPITALS[idx % HOSPITALS.length];
        details.claimantName = formData.nomineeName || cust.name;
        details.relationship = formData.nomineeRelation || "Spouse";
        details.hospitalName = hosp;
        description = `Accelerated critical illness rider benefit claim backed by specialist medical board certification at ${hosp}.`;
        claimDocTypes = ["Medical Diagnosis Certificate", "Claimant ID Proof", "Cancelled Cheque"];
      } else if (catLower.includes("travel")) {
        claimType = idx % 2 === 0 ? "Flight Delay & Baggage Loss" : "Overseas Emergency Medical";
        claimAmount = Math.min(Math.round(coverageCap * 0.1), 18500 + (idx % 8) * 11000);
        details.incidentPlace = idx % 2 === 0 ? "London Heathrow Terminal 5" : "Singapore Changi International";
        details.airlineOrPnr = `AI-${301 + idx} / PNR${7000 + idx}`;
        description =
          idx % 2 === 0
            ? `Checked-in baggage delayed beyond 24 hours and essential replacement purchase during international transit.`
            : `Emergency outpatient stabilization and diagnostic care during overseas business travel.`;
        claimDocTypes = ["Boarding Pass & PIR", "Overseas Medical Invoice", "Passport Stamp Copy"];
      } else if (catLower.includes("home")) {
        claimType = idx % 2 === 0 ? "Fire & Electrical Surge Damage" : "Monsoon Waterlogging Damage";
        claimAmount = Math.min(Math.round(coverageCap * 0.12), 34000 + (idx % 9) * 16500);
        details.incidentPlace = cust.address;
        details.surveyorName = "Licensed Property Assessor - IRDAI SLA";
        description =
          idx % 2 === 0
            ? `Short-circuit kitchen electrical surge causing cabinetry and modular appliance damage.`
            : `Heavy monsoon water ingress damaging living room wooden flooring and wall plaster.`;
        claimDocTypes = ["Damage Photographs", "Repair Quotation", "Surveyor Report"];
      } else {
        claimType = idx % 2 === 0 ? "Accidental Fracture & Hospitalization" : "Temporary Total Disablement";
        claimAmount = Math.min(Math.round(coverageCap * 0.15), 24000 + (idx % 8) * 12500);
        const hosp = HOSPITALS[idx % HOSPITALS.length];
        details.hospitalName = hosp;
        details.admissionType = "Reimbursement";
        description = `Accidental slip injury resulting in hairline radius fracture, orthopedic casting, and 4 weeks recovery leave.`;
        claimDocTypes = ["Hospital Treatment Summary", "X-Ray & Diagnostic Report", "Medical Bills"];
      }

      const earliestIncident = new Date(Math.min(approvedAt.getTime() + 6 * 3600000, SEED_END.getTime() - 4 * 3600000));
      const incidentTime = randomDateBetween(earliestIncident, new Date(SEED_END.getTime() - 3 * 3600000));
      const incidentDate = formatDateYmd(incidentTime);
      const claimCreatedAt = addClampedMs(incidentTime, 1800000, 48 * 3600000, SEED_END);
      const claimUpdatedAt =
        clStatus === "draft" ? claimCreatedAt : addClampedMs(claimCreatedAt, 3600000, 72 * 3600000, SEED_END);

      let deductionAmount = 0;
      let approvedAmount = 0;
      let insurerRefNo = null;
      let remarks = null;

      if (clStatus === "approved" || clStatus === "settled") {
        const depreciation = catLower.includes("vehicle") ? Math.round(claimAmount * 0.05) : 0;
        const deductible = Math.min(Math.round(claimAmount * 0.08), 2500);
        deductionAmount = depreciation + deductible;
        approvedAmount = Math.max(0, claimAmount - deductionAmount);
        insurerRefNo = `INS-PK-${String(1001 + idx)}`;
        remarks =
          clStatus === "settled"
            ? `Claim settled via NEFT (${insurerRefNo}). Standard policy deductible and non-payable items deducted.`
            : `Insurer approval recorded (${insurerRefNo}). Standard policy deductible applied.`;
        details.assessed = claimAmount;
        details.depreciation = depreciation;
        details.deductible = deductible;
        details.deductionReason = "Standard policy compulsory deductible and non-medical consumables";
        if (clStatus === "settled") {
          details.utrNumber = `UTRPK26${String(800001 + idx)}`;
          details.settledAt = formatDateYmd(claimUpdatedAt);
        }
      } else if (clStatus === "rejected") {
        remarks = CLAIM_REJECT_REASONS[idx % CLAIM_REJECT_REASONS.length];
      } else if (clStatus === "query") {
        remarks = "Additional supporting claim documents requested by advisor.";
      } else if (clStatus === "under_investigation") {
        remarks = "Assigned to licensed surveyor / TPA medical desk for verification.";
      } else if (clStatus === "submitted" || clStatus === "pending") {
        remarks = "Claim submitted with initial supporting documents and awaiting assessment.";
      } else {
        remarks = "Saved as draft by customer.";
      }

      const clIns = await client.query(
        `INSERT INTO claims (
          application_id, claim_type, incident_date, description, claim_amount,
          deduction_amount, approved_amount, status, insurer_ref_no, remarks,
          settlement_details, created_at, updated_at, created_by, updated_by
        ) VALUES (
          $1, $2, $3::date, $4, $5,
          $6, $7, $8, $9, $10,
          $11, $12, $13, $14, $15
        ) RETURNING id`,
        [
          appId,
          claimType,
          incidentDate,
          description,
          claimAmount,
          deductionAmount,
          approvedAmount,
          clStatus,
          insurerRefNo,
          remarks,
          JSON.stringify(details),
          claimCreatedAt,
          claimUpdatedAt,
          cust.id,
          clStatus === "draft" || clStatus === "submitted" ? cust.id : cust.agentId,
        ]
      );
      const claimId = clIns.rows[0].id;

      // Claim documents (copied from existing DB documents)
      const clDocStatus =
        clStatus === "approved" || clStatus === "settled"
          ? "approved"
          : clStatus === "rejected"
            ? "rejected"
            : "pending";
      for (const dType of claimDocTypes) {
        await insertSeedDocument({
          ownerUserId: cust.id,
          applicationId: appId,
          claimId,
          docType: dType,
          baseFileName: `CLM_${claimId}_${cust.firstName}_${dType.replace(/\s+/g, "_")}`,
          status: clDocStatus,
          remarks: clDocStatus === "approved" ? "Claim document verified." : null,
          createdAt: claimCreatedAt,
          createdBy: cust.id,
          updatedBy: clDocStatus === "pending" ? cust.id : cust.agentId,
        });
      }

      if (clStatus === "query") {
        await client.query(
          `INSERT INTO queries (claim_id, sender_user_id, message, created_at, created_by)
           VALUES ($1, $2, $3, $4, $2)`,
          [claimId, cust.agentId, CLAIM_QUERY_MSGS[idx % CLAIM_QUERY_MSGS.length], claimUpdatedAt]
        );
      }

      // Claim tracking history
      await client.query(
        `INSERT INTO tracking_history (
          user_id, user_role, category, event, entity_type, entity_id,
          application_id, claim_id, from_status, to_status, remarks, details, created_at
        ) VALUES ($1, 'customer', 'claim', $2, 'claims', $3, $4, $3, NULL, $5, $6, '{}'::jsonb, $7)`,
        [
          cust.id,
          clStatus === "draft" ? "claim_saved_draft" : "claim_submitted",
          claimId,
          appId,
          clStatus === "draft" ? "draft" : "submitted",
          clStatus === "draft"
            ? `Claim CLM-${claimId} saved as draft for ${policyNumber}`
            : `Claim CLM-${claimId} submitted for ₹${claimAmount.toLocaleString("en-IN")} on ${policyNumber}`,
          claimCreatedAt,
        ]
      );

      if (clStatus === "query") {
        await client.query(
          `INSERT INTO tracking_history (
            user_id, user_role, category, event, entity_type, entity_id,
            application_id, claim_id, from_status, to_status, remarks, details, created_at
          ) VALUES ($1, 'agent', 'query', 'claim_query_raised', 'claims', $2, $3, $2, 'submitted', 'query', $4, '{}'::jsonb, $5)`,
          [cust.agentId, claimId, appId, `Query raised: ${CLAIM_QUERY_MSGS[idx % CLAIM_QUERY_MSGS.length]}`, claimUpdatedAt]
        );
      } else if (clStatus === "approved" || clStatus === "settled") {
        await client.query(
          `INSERT INTO tracking_history (
            user_id, user_role, category, event, entity_type, entity_id,
            application_id, claim_id, from_status, to_status, remarks, details, created_at
          ) VALUES ($1, 'agent', 'claim', 'claim_approved', 'claims', $2, $3, $2, 'submitted', $4, $5, '{}'::jsonb, $6)`,
          [
            cust.agentId,
            claimId,
            appId,
            clStatus,
            `Insurer approval recorded (${insurerRefNo}) — Net payout ₹${approvedAmount.toLocaleString("en-IN")}`,
            claimUpdatedAt,
          ]
        );
      } else if (clStatus === "rejected") {
        await client.query(
          `INSERT INTO tracking_history (
            user_id, user_role, category, event, entity_type, entity_id,
            application_id, claim_id, from_status, to_status, remarks, details, created_at
          ) VALUES ($1, 'agent', 'claim', 'claim_rejected', 'claims', $2, $3, $2, 'submitted', 'rejected', $4, '{}'::jsonb, $5)`,
          [cust.agentId, claimId, appId, `Claim rejected: ${remarks}`, claimUpdatedAt]
        );
      } else if (clStatus === "under_investigation" || clStatus === "pending") {
        await client.query(
          `INSERT INTO tracking_history (
            user_id, user_role, category, event, entity_type, entity_id,
            application_id, claim_id, from_status, to_status, remarks, details, created_at
          ) VALUES ($1, 'agent', 'claim', 'claim_status_updated', 'claims', $2, $3, $2, 'submitted', $4, $5, '{}'::jsonb, $6)`,
          [cust.agentId, claimId, appId, clStatus, remarks, claimUpdatedAt]
        );
      }
    }

    // 9. Query exact commission & revenue summary inside the transaction
    const revSummary = await client.query(`
      SELECT
        COUNT(*)::int AS approved_apps,
        COALESCE(SUM(premium_amount), 0)::numeric(14,2) AS total_base_premium,
        COALESCE(SUM(gross_commission), 0)::numeric(14,2) AS total_gross_commission,
        COALESCE(SUM(platform_charge), 0)::numeric(14,2) AS total_platform_charges,
        COALESCE(SUM(gst_amount), 0)::numeric(14,2) AS total_gst,
        COALESCE(SUM(tds_amount), 0)::numeric(14,2) AS total_tds,
        COALESCE(SUM(net_commission), 0)::numeric(14,2) AS total_agent_net_commission
      FROM v_application_commissions
    `);

    const paySummary = await client.query(`
      SELECT
        COALESCE(SUM(CASE WHEN payment_type = 'registration_fee' AND status = 'success' THEN amount ELSE 0 END), 0)::numeric(14,2) AS reg_fees,
        COALESCE(SUM(CASE WHEN payment_type = 'policy_premium' AND status = 'success' THEN amount ELSE 0 END), 0)::numeric(14,2) AS premium_collected
      FROM payments
    `);

    await client.query("COMMIT");

    const rev = revSummary.rows[0];
    const pay = paySummary.rows[0];
    const totalPlatformRevenue = Number(pay.reg_fees) + Number(rev.total_platform_charges);

    console.log("\n=== COMPREHENSIVE SEED COMPLETED SUCCESSFULLY ===");
    console.log("Seeded applications by status:", statusTotals, `Total: ${appCounter}`);
    console.log(
      "Seeded claims (50% of approved running policies):",
      claimStatusTotals,
      `Total: ${claimCandidates.length} / ${seededApprovedApps.length}`
    );
    console.log(`Unique active policies used in applications: ${touchedPolicyIds.size} / ${allActivePolicies.length}`);
    console.log(`Payments created in run: ${totalPaymentsCreated}`);
    console.log("Commission & Revenue Summary (All DB):");
    console.table([
      {
        approved_policies: rev.approved_apps,
        premium_collected_inr: pay.premium_collected,
        registration_fees_inr: pay.reg_fees,
        gross_commission_inr: rev.total_gross_commission,
        platform_charges_inr: rev.total_platform_charges,
        gst_on_commission_inr: rev.total_gst,
        tds_on_commission_inr: rev.total_tds,
        agent_net_commission_inr: rev.total_agent_net_commission,
        total_platform_revenue_inr: totalPlatformRevenue.toFixed(2),
      },
    ]);
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("SEED FAILED (ROLLED BACK):", err);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
})();
