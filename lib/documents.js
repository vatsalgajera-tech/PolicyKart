import { normalizeCategoryType } from "@/lib/eligibility";

export const COMMON_DOCUMENT_TYPES = [
  "Photo",
  "Signature",
  "ID Proof",
  "Address Proof",
  "Cancelled Cheque",
];

export const CATEGORY_DOCUMENT_TYPES = {
  Health: ["Previous Policy Copy", "Medical Reports", "Discharge Summary"],
  Vehicle: ["RC Book", "Driving License", "Vehicle 4-Side Photos"],
  Life: [],
  Travel: [],
  Home: [],
};

export const CATEGORY_REQUIRED_DOCUMENT_TYPES = {
  Health: [],
  Vehicle: ["RC Book", "Driving License", "Vehicle 4-Side Photos"],
  Life: [],
  Travel: [],
  Home: [],
};

const DOC_TYPE_TO_CATEGORY = new Map();
for (const docType of COMMON_DOCUMENT_TYPES) {
  DOC_TYPE_TO_CATEGORY.set(docType.toLowerCase(), "Common");
}
for (const [category, docTypes] of Object.entries(CATEGORY_DOCUMENT_TYPES)) {
  for (const docType of docTypes) {
    DOC_TYPE_TO_CATEGORY.set(docType.toLowerCase(), category);
  }
}

/**
 * Determine which category a document belongs to ("Common", "Health", "Vehicle", "Life", etc.).
 */
export function getDocumentCategory(doc) {
  if (!doc) return "Common";

  const rawType =
    typeof doc === "string"
      ? doc
      : doc.documentType ?? doc.document_type ?? "";
  const key = String(rawType).trim().toLowerCase();
  const knownCategory = DOC_TYPE_TO_CATEGORY.get(key);
  if (knownCategory && knownCategory !== "Common") {
    return knownCategory;
  }

  if (typeof doc === "object" && doc.category) {
    const rawCat = String(doc.category).trim();
    if (rawCat.toLowerCase() === "common") return "Common";
    return normalizeCategoryType(rawCat);
  }

  return knownCategory || "Common";
}

/**
 * Return true if the document is either a common document or belongs to the given policy category.
 */
export function isDocumentAllowedForCategory(doc, policyCategoryName) {
  const docCategory = getDocumentCategory(doc);
  if (!docCategory || docCategory === "Common") return true;
  return docCategory === normalizeCategoryType(policyCategoryName);
}

/**
 * Filter a list of documents to only those relevant to a policy category (category-specific + common).
 */
export function filterDocumentsForCategory(docs, policyCategoryName) {
  if (!Array.isArray(docs)) return [];
  return docs.filter((doc) => isDocumentAllowedForCategory(doc, policyCategoryName));
}

/**
 * Return the deduplicated list of mandatory document types for the given policy categories.
 */
export function getRequiredDocumentsForCategories(categories) {
  const required = [...COMMON_DOCUMENT_TYPES];
  const seen = new Set(required);
  for (const rawCat of categories || []) {
    const cat = normalizeCategoryType(rawCat);
    const catRequired = CATEGORY_REQUIRED_DOCUMENT_TYPES[cat] || [];
    for (const docType of catRequired) {
      if (!seen.has(docType)) {
        seen.add(docType);
        required.push(docType);
      }
    }
  }
  return required;
}

function formatPolicyTerm(months) {
  const m = Number(months || 12);
  if (m % 12 === 0) {
    const yrs = m / 12;
    return `${yrs} ${yrs === 1 ? "Year" : "Years"}`;
  }
  return `${m} Months`;
}

/**
 * Build category-scoped form_data for a single application so multi-category
 * submissions do not leak unrelated category specifics onto separate applications.
 */
export function buildApplicationFormData(formData, policy) {
  const base = { ...(formData || {}) };
  const appCat = normalizeCategoryType(policy?.category_name);
  const categoryKeys = {
    Health: "health",
    Vehicle: "vehicle",
    Life: "life",
    Travel: "travel",
    Home: "home",
  };

  for (const [cat, key] of Object.entries(categoryKeys)) {
    if (cat !== appCat) {
      delete base[key];
    }
  }

  if (policy?.name) {
    base.planName = policy.name;
  }
  if (policy?.coverage != null) {
    base.sumInsured = String(policy.coverage);
  }
  if (policy?.term_months != null) {
    base.policyTerm = formatPolicyTerm(policy.term_months);
  }

  return base;
}
