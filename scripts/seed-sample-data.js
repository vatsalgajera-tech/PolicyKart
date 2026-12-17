const { Pool } = require("pg");
const bcrypt = require("bcryptjs");

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

(async () => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // 1. Ensure admin@policykart.com exists
    const adminRes = await client.query(
      `SELECT id FROM users WHERE email = 'admin@policykart.com' LIMIT 1`
    );
    let adminId = adminRes.rows[0]?.id;
    if (!adminId) {
      const hash = await bcrypt.hash("admin123", 10);
      const ins = await client.query(
        `INSERT INTO users (role, name, email, mobile, password_hash)
         VALUES ('admin', 'PolicyKart Admin', 'admin@policykart.com', '9999999999', $1)
         RETURNING id`,
        [hash]
      );
      adminId = ins.rows[0].id;
    }

    // 2. Settings
    await client.query(`DELETE FROM settings`);
    const settingRes = await client.query(
      `INSERT INTO settings (platform_charge_rate, gst_rate, tds_rate, registration_fee, created_by, updated_by)
       VALUES (5, 18, 5, 1500, $1, $1) RETURNING id`,
      [adminId]
    );
    const settingId = settingRes.rows[0].id;

    // 3. Categories (ensure Life, Vehicle, Health exist)
    const catNames = [
      { name: "Life Insurance", description: "Term life, endowment, whole life, and ULIP protection plans." },
      { name: "Vehicle Insurance", description: "Comprehensive and third-party motor cover for cars and two-wheelers." },
      { name: "Health Insurance", description: "Individual and family floater hospitalization and critical illness plans." },
    ];
    const catIds = {};
    for (const c of catNames) {
      const existing = await client.query(
        `SELECT id FROM categories WHERE lower(name) LIKE $1 LIMIT 1`,
        [`%${c.name.split(" ")[0].toLowerCase()}%`]
      );
      if (existing.rows[0]) {
        catIds[c.name] = existing.rows[0].id;
      } else {
        const ins = await client.query(
          `INSERT INTO categories (name, description, is_active, created_by, updated_by)
           VALUES ($1, $2, true, $3, $3) RETURNING id`,
          [c.name, c.description, adminId]
        );
        catIds[c.name] = ins.rows[0].id;
      }
    }

    // 4. Companies
    const companiesData = [
      { name: "LIC of India", short_code: "LIC", irdai_reg_no: "IRDAI-512", types: ["Life", "Health"] },
      { name: "HDFC ERGO General Insurance", short_code: "HDFC", irdai_reg_no: "IRDAI-146", types: ["Vehicle", "Health"] },
      { name: "ICICI Lombard", short_code: "ICICI", irdai_reg_no: "IRDAI-115", types: ["Vehicle", "Health", "Life"] },
      { name: "Star Health & Allied Insurance", short_code: "STAR", irdai_reg_no: "IRDAI-129", types: ["Health"] },
    ];
    const compIds = [];
    for (const comp of companiesData) {
      const ins = await client.query(
        `INSERT INTO companies (
          name, short_code, irdai_reg_no, insurance_types, verification_status, is_active, created_by, updated_by
        ) VALUES ($1,$2,$3,$4,'verified',true,$5,$5)
        RETURNING id`,
        [comp.name, comp.short_code, comp.irdai_reg_no, JSON.stringify(comp.types), adminId]
      );
      compIds.push(ins.rows[0].id);
    }

    // 5. Policies
    const policiesData = [
      { compIdx: 0, cat: "Life Insurance", uin: "512N310V01", name: "LIC Tech Term Shield", coverage: 10000000, premium: 14500, term: 240, comm: 15 },
      { compIdx: 1, cat: "Vehicle Insurance", uin: "146N022V02", name: "HDFC ERGO Zero-Dep Car Cover", coverage: 850000, premium: 12800, term: 12, comm: 12 },
      { compIdx: 2, cat: "Vehicle Insurance", uin: "115N045V01", name: "ICICI Lombard Two-Wheeler Secure", coverage: 120000, premium: 2400, term: 12, comm: 10 },
      { compIdx: 3, cat: "Health Insurance", uin: "129N088V03", name: "Star Family Health Optima", coverage: 1500000, premium: 18900, term: 12, comm: 15 },
    ];
    const polIds = [];
    for (const p of policiesData) {
      const ins = await client.query(
        `INSERT INTO policies (
          company_id, category_id, uin, name, coverage, premium, term_months,
          free_look_days, benefits, exclusions, terms, brochure_path, commission_rate, status, created_by, updated_by
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,15,$8,$9,$10,$11,$12,'active',$13,$13)
        RETURNING id`,
        [
          compIds[p.compIdx],
          catIds[p.cat],
          p.uin,
          p.name,
          p.coverage,
          p.premium,
          p.term,
          "Comprehensive coverage with cashless & tax benefits.",
          "Pre-existing conditions during waiting period; intentional self-injury.",
          "Subject to IRDAI standard policy terms and annual renewal.",
          `/brochures/${p.uin}.pdf`,
          p.comm,
          adminId,
        ]
      );
      polIds.push(ins.rows[0].id);
    }

    // 6. Agents
    const agentHash = await bcrypt.hash("agent123", 10);
    const agentsData = [
      { name: "Arjun Mehta", email: "arjun@gmail.com", mobile: "9820123456", license: "IRDAI-AGT-88412", status: "approved", agency: "Mehta FinServe Advisory", city: "Mumbai" },
      { name: "Priya Nair", email: "priya@gmail.com", mobile: "9845098765", license: "IRDAI-AGT-77109", status: "approved", agency: "Nair Shield Consultants", city: "Bengaluru" },
      { name: "Vikram Patel", email: "vikram@gmail.com", mobile: "9898112233", license: "IRDAI-AGT-91204", status: "pending", agency: "Patel Suraksha Hub", city: "Ahmedabad" },
    ];
    const agentIds = [];
    for (const a of agentsData) {
      const ins = await client.query(
        `INSERT INTO users (
          role, name, email, mobile, password_hash, license_no, agent_status, basic_details, created_by, updated_by
        ) VALUES ('agent',$1,$2,$3,$4,$5,$6,$7,$8,$8)
        RETURNING id`,
        [a.name, a.email, a.mobile, agentHash, a.license, a.status, JSON.stringify({ agencyName: a.agency, address: `${a.city}, India` }), adminId]
      );
      const agId = ins.rows[0].id;
      agentIds.push(agId);

      // Registration fee payment
      await client.query(
        `INSERT INTO payments (payer_user_id, application_id, payment_type, amount, status, gateway_order_id, created_by, updated_by)
         VALUES ($1, NULL, 'registration_fee', 1500, 'success', $2, $1, $1)`,
        [agId, `REG-${agId}-${Date.now()}`]
      );

      // KYC document
      await client.query(
        `INSERT INTO documents (owner_user_id, document_type, file_path, status, created_by, updated_by)
         VALUES ($1, 'kyc_license', $2, $3, $1, $1)`,
        [agId, `${a.name.replace(/\s+/g, "_")}_KYC.pdf`, a.status === "approved" ? "approved" : "pending"]
      );

      // Agent-Company mappings
      for (let i = 0; i < 2; i++) {
        await client.query(
          `INSERT INTO agent_companies (agent_id, company_id, agent_code, status, created_by, updated_by)
           VALUES ($1, $2, $3, $4, $1, $1)`,
          [agId, compIds[i], `PK-${compIds[i]}-${agId}`, a.status === "approved" ? "approved" : "pending"]
        );
      }
    }

    // 7. Customers
    const custHash = await bcrypt.hash("customer123", 10);
    const customersData = [
      { name: "Ananya Deshmukh", email: "ananya@gmail.com", mobile: "9876543210", city: "Pune", dob: "1992-05-14", gender: "Female" },
      { name: "Kabir Malhotra", email: "kabir@gmail.com", mobile: "9811223344", city: "Delhi", dob: "1988-11-20", gender: "Male" },
      { name: "Sneha Iyer", email: "sneha@gmail.com", mobile: "9840556677", city: "Chennai", dob: "1995-02-08", gender: "Female" },
    ];
    const custIds = [];
    for (const cu of customersData) {
      const ins = await client.query(
        `INSERT INTO users (role, name, email, mobile, password_hash, basic_details, created_by, updated_by)
         VALUES ('customer',$1,$2,$3,$4,$5,$6,$6)
         RETURNING id`,
        [cu.name, cu.email, cu.mobile, custHash, JSON.stringify({ city: cu.city, dob: cu.dob, gender: cu.gender }), agentIds[0]]
      );
      custIds.push(ins.rows[0].id);
    }

    // 8. Shared Links + Shared Link Policies
    const linkRes = await client.query(
      `INSERT INTO shared_links (agent_id, customer_id, token, message, expires_at, created_by, updated_by)
       VALUES ($1, $2, $3, 'Recommended plans for your family', NOW() + INTERVAL '7 days', $1, $1)
       RETURNING id`,
      [agentIds[0], custIds[0], `LNK-${Date.now()}`]
    );
    const linkId = linkRes.rows[0].id;
    await client.query(
      `INSERT INTO shared_link_policies (shared_link_id, policy_id, created_by)
       VALUES ($1, $2, $3), ($1, $4, $3)`,
      [linkId, polIds[0], agentIds[0], polIds[3]]
    );

    // 9. Applications + Payments + Claims
    const appRes = await client.query(
      `INSERT INTO applications (
        customer_id, agent_id, policy_id, shared_link_id, status, form_data,
        sum_insured, premium_amount, tax_fee_amount, term_months, payment_frequency,
        policy_number, approved_at, valid_from, commission_rate, setting_id, created_by, updated_by
      ) VALUES (
        $1, $2, $3, $4, 'approved', '{"nominee":"Ramesh Deshmukh"}',
        10000000, 14500, 2610, 240, 'yearly',
        'PK-POL-2026-001', NOW(), CURRENT_DATE, 15, $5, $1, $2
      ) RETURNING id`,
      [custIds[0], agentIds[0], polIds[0], linkId, settingId]
    );
    const appId = appRes.rows[0].id;

    await client.query(
      `INSERT INTO payments (payer_user_id, application_id, payment_type, amount, status, gateway_order_id, created_by, updated_by)
       VALUES ($1, $2, 'policy_premium', 17110, 'success', $3, $1, $1)`,
      [custIds[0], appId, `PREM-${appId}-${Date.now()}`]
    );

    await client.query(
      `INSERT INTO claims (
        application_id, claim_type, incident_date, description, claim_amount,
        deduction_amount, approved_amount, status, insurer_ref_no, remarks, created_by, updated_by
      ) VALUES (
        $1, 'medical', CURRENT_DATE - INTERVAL '5 days', 'Hospitalization reimbursement claim',
        45000, 5000, 40000, 'submitted', 'CLM-REF-901', 'Submitted with discharge summary', $2, $2
      )`,
      [appId, custIds[0]]
    );

    await client.query("COMMIT");
    console.log("Sample data seeded cleanly across all tables.");
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Failed to seed sample data:", err.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
})();
