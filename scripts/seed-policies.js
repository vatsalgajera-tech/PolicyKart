const { Pool } = require("pg");

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

(async () => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const adminRes = await client.query(
      `SELECT id FROM users WHERE role = 'admin' ORDER BY id ASC LIMIT 1`
    );
    const adminId = adminRes.rows[0]?.id || 1;

    const compRes = await client.query(`SELECT id, short_code FROM companies ORDER BY id ASC`);
    const catRes = await client.query(`SELECT id, name FROM categories ORDER BY id ASC`);

    const compByCode = {};
    for (const c of compRes.rows) compByCode[c.short_code] = c.id;

    const catByName = {};
    for (const c of catRes.rows) {
      const n = c.name.toLowerCase();
      if (n.includes("life")) catByName.life = c.id;
      else if (n.includes("vehicle")) catByName.vehicle = c.id;
      else if (n.includes("health")) catByName.health = c.id;
    }

    const policies = [
      // LIC of India (5 policies)
      {
        company: "LIC",
        cat: "life",
        uin: "512N310V02",
        name: "LIC Tech Term Pure Protection",
        coverage: 10000000,
        premium: 14500,
        term_months: 240,
        free_look_days: 30,
        commission_rate: 15,
        benefits: "High sum assured term cover with level or increasing cover option, smoker/non-smoker differential rates, and tax benefits under Section 80C & 10(10D).",
        exclusions: "Suicide within 12 months from date of commencement of risk (80% of premiums paid refunded).",
        terms: "Grace period of 30 days for yearly/half-yearly modes; revival allowed within 5 years of first unpaid premium.",
        eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 300000 },
        product_details: { claimSettlementRatio: "98.62%", payoutOptions: ["Lump Sum", "Monthly Installments"], riderAvailable: true },
      },
      {
        company: "LIC",
        cat: "life",
        uin: "512N278V03",
        name: "LIC Jeevan Anand Endowment Plan",
        coverage: 1500000,
        premium: 42000,
        term_months: 240,
        free_look_days: 15,
        commission_rate: 18,
        benefits: "Dual benefit of savings and whole-life risk cover. Sum assured + simple reversionary bonuses paid on maturity, with life cover continuing after maturity.",
        exclusions: "Suicide exclusion applies for the first 12 months; policy lapses if premiums are unpaid beyond grace period.",
        terms: "Loan facility available after 2 full years of premium payment; surrender value payable after 2 years.",
        eligibility_rules: { minAge: 18, maxAge: 50, minIncome: 250000 },
        product_details: { bonusType: "Simple Reversionary + Final Additional Bonus", loanAvailable: true },
      },
      {
        company: "LIC",
        cat: "life",
        uin: "512N312V01",
        name: "LIC Jeevan Umang Whole Life Income",
        coverage: 2500000,
        premium: 68500,
        term_months: 300,
        free_look_days: 15,
        commission_rate: 16,
        benefits: "Guaranteed 8% of Basic Sum Assured paid annually after premium paying term until age 100, plus lump sum maturity at age 100.",
        exclusions: "Suicide within 12 months; riders subject to accidental/disability terms.",
        terms: "Premium paying terms available: 15, 20, 25, or 30 years.",
        eligibility_rules: { minAge: 18, maxAge: 55, minIncome: 400000 },
        product_details: { annualSurvivalBenefit: "8% of Sum Assured", maturityAge: 100 },
      },
      {
        company: "LIC",
        cat: "life",
        uin: "512N334V01",
        name: "LIC Bima Jyoti Guaranteed Return",
        coverage: 1000000,
        premium: 51200,
        term_months: 180,
        free_look_days: 15,
        commission_rate: 14,
        benefits: "Non-linked, non-participating plan offering guaranteed additions of ₹50 per ₹1,000 Basic Sum Assured each policy year.",
        exclusions: "Standard 12-month suicide clause.",
        terms: "Limited premium payment term of Policy Term minus 5 years.",
        eligibility_rules: { minAge: 18, maxAge: 60, minIncome: 300000 },
        product_details: { guaranteedAddition: "₹50 per ₹1,000 SA/year", taxBenefit: "80C & 10(10D)" },
      },
      {
        company: "LIC",
        cat: "health",
        uin: "512N318V01",
        name: "LIC Arogya Rakshak",
        coverage: 500000,
        premium: 9800,
        term_months: 12,
        free_look_days: 30,
        commission_rate: 12,
        benefits:
          "Fixed Daily Hospital Cash Benefit (₹2,500–₹10,000/day, doubled in ICU)\nMajor Surgical Benefit up to 100x Daily Benefit irrespective of actual bill\nDaycare & Other Surgical Benefits\nAuto Step-Up Benefit: 5% annual increase in Daily Benefit\nNo-Claim Benefit: 5% addition every 3 claim-free years\nAmbulance & Health Check-up benefit\nPremium Waiver for 1 year after Major Surgery\nTax benefit u/s 80D",
        exclusions:
          "90-day general waiting period (except accidental injury)\n24-month waiting period for listed surgeries\nPre-existing conditions during 48-month waiting period\nPregnancy/childbirth unless ectopic\nCosmetic or dental treatment\nSelf-inflicted injury or substance abuse\nTreatment outside India",
        terms: "Renewable up to age 80 (principal insured) and 25 (children). Grace period 30 days.",
        eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 100000 },
        product_details: {
          coverType: "Individual / Family",
          csr: "98.5%",
          paymentFrequency: "Yearly / Half-Yearly",
          gstPercent: 18,
          copayText: "Not applicable (Fixed-benefit payout)",
          claimProcess:
            "Submit discharge summary, hospital bills & claim form within 30 days of discharge. Fixed benefit paid directly to bank account.",
          cashlessNetwork: "Pan-India",
          waitingPeriodDays: 90,
        },
        brochure: "LIC_Arogya_Rakshak.pdf",
      },

      // HDFC ERGO (6 policies)
      {
        company: "HDFC",
        cat: "vehicle",
        uin: "146N022V03",
        name: "HDFC ERGO Zero-Dep Private Car",
        coverage: 950000,
        premium: 13400,
        term_months: 12,
        free_look_days: 15,
        commission_rate: 12,
        benefits: "100% bumper-to-bumper claim settlement without depreciation deduction on plastic, rubber, glass, and fiber parts, plus 24x7 roadside assistance.",
        exclusions: "Driving without valid license, under influence of alcohol/drugs, consequential damage, electrical/mechanical breakdown.",
        terms: "Up to 2 zero-depreciation claims per policy year; NCB protection available.",
        eligibility_rules: { vehicleAgeMaxYears: 5, vehicleType: "Four-Wheeler" },
        product_details: {
          coverType: "Comprehensive + Zero Dep",
          csr: "98.5%",
          paymentFrequency: "Yearly",
          gstPercent: 18,
          copayText: "₹1,000 compulsory deductible",
          claimProcess: "Self-video survey on HDFC ERGO mobile app; cashless repair across 8,500+ garages.",
          cashlessGarages: "8,500+",
          roadsideAssistance: true,
          zeroDep: true,
        },
      },
      {
        company: "HDFC",
        cat: "vehicle",
        uin: "146N031V01",
        name: "HDFC ERGO Two-Wheeler Comprehensive",
        coverage: 125000,
        premium: 2350,
        term_months: 12,
        free_look_days: 15,
        commission_rate: 10,
        benefits: "Covers own damage, theft, fire, natural calamities, and mandatory ₹15 lakh Personal Accident cover for owner-driver.",
        exclusions: "Wear and tear, racing/speed testing, riding without valid DL.",
        terms: "Instant digital policy issuance with 50% NCB transfer.",
        eligibility_rules: { vehicleAgeMaxYears: 10, vehicleType: "Two-Wheeler" },
        product_details: {
          coverType: "Comprehensive Two-Wheeler",
          csr: "98.5%",
          paymentFrequency: "Yearly / Multi-Year",
          gstPercent: 18,
          copayText: "₹100 compulsory deductible",
          claimProcess: "Instant digital claim via HDFC ERGO app with cashless garage settlement.",
          personalAccidentCover: "₹15,00,000",
          instantIssuance: true,
        },
      },
      {
        company: "HDFC",
        cat: "health",
        uin: "HDFHLIP22156V022122",
        name: "HDFC ERGO Optima Secure",
        coverage: 1500000,
        premium: 22400,
        term_months: 12,
        free_look_days: 15,
        commission_rate: 15,
        benefits:
          "2X Coverage from Day 1 (100% Base + 100% Secure Benefit automatically)\nPlus Benefit: 50% bonus every year up to 100% irrespective of claims\nZero Room-Rent & ICU capping (any room category)\nProtect Benefit: Covers non-medical consumables (gloves, PPE, syringes)\nPre (60 days) & Post (180 days) hospitalization expenses\nUnlimited 100% Automatic Restoration\nPreventive health check-up & E-opinion for critical illness\nTax benefit u/s 80D",
        exclusions:
          "30-day initial waiting period\n24-month specific illness waiting period\n36-month pre-existing disease waiting period\nCosmetic surgery & infertility/IVF\nAlcohol/drug rehabilitation\nExperimental/unproven procedures\nAdventure sports injuries",
        terms: "Pre-policy medical screening required for age 46+ or declared PED. Lifelong renewability with portability support.",
        eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 300000 },
        product_details: {
          coverType: "Individual / Family Floater",
          csr: "98.5%",
          paymentFrequency: "Yearly / Multi-Year (2 or 3 Years)",
          gstPercent: 18,
          copayText: "0% Co-pay across all ages",
          claimProcess:
            "Cashless pre-authorization within 2 hours across 13,000+ hospitals; reimbursement settled within 7 working days via app.",
          networkHospitals: "13,000+",
          roomRentLimit: "No Capping",
          restoreBenefit: "100%",
        },
        brochure: "HDFC_Optima_Secure.pdf",
      },
      {
        company: "HDFC",
        cat: "health",
        uin: "146N118V01",
        name: "HDFC ERGO My:Health Suraksha",
        coverage: 1000000,
        premium: 14200,
        term_months: 12,
        free_look_days: 15,
        commission_rate: 14,
        benefits: "In-patient hospitalization, 60 days pre & 180 days post hospitalization, AYUSH treatment, and home healthcare.",
        exclusions: "War, nuclear perils, cosmetic surgery, experimental treatments.",
        terms: "Cumulative bonus of 10% per claim-free year up to 100%.",
        eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 200000 },
        product_details: { prePostDays: "60 / 180", ayushCover: true },
      },
      {
        company: "HDFC",
        cat: "vehicle",
        uin: "146N055V01",
        name: "HDFC ERGO Commercial EV Shield",
        coverage: 1400000,
        premium: 19800,
        term_months: 12,
        free_look_days: 15,
        commission_rate: 11,
        benefits: "Dedicated electric vehicle battery & charger protection, water-logging cover, and third-party liability.",
        exclusions: "Overloading beyond permit capacity; unauthorized modifications.",
        terms: "Includes battery pack surge and short-circuit protection.",
        eligibility_rules: { vehicleAgeMaxYears: 5, vehicleType: "EV / Commercial" },
        product_details: { batteryProtect: true, chargerCover: true },
      },
      {
        company: "HDFC",
        cat: "health",
        uin: "146N129V01",
        name: "HDFC ERGO Critical Illness Platinum",
        coverage: 2500000,
        premium: 11900,
        term_months: 12,
        free_look_days: 15,
        commission_rate: 15,
        benefits: "Lump-sum payout on diagnosis of 37 critical illnesses including cancer, heart attack, stroke, and organ transplant.",
        exclusions: "90-day initial waiting period; 30-day survival period post-diagnosis.",
        terms: "Tax deduction under Section 80D.",
        eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 300000 },
        product_details: { illnessesCovered: 37, payoutMode: "100% Lump Sum" },
      },

      // ICICI Lombard (5 policies)
      {
        company: "ICICI",
        cat: "vehicle",
        uin: "115N045V02",
        name: "ICICI Lombard Car Shield Plus",
        coverage: 1100000,
        premium: 15200,
        term_months: 12,
        free_look_days: 15,
        commission_rate: 12,
        benefits: "Engine & hydrostatic lock cover, return-to-invoice, key replacement, and instant video-inspection claim settlement.",
        exclusions: "General aging, tyre damage without accident, driving without valid PUC/DL.",
        terms: "Cashless repairs at 5,800+ preferred garages across India.",
        eligibility_rules: { vehicleAgeMaxYears: 7, vehicleType: "Four-Wheeler" },
        product_details: { returnToInvoice: true, engineProtect: true, garages: "5,800+" },
      },
      {
        company: "ICICI",
        cat: "vehicle",
        uin: "115N062V01",
        name: "ICICI Lombard Two-Wheeler Secure",
        coverage: 140000,
        premium: 2650,
        term_months: 12,
        free_look_days: 15,
        commission_rate: 10,
        benefits: "Comprehensive cover against theft, accident, fire, and flood with zero-dep add-on for bikes up to 5 years old.",
        exclusions: "Consequential loss, mechanical failure, drunk driving.",
        terms: "Paperless renewal with instant NCB retention.",
        eligibility_rules: { vehicleAgeMaxYears: 10, vehicleType: "Two-Wheeler" },
        product_details: { zeroDepAvailable: true, cashlessGarages: "4,000+" },
      },
      {
        company: "ICICI",
        cat: "health",
        uin: "ICIHLIP25011V012425",
        name: "ICICI Lombard Elevate Super Health",
        coverage: 2000000,
        premium: 25900,
        term_months: 12,
        free_look_days: 15,
        commission_rate: 15,
        benefits:
          "Infinite Sum Insured option (unlimited claim amount for one claim in lifetime)\nPower Booster: 100% cumulative bonus every year regardless of claims\nJumpstart Rider: Reduces PED waiting period from 3 years to just 30 days (for Asthma/BP/Diabetes)\nReset Benefit: Unlimited 100% restoration for related & unrelated illnesses\nZero room-rent restriction & consumables covered\nAir ambulance & worldwide emergency cover\nWellness & fitness reward discounts up to 30%\nTax benefit u/s 80D",
        exclusions:
          "30-day initial waiting period\n24-month specific illness waiting period\n36-month PED waiting period (unless Jumpstart opted)\nCosmetic or aesthetic procedures\nInfertility & assisted reproduction\nDrug/alcohol abuse\nUnproven treatments",
        terms: "Lifelong renewability. Optional maternity & newborn cover available. Grace period 30 days.",
        eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 400000 },
        product_details: {
          coverType: "Individual / Family Floater",
          csr: "98.5%",
          paymentFrequency: "Yearly / Half-Yearly / Monthly",
          gstPercent: 18,
          copayText: "0% Co-pay",
          claimProcess:
            "100% digital cashless claims via IL TakeCare app across 10,000+ hospitals; 15-day reimbursement SLA.",
          unlimitedReset: true,
          teleConsult: true,
        },
        brochure: "ICICI_Elevate_Health.pdf",
      },
      {
        company: "BAJAJ",
        cat: "health",
        uin: "BAJHLIP23045V042223",
        name: "Bajaj Allianz Health Guard Gold",
        coverage: 1200000,
        premium: 20500,
        term_months: 12,
        free_look_days: 15,
        commission_rate: 15,
        benefits:
          "Cashless hospitalization across 8,000+ network hospitals\n100% Sum Insured Refill for unrelated illnesses\nPre (60 days) & Post (90 days) hospitalization expenses\nMaternity & Newborn baby cover (after waiting period)\nBariatric surgery & Ayurvedic/Homeopathic inpatient cover\nConvalescence benefit of ₹5,000 on 10+ day stay\nFree preventive health check-up every 3 years\nTax deduction u/s 80D",
        exclusions:
          "30-day initial waiting period\n24-month specific disease waiting period\n36-month pre-existing disease waiting period\nCosmetic or dental treatment (unless accidental)\nSubstance abuse or self-harm\nUnproven experimental therapies\nWar or nuclear perils",
        terms: "Lifelong renewability. 10% cumulative bonus per claim-free year up to 100%. Grace period 30 days.",
        eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 250000 },
        product_details: {
          coverType: "Individual / Family Floater",
          csr: "99.04%",
          paymentFrequency: "Yearly / Multi-Year",
          gstPercent: 18,
          copayText: "0% Co-pay for metro/non-metro zones",
          claimProcess:
            "60-minute cashless pre-authorization at network hospitals; 10-day reimbursement via Caringly Yours app.",
          networkHospitals: "8,000+",
          maternityCover: true,
        },
        brochure: "Bajaj_Health_Guard_Gold.pdf",
      },
      {
        company: "ICICI",
        cat: "health",
        uin: "115N105V01",
        name: "ICICI Lombard Health Booster Super Top-Up",
        coverage: 3000000,
        premium: 6900,
        term_months: 12,
        free_look_days: 15,
        commission_rate: 13,
        benefits: "High-value super top-up over ₹5 lakh deductible, ideal for families with existing corporate mediclaim.",
        exclusions: "Claims below aggregate annual deductible; standard PED waiting.",
        terms: "Aggregate deductible applies once per policy year.",
        eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 250000 },
        product_details: { deductible: "₹5,00,000", maxCover: "₹30,00,000" },
      },
      {
        company: "ICICI",
        cat: "life",
        uin: "115N112V01",
        name: "ICICI Accidental & Term Shield",
        coverage: 5000000,
        premium: 8400,
        term_months: 120,
        free_look_days: 15,
        commission_rate: 14,
        benefits: "Accidental death, permanent total/partial disability, and weekly income replacement benefit.",
        exclusions: "Adventure sports, self-harm, war/terrorism.",
        terms: "Worldwide 24x7 coverage.",
        eligibility_rules: { minAge: 18, maxAge: 60, minIncome: 250000 },
        product_details: { worldwideCover: true, disabilityBenefit: "100% SA" },
      },

      // Star Health (6 policies)
      {
        company: "STAR",
        cat: "health",
        uin: "129N088V03",
        name: "Star Family Health Optima",
        coverage: 1500000,
        premium: 18900,
        term_months: 12,
        free_look_days: 15,
        commission_rate: 15,
        benefits: "3X automatic restoration of sum insured, newborn baby cover from Day 16, donor expenses, and annual preventive health checkup.",
        exclusions: "30-day initial waiting; 24-month specific illness; 36-month PED.",
        terms: "14,000+ cashless network hospitals; no third-party administrator (in-house claim settlement).",
        eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 250000 },
        product_details: { networkHospitals: "14,000+", autoRestore: "300%", inHouseClaims: true },
      },
      {
        company: "STAR",
        cat: "health",
        uin: "129N094V02",
        name: "Star Comprehensive Family Floater",
        coverage: 2500000,
        premium: 24500,
        term_months: 12,
        free_look_days: 15,
        commission_rate: 16,
        benefits: "Includes maternity & newborn cover, bariatric surgery, accidental death cover, and 100% bonus on claim-free years.",
        exclusions: "24-month maternity waiting; standard non-medical exclusions.",
        terms: "Single private A/C room eligibility with zero co-payment.",
        eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 400000 },
        product_details: { maternityCover: true, roomType: "Single Private A/C", coPay: "0%" },
      },
      {
        company: "STAR",
        cat: "health",
        uin: "129N101V01",
        name: "Star Senior Citizens Red Carpet",
        coverage: 1000000,
        premium: 26800,
        term_months: 12,
        free_look_days: 15,
        commission_rate: 14,
        benefits: "Designed for ages 60–75 with no pre-insurance medical screening required and PED coverage from 13th month.",
        exclusions: "30% co-payment on PED claims; 50% on non-PED in certain tiers.",
        terms: "Outpatient consultation cover at network hospitals.",
        eligibility_rules: { minAge: 60, maxAge: 75, minIncome: 150000 },
        product_details: { preMedicalCheckup: "Not Required", pedWaitingMonths: 12 },
      },
      {
        company: "STAR",
        cat: "health",
        uin: "129N115V01",
        name: "Star Diabetes Safe Plan",
        coverage: 1000000,
        premium: 19400,
        term_months: 12,
        free_look_days: 15,
        commission_rate: 15,
        benefits: "Day-1 coverage for Type 1 & Type 2 diabetes complications, dialysis, and diabetic retinopathy.",
        exclusions: "Pre-existing non-diabetic conditions subject to 36-month waiting.",
        terms: "Plan A covers diabetes from Day 1; Plan B has 12-month waiting.",
        eligibility_rules: { minAge: 18, maxAge: 65, minIncome: 250000 },
        product_details: { diabetesCover: "Day 1 (Plan A)", dialysisCover: true },
      },
      {
        company: "STAR",
        cat: "health",
        uin: "129N122V01",
        name: "Star Cardiac Care Platinum",
        coverage: 1500000,
        premium: 22900,
        term_months: 12,
        free_look_days: 15,
        commission_rate: 15,
        benefits: "Specially crafted for individuals who have undergone angioplasty or bypass surgery, covering cardiac & non-cardiac hospitalization.",
        exclusions: "90-day waiting period for cardiac ailments.",
        terms: "Annual cardiac health checkup included.",
        eligibility_rules: { minAge: 18, maxAge: 70, minIncome: 250000 },
        product_details: { cardiacFocus: true, waitingDays: 90 },
      },
      {
        company: "STAR",
        cat: "health",
        uin: "129N130V01",
        name: "Star Young Star Gold",
        coverage: 1000000,
        premium: 9800,
        term_months: 12,
        free_look_days: 15,
        commission_rate: 14,
        benefits: "Affordable plan for young adults under 40 with 1-year PED waiting, e-medical opinion, and wellness reward discounts up to 10%.",
        exclusions: "12-month PED waiting; 24-month specific illness waiting.",
        terms: "Automatic 25% cumulative bonus per claim-free year up to 100%.",
        eligibility_rules: { minAge: 18, maxAge: 40, minIncome: 200000 },
        product_details: { pedWaitingMonths: 12, wellnessDiscount: "Up to 10%" },
      },
    ];

    let upserted = 0;
    for (const p of policies) {
      const companyId = compByCode[p.company];
      const categoryId = catByName[p.cat];
      if (!companyId || !categoryId) continue;

      const brochurePath = p.brochure ? `/brochures/${p.brochure}` : `/brochures/${p.uin}.pdf`;

      await client.query(
        `INSERT INTO policies (
          company_id, category_id, uin, name, coverage, premium, term_months,
          free_look_days, benefits, exclusions, terms, commission_rate,
          eligibility_rules, product_details, brochure_path, status, created_by, updated_by
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,'active',$16,$16)
        ON CONFLICT (uin) DO UPDATE SET
          name = EXCLUDED.name,
          coverage = EXCLUDED.coverage,
          premium = EXCLUDED.premium,
          term_months = EXCLUDED.term_months,
          free_look_days = EXCLUDED.free_look_days,
          benefits = EXCLUDED.benefits,
          exclusions = EXCLUDED.exclusions,
          terms = EXCLUDED.terms,
          eligibility_rules = EXCLUDED.eligibility_rules,
          product_details = EXCLUDED.product_details,
          brochure_path = EXCLUDED.brochure_path,
          status = 'active',
          updated_by = EXCLUDED.updated_by`,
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
          brochurePath,
          adminId,
        ]
      );
      upserted++;
    }

    await client.query("COMMIT");
    console.log(`Upserted ${upserted} detailed policies across ${compRes.rows.length} companies.`);
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Failed to seed policies:", err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
})();
