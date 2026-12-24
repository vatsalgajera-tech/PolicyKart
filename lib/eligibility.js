/**
 * Convert active DB category records into deduplicated short insurance type labels
 * (e.g. "Life Insurance" -> "Life").
 */
export function getPlatformCategoryLabels(categories) {
  const seen = new Set();
  const labels = [];
  for (const cat of categories || []) {
    const rawName = typeof cat === "string" ? cat : cat?.name;
    const label = String(rawName || "").replace(/\s*Insurance$/i, "").trim();
    if (label && !seen.has(label.toLowerCase())) {
      seen.add(label.toLowerCase());
      labels.push(label);
    }
  }
  return labels;
}

/**
 * Filter selected insurance types to only those matching active platform categories,
 * returning their canonical platform labels.
 */
export function filterPlatformInsuranceTypes(selectedTypes, categoriesOrLabels) {
  const labels =
    Array.isArray(categoriesOrLabels) && typeof categoriesOrLabels[0] === "string"
      ? categoriesOrLabels
      : getPlatformCategoryLabels(categoriesOrLabels);
  const labelMap = new Map(labels.map((label) => [label.toLowerCase(), label]));
  return Array.from(
    new Set(
      (Array.isArray(selectedTypes) ? selectedTypes : [])
        .map((t) => labelMap.get(String(t || "").replace(/\s*Insurance$/i, "").trim().toLowerCase()))
        .filter(Boolean)
    )
  );
}

/**
 * Normalize a category name (e.g. "Life Insurance", "Health", "Vehicle")
 * to its canonical short type label used in customer requirements.
 */
export function normalizeCategoryType(categoryName) {
  const n = String(categoryName || "").trim().toLowerCase();
  if (!n) return "Other";
  if (n.includes("life")) return "Life";
  if (n.includes("health")) return "Health";
  if (n.includes("vehicle") || n.includes("motor")) return "Vehicle";
  if (n.includes("travel")) return "Travel";
  if (n.includes("home")) return "Home";
  return String(categoryName || "").replace(/\s*Insurance$/i, "").trim() || "Other";
}

function normalizeVehicleType(vType) {
  const v = String(vType || "").trim().toLowerCase();
  if (!v) return "";
  if (v.includes("two") || v.includes("2w") || v.includes("bike")) return "two-wheeler";
  if (v.includes("commercial") || v.includes("ev")) return "commercial";
  if (v.includes("car") || v.includes("four") || v.includes("4w") || v.includes("private")) {
    return "four-wheeler";
  }
  return v;
}

/**
 * Evaluate whether a policy is eligible for a customer based on their
 * `requirements` JSONB and the policy's `category_name` + `eligibility_rules`.
 *
 * Returns:
 * - eligible: boolean
 * - reasons: string[] (why it was filtered out when eligible === false)
 * - conditionsApply: boolean (true when eligible but special underwriting conditions apply)
 * - categoryLabel: string ("Life" | "Health" | "Vehicle" | ...)
 */
export function evaluatePolicyEligibility(policy, customer) {
  const req = customer?.requirements || {};
  const rules = policy?.eligibility_rules || {};
  const categoryLabel = normalizeCategoryType(policy?.category_name);
  const reasons = [];

  // 1. Required insurance type check
  const requiredTypes = Array.isArray(req.types)
    ? req.types.map((t) => normalizeCategoryType(t))
    : [];
  if (requiredTypes.length > 0 && !requiredTypes.includes(categoryLabel)) {
    reasons.push(`Needs ${requiredTypes.join(", ")} (not ${categoryLabel})`);
  }

  // 2. Age check
  const age = Number(req.age ?? customer?.basic_details?.age);
  if (Number.isFinite(age) && age > 0) {
    if (rules.minAge != null && age < Number(rules.minAge)) {
      reasons.push(`Min age ${rules.minAge} yrs (customer is ${age})`);
    }
    if (rules.maxAge != null && age > Number(rules.maxAge)) {
      reasons.push(`Max age ${rules.maxAge} yrs (customer is ${age})`);
    }
  }

  // 3. Income check
  const income = Number(req.income);
  if (Number.isFinite(income) && rules.minIncome != null && Number(rules.minIncome) > 0) {
    if (income < Number(rules.minIncome)) {
      reasons.push(`Min income ₹${Number(rules.minIncome).toLocaleString("en-IN")}`);
    }
  }

  // 4. Life-specific smoker check
  if (categoryLabel === "Life" && rules.smokerAllowed === false && req.life?.isSmoker) {
    reasons.push("Non-smokers only");
  }

  // 5. Vehicle-specific checks
  if (categoryLabel === "Vehicle") {
    const custVehType = normalizeVehicleType(req.vehicle?.type);
    const ruleVehType = normalizeVehicleType(rules.vehicleType);
    const ruleVehTypes = Array.isArray(rules.vehicleTypes)
      ? rules.vehicleTypes.map(normalizeVehicleType)
      : [];

    if (custVehType) {
      if (ruleVehType && ruleVehType !== custVehType) {
        reasons.push(`For ${rules.vehicleType} only`);
      } else if (ruleVehTypes.length > 0 && !ruleVehTypes.includes(custVehType)) {
        reasons.push(`For ${rules.vehicleTypes.join(", ")} only`);
      }
    }

    const custVehAge = Number(req.vehicle?.age);
    const maxVehAge = rules.vehicleAgeMaxYears ?? rules.maxVehicleAge;
    if (Number.isFinite(custVehAge) && maxVehAge != null && custVehAge > Number(maxVehAge)) {
      reasons.push(`Max vehicle age ${maxVehAge} yrs`);
    }
  }

  // Determine whether underwriting conditions apply for eligible policies
  let conditionsApply = false;
  if (reasons.length === 0) {
    if (categoryLabel === "Health" && req.health?.hasPed) {
      conditionsApply = true;
    } else if (categoryLabel === "Life" && req.life?.isSmoker) {
      conditionsApply = true;
    } else if (rules.minIncome && Number(rules.minIncome) > 0) {
      conditionsApply = true;
    }
  }

  return {
    eligible: reasons.length === 0,
    reasons,
    conditionsApply,
    categoryLabel,
  };
}
