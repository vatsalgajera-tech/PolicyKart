-- =====================================================================
-- PolicyKart - Comprehensive Relational Seed Data (PostgreSQL)
-- Covers: Categories, Companies, Agents, Customers, Policies,
--         Agent-Company Empanelment, Customer Requirements, Shared Links,
--         Payments, Applications, Claims, Documents, Queries, Refunds,
--         and Tracking History.
-- NOTE: Does NOT insert any new admin user (uses existing admin).
-- Usage: psql -U postgres -h localhost -p 5432 -d PolicyKartDB -f policykart_seed_full.sql
-- =====================================================================

BEGIN;

DO $$
DECLARE
  v_admin_id         BIGINT;
  v_setting_id       BIGINT;

  -- Categories
  v_cat_life         BIGINT;
  v_cat_health       BIGINT;
  v_cat_vehicle      BIGINT;
  v_cat_travel       BIGINT;
  v_cat_home         BIGINT;

  -- Companies
  v_comp_lic         BIGINT;
  v_comp_hdfc        BIGINT;
  v_comp_icici       BIGINT;
  v_comp_star        BIGINT;
  v_comp_sbil        BIGINT;
  v_comp_bajaj       BIGINT;

  -- Agents
  v_agent_vatsal     BIGINT;
  v_agent_rohan      BIGINT;
  v_agent_priya      BIGINT;
  v_agent_amit       BIGINT;
  v_agent_neha       BIGINT;

  -- Customers
  v_cust_arjun       BIGINT;
  v_cust_kavya       BIGINT;
  v_cust_siddharth   BIGINT;
  v_cust_meera       BIGINT;
  v_cust_dev         BIGINT;
  v_cust_ananya      BIGINT;

  -- Policies
  v_pol_lic_term     BIGINT;
  v_pol_lic_anand    BIGINT;
  v_pol_sbil_shield  BIGINT;
  v_pol_sbil_smart   BIGINT;
  v_pol_star_optima  BIGINT;
  v_pol_star_assure  BIGINT;
  v_pol_hdfc_optima  BIGINT;
  v_pol_hdfc_car     BIGINT;
  v_pol_icici_car    BIGINT;
  v_pol_icici_bike   BIGINT;
  v_pol_bajaj_travel BIGINT;
  v_pol_bajaj_home   BIGINT;

  -- Shared Links
  v_link_1           BIGINT;
  v_link_2           BIGINT;

  -- Applications & Payments
  v_app_1            BIGINT;
  v_app_2            BIGINT;
  v_app_3            BIGINT;
  v_app_4            BIGINT;
  v_app_5            BIGINT;
  v_app_6            BIGINT;

  v_pay_1            BIGINT;
  v_pay_2            BIGINT;
  v_pay_3            BIGINT;
  v_pay_4            BIGINT;
  v_pay_5            BIGINT;

  -- Claims
  v_claim_1          BIGINT;
  v_claim_2          BIGINT;
  v_claim_3          BIGINT;
BEGIN
  -- ===================================================================
  -- 0. Lookup Existing Admin & Settings (NO new admin inserted)
  -- ===================================================================
  SELECT id INTO v_admin_id
  FROM users
  WHERE role = 'admin' AND deleted_at IS NULL
  ORDER BY id ASC
  LIMIT 1;

  IF v_admin_id IS NULL THEN
    RAISE EXCEPTION 'No existing admin user found in users table. Seed aborted as requested.';
  END IF;

  SELECT id INTO v_setting_id FROM settings ORDER BY id DESC LIMIT 1;
  IF v_setting_id IS NULL THEN
    INSERT INTO settings (platform_charge_rate, gst_rate, tds_rate, registration_fee, created_by, updated_by)
    VALUES (10.00, 18.00, 5.00, 1000.00, v_admin_id, v_admin_id)
    RETURNING id INTO v_setting_id;
  END IF;

  -- ===================================================================
  -- 1. Categories (Detailed Descriptions)
  -- ===================================================================
  -- Fix typo if 'Life Insyarance' exists from earlier manual test
  UPDATE categories
     SET name = 'Life Insurance',
         description = 'Comprehensive term life, whole-life, endowment, and guaranteed-return protection plans designed to secure your family''s financial future, cover liabilities, and provide long-term wealth creation with Section 80C and 10(10D) tax benefits.',
         is_active = TRUE,
         updated_by = v_admin_id
   WHERE lower(name) = 'life insyarance';

  INSERT INTO categories (name, description, is_active, created_by, updated_by)
  VALUES (
    'Life Insurance',
    'Comprehensive term life, whole-life, endowment, and guaranteed-return protection plans designed to secure your family''s financial future, cover liabilities, and provide long-term wealth creation with Section 80C and 10(10D) tax benefits.',
    TRUE, v_admin_id, v_admin_id
  )
  ON CONFLICT (name) DO UPDATE SET
    description = EXCLUDED.description,
    is_active = TRUE,
    updated_by = v_admin_id
  RETURNING id INTO v_cat_life;

  INSERT INTO categories (name, description, is_active, created_by, updated_by)
  VALUES (
    'Health',
    'Individual and family floater medical insurance covering cashless hospitalization, ICU charges, day-care procedures, pre- and post-hospitalization expenses, critical illnesses, maternity cover, and annual preventive health check-ups across India.',
    TRUE, v_admin_id, v_admin_id
  )
  ON CONFLICT (name) DO UPDATE SET
    description = EXCLUDED.description,
    is_active = TRUE,
    updated_by = v_admin_id
  RETURNING id INTO v_cat_health;

  INSERT INTO categories (name, description, is_active, created_by, updated_by)
  VALUES (
    'Vehicle',
    'Motor insurance solutions for private cars, SUVs, electric vehicles, and two-wheelers offering mandatory third-party liability, own-damage protection, zero-depreciation cover, engine & gearbox protection, return-to-invoice, and 24x7 roadside assistance.',
    TRUE, v_admin_id, v_admin_id
  )
  ON CONFLICT (name) DO UPDATE SET
    description = EXCLUDED.description,
    is_active = TRUE,
    updated_by = v_admin_id
  RETURNING id INTO v_cat_vehicle;

  INSERT INTO categories (name, description, is_active, created_by, updated_by)
  VALUES (
    'Travel Insurance',
    'Domestic and international travel protection covering emergency medical evacuation, overseas hospitalization, trip cancellation or curtailment, flight delays, loss of checked-in baggage and passport, and personal liability coverage worldwide.',
    TRUE, v_admin_id, v_admin_id
  )
  ON CONFLICT (name) DO UPDATE SET
    description = EXCLUDED.description,
    is_active = TRUE,
    updated_by = v_admin_id
  RETURNING id INTO v_cat_travel;

  INSERT INTO categories (name, description, is_active, created_by, updated_by)
  VALUES (
    'Home Insurance',
    'Comprehensive residential property and household contents insurance protecting building structure, furniture, electronics, jewellery, and valuables against fire, lightning, floods, earthquakes, burglary, and domestic mechanical breakdown.',
    TRUE, v_admin_id, v_admin_id
  )
  ON CONFLICT (name) DO UPDATE SET
    description = EXCLUDED.description,
    is_active = TRUE,
    updated_by = v_admin_id
  RETURNING id INTO v_cat_home;

  -- ===================================================================
  -- 2. Real-World Insurance Companies (Verified & Active)
  -- ===================================================================
  INSERT INTO companies (
    name, short_code, irdai_reg_no, insurance_types, logo, contact,
    verification_status, is_active, details, created_by, updated_by
  ) VALUES (
    'Life Insurance Corporation of India',
    'LIC',
    'IRDAI-512',
    '["Life Insurance", "Health"]'::jsonb,
    '/uploads/logos/lic.png',
    '{"email":"support@licindia.in","phone":"022-68276827","tollFree":"1800-33-4433","headquarters":"Yogakshema, Jeevan Bima Marg, Nariman Point, Mumbai - 400021","website":"https://licindia.in"}'::jsonb,
    'verified', TRUE,
    '{"foundedYear":1956,"claimSettlementRatio":"98.62%","solvencyRatio":"1.98","aumCrores":5120000,"branchCount":2048,"summary":"India''s largest public-sector life insurer offering sovereign-backed protection, endowment, pension, and micro-insurance plans across urban and rural India."}'::jsonb,
    v_admin_id, v_admin_id
  )
  ON CONFLICT (short_code) DO UPDATE SET
    name = EXCLUDED.name,
    insurance_types = EXCLUDED.insurance_types,
    contact = EXCLUDED.contact,
    verification_status = 'verified',
    is_active = TRUE,
    details = EXCLUDED.details,
    updated_by = v_admin_id
  RETURNING id INTO v_comp_lic;

  INSERT INTO companies (
    name, short_code, irdai_reg_no, insurance_types, logo, contact,
    verification_status, is_active, details, created_by, updated_by
  ) VALUES (
    'HDFC ERGO General Insurance Company Ltd.',
    'HDFC',
    'IRDAI-146',
    '["Health", "Vehicle", "Travel Insurance", "Home Insurance"]'::jsonb,
    '/uploads/logos/hdfc-ergo.png',
    '{"email":"care@hdfcergo.com","phone":"022-62346234","tollFree":"1800-266-0700","headquarters":"HDFC House, 165-166 Backbay Reclamation, H.T. Parekh Marg, Churchgate, Mumbai - 400020","website":"https://www.hdfcergo.com"}'::jsonb,
    'verified', TRUE,
    '{"foundedYear":2002,"claimSettlementRatio":"99.10%","cashlessHospitals":13000,"cashlessGarages":8200,"solvencyRatio":"1.72","summary":"Leading private general insurer known for digital-first claims processing, Optima Secure health plans, and extensive cashless garage and hospital networks."}'::jsonb,
    v_admin_id, v_admin_id
  )
  ON CONFLICT (short_code) DO UPDATE SET
    name = EXCLUDED.name,
    insurance_types = EXCLUDED.insurance_types,
    contact = EXCLUDED.contact,
    verification_status = 'verified',
    is_active = TRUE,
    details = EXCLUDED.details,
    updated_by = v_admin_id
  RETURNING id INTO v_comp_hdfc;

  INSERT INTO companies (
    name, short_code, irdai_reg_no, insurance_types, logo, contact,
    verification_status, is_active, details, created_by, updated_by
  ) VALUES (
    'ICICI Lombard General Insurance Company Ltd.',
    'ICICI',
    'IRDAI-115',
    '["Vehicle", "Health", "Travel Insurance", "Home Insurance"]'::jsonb,
    '/uploads/logos/icici-lombard.png',
    '{"email":"customersupport@icicilombard.com","phone":"022-61961100","tollFree":"1800-2666","headquarters":"ICICI Lombard House, 414 Veer Savarkar Marg, Prabhadevi, Mumbai - 400025","website":"https://www.icicilombard.com"}'::jsonb,
    'verified', TRUE,
    '{"foundedYear":2001,"claimSettlementRatio":"98.45%","cashlessHospitals":10500,"cashlessGarages":10100,"solvencyRatio":"2.62","summary":"One of India''s largest private-sector general insurers offering AI-assisted instant motor claim inspection, comprehensive two-wheeler and car plans, and corporate health covers."}'::jsonb,
    v_admin_id, v_admin_id
  )
  ON CONFLICT (short_code) DO UPDATE SET
    name = EXCLUDED.name,
    insurance_types = EXCLUDED.insurance_types,
    contact = EXCLUDED.contact,
    verification_status = 'verified',
    is_active = TRUE,
    details = EXCLUDED.details,
    updated_by = v_admin_id
  RETURNING id INTO v_comp_icici;

  INSERT INTO companies (
    name, short_code, irdai_reg_no, insurance_types, logo, contact,
    verification_status, is_active, details, created_by, updated_by
  ) VALUES (
    'Star Health and Allied Insurance Co. Ltd.',
    'STAR',
    'IRDAI-129',
    '["Health"]'::jsonb,
    '/uploads/logos/star-health.png',
    '{"email":"support@starhealth.in","phone":"044-28288800","tollFree":"1800-425-2255","headquarters":"No. 1, New Tank Street, Valluvar Kottam High Road, Nungambakkam, Chennai - 600034","website":"https://www.starhealth.in"}'::jsonb,
    'verified', TRUE,
    '{"foundedYear":2006,"claimSettlementRatio":"97.90%","cashlessHospitals":14000,"solvencyRatio":"2.21","summary":"India''s premier standalone health insurance specialist with in-house medical claim settlement (no third-party TPA delays) and specialized plans for families, senior citizens, and diabetics."}'::jsonb,
    v_admin_id, v_admin_id
  )
  ON CONFLICT (short_code) DO UPDATE SET
    name = EXCLUDED.name,
    insurance_types = EXCLUDED.insurance_types,
    contact = EXCLUDED.contact,
    verification_status = 'verified',
    is_active = TRUE,
    details = EXCLUDED.details,
    updated_by = v_admin_id
  RETURNING id INTO v_comp_star;

  INSERT INTO companies (
    name, short_code, irdai_reg_no, insurance_types, logo, contact,
    verification_status, is_active, details, created_by, updated_by
  ) VALUES (
    'SBI Life Insurance Company Ltd.',
    'SBIL',
    'IRDAI-111',
    '["Life Insurance"]'::jsonb,
    '/uploads/logos/sbi-life.png',
    '{"email":"info@sbilife.co.in","phone":"022-61910000","tollFree":"1800-267-9090","headquarters":"Natraj, M.V. Road & Western Express Highway Junction, Andheri (East), Mumbai - 400069","website":"https://www.sbilife.co.in"}'::jsonb,
    'verified', TRUE,
    '{"foundedYear":2001,"claimSettlementRatio":"98.90%","solvencyRatio":"2.15","branchCount":1040,"summary":"Joint venture between State Bank of India and BNP Paribas Cardif, delivering high-trust term protection, child education, retirement annuity, and smart wealth builder plans."}'::jsonb,
    v_admin_id, v_admin_id
  )
  ON CONFLICT (short_code) DO UPDATE SET
    name = EXCLUDED.name,
    insurance_types = EXCLUDED.insurance_types,
    contact = EXCLUDED.contact,
    verification_status = 'verified',
    is_active = TRUE,
    details = EXCLUDED.details,
    updated_by = v_admin_id
  RETURNING id INTO v_comp_sbil;

  INSERT INTO companies (
    name, short_code, irdai_reg_no, insurance_types, logo, contact,
    verification_status, is_active, details, created_by, updated_by
  ) VALUES (
    'Bajaj Allianz General Insurance Co. Ltd.',
    'BAJAJ',
    'IRDAI-113',
    '["Travel Insurance", "Home Insurance", "Vehicle", "Health"]'::jsonb,
    '/uploads/logos/bajaj-allianz.png',
    '{"email":"bagichelp@bajajallianz.co.in","phone":"020-66026666","tollFree":"1800-209-5858","headquarters":"Bajaj Allianz House, Airport Road, Yerawada, Pune - 411006","website":"https://www.bajajallianz.com"}'::jsonb,
    'verified', TRUE,
    '{"foundedYear":2001,"claimSettlementRatio":"98.54%","cashlessHospitals":18400,"cashlessGarages":7200,"solvencyRatio":"3.49","summary":"Leading multi-line general insurer backed by Bajaj Finserv and Allianz SE, recognized for global travel assistance, My Home All-Risk property cover, and strong solvency margins."}'::jsonb,
    v_admin_id, v_admin_id
  )
  ON CONFLICT (short_code) DO UPDATE SET
    name = EXCLUDED.name,
    insurance_types = EXCLUDED.insurance_types,
    contact = EXCLUDED.contact,
    verification_status = 'verified',
    is_active = TRUE,
    details = EXCLUDED.details,
    updated_by = v_admin_id
  RETURNING id INTO v_comp_bajaj;

  -- ===================================================================
  -- 3. Agents (mail: <name>@gmail.com, password: <name>123)
  -- ===================================================================
  -- Vatsal (existing user updated to approved with full details; keeps existing mobile)
  INSERT INTO users (role, name, email, mobile, password_hash, license_no, agent_status, status_reason, basic_details, created_by, updated_by)
  VALUES (
    'agent',
    'Vatsal Gajera',
    'vatsal@gmail.com',
    '9827631160',
    '$2b$10$TWwTYXWKFvyxgv7fIMDBQeFr02fG/Ek4JSOFkbLJGmGW0KCOJMSqS', -- vatsal123
    'IRDAI-AGT-2026-101',
    'approved',
    NULL,
    '{"city":"Ahmedabad","state":"Gujarat","pincode":"380015","pan":"ABCPV4821K","experienceYears":6,"specializations":["Life Insurance","Health","Vehicle"],"agencyName":"Gajera FinServe & Advisory","bankAccount":{"bankName":"HDFC Bank","ifsc":"HDFC0001245","accountLast4":"8842"},"languages":["English","Hindi","Gujarati"]}'::jsonb,
    v_admin_id, v_admin_id
  )
  ON CONFLICT (email) DO UPDATE SET
    name = EXCLUDED.name,
    password_hash = EXCLUDED.password_hash,
    license_no = EXCLUDED.license_no,
    agent_status = 'approved',
    status_reason = NULL,
    basic_details = EXCLUDED.basic_details,
    updated_by = v_admin_id
  RETURNING id INTO v_agent_vatsal;

  -- Rohan (existing user updated with full details; keeps existing mobile)
  INSERT INTO users (role, name, email, mobile, password_hash, license_no, agent_status, status_reason, basic_details, created_by, updated_by)
  VALUES (
    'agent',
    'Rohan Sharma',
    'rohan@gmail.com',
    '9812561650',
    '$2b$10$cUBHilW6FPSgU4l2hAQWZuRO1wVmamtW1YjeIMjRF3EhPyYX3Ygkm', -- rohan123
    'IRDAI-AGT-2026-102',
    'approved',
    NULL,
    '{"city":"Mumbai","state":"Maharashtra","pincode":"400050","pan":"BKLRS9104M","experienceYears":5,"specializations":["Vehicle","Health"],"agencyName":"Sharma Risk Advisors","bankAccount":{"bankName":"ICICI Bank","ifsc":"ICIC0000392","accountLast4":"4519"},"languages":["English","Hindi","Marathi"]}'::jsonb,
    v_admin_id, v_admin_id
  )
  ON CONFLICT (email) DO UPDATE SET
    name = EXCLUDED.name,
    password_hash = EXCLUDED.password_hash,
    license_no = EXCLUDED.license_no,
    agent_status = 'approved',
    status_reason = NULL,
    basic_details = EXCLUDED.basic_details,
    updated_by = v_admin_id
  RETURNING id INTO v_agent_rohan;

  -- Priya (approved)
  INSERT INTO users (role, name, email, mobile, password_hash, license_no, agent_status, status_reason, basic_details, created_by, updated_by)
  VALUES (
    'agent',
    'Priya Nair',
    'priya@gmail.com',
    '9810000103',
    '$2b$10$3VExZYpZwA9UKK8NXlQM2.OfTmN5WM5OxMq308I/C/6YfbXpntP/6', -- priya123
    'IRDAI-AGT-2026-103',
    'approved',
    NULL,
    '{"city":"Bengaluru","state":"Karnataka","pincode":"560038","pan":"CDFPN7732Q","experienceYears":8,"specializations":["Health","Travel Insurance","Home Insurance"],"agencyName":"Nair Wealth & Shield","bankAccount":{"bankName":"SBI","ifsc":"SBIN0004412","accountLast4":"3310"},"languages":["English","Hindi","Malayalam","Kannada"]}'::jsonb,
    v_admin_id, v_admin_id
  )
  ON CONFLICT (email) DO UPDATE SET
    name = EXCLUDED.name,
    password_hash = EXCLUDED.password_hash,
    license_no = EXCLUDED.license_no,
    agent_status = 'approved',
    status_reason = NULL,
    basic_details = EXCLUDED.basic_details,
    updated_by = v_admin_id
  RETURNING id INTO v_agent_priya;

  -- Amit (pending verification)
  INSERT INTO users (role, name, email, mobile, password_hash, license_no, agent_status, status_reason, basic_details, created_by, updated_by)
  VALUES (
    'agent',
    'Amit Verma',
    'amit@gmail.com',
    '9810000104',
    '$2b$10$1sCY395dd4VgSPii9UFnaOz6nbhUcmGYxY4b/B.lSXk7eBMTKnfuK', -- amit123
    'IRDAI-AGT-2026-104',
    'pending',
    NULL,
    '{"city":"Pune","state":"Maharashtra","pincode":"411004","pan":"DFGPV3319L","experienceYears":2,"specializations":["Vehicle","Life Insurance"],"agencyName":"Verma Insurance Desk","languages":["English","Hindi"]}'::jsonb,
    v_admin_id, v_admin_id
  )
  ON CONFLICT (email) DO UPDATE SET
    name = EXCLUDED.name,
    password_hash = EXCLUDED.password_hash,
    license_no = EXCLUDED.license_no,
    agent_status = 'pending',
    basic_details = EXCLUDED.basic_details,
    updated_by = v_admin_id
  RETURNING id INTO v_agent_amit;

  -- Neha (rejected)
  INSERT INTO users (role, name, email, mobile, password_hash, license_no, agent_status, status_reason, basic_details, created_by, updated_by)
  VALUES (
    'agent',
    'Neha Kapoor',
    'neha@gmail.com',
    '9810000105',
    '$2b$10$8Duk1IoOYfu9m.O0UGZ/DOUwLpRhoKDkXAe3UrB4tGmsfZB00frHC', -- neha123
    'IRDAI-AGT-2026-105',
    'rejected',
    'Submitted IRDAI IC-38 exam certificate has expired; please upload renewed license copy and re-apply.',
    '{"city":"New Delhi","state":"Delhi","pincode":"110016","pan":"EHKPK2209R","experienceYears":1,"specializations":["Health"],"languages":["English","Hindi"]}'::jsonb,
    v_admin_id, v_admin_id
  )
  ON CONFLICT (email) DO UPDATE SET
    name = EXCLUDED.name,
    password_hash = EXCLUDED.password_hash,
    license_no = EXCLUDED.license_no,
    agent_status = 'rejected',
    status_reason = EXCLUDED.status_reason,
    basic_details = EXCLUDED.basic_details,
    updated_by = v_admin_id
  RETURNING id INTO v_agent_neha;

  -- ===================================================================
  -- 4. Customers (mail: <name>@gmail.com, password: <name>123)
  -- ===================================================================
  INSERT INTO users (role, name, email, mobile, password_hash, agent_status, basic_details, created_by, updated_by)
  VALUES (
    'customer',
    'Arjun Mehta',
    'arjun@gmail.com',
    '9820000201',
    '$2b$10$r4gJADmDvoejLNSwduER1epz7jCohmuvpP14Cl6KkvBgvoSRLLMYW', -- arjun123
    NULL,
    '{"dob":"1992-04-18","age":34,"gender":"Male","city":"Ahmedabad","state":"Gujarat","pincode":"380054","occupation":"Senior Software Architect","annualIncome":2400000,"smoker":false,"maritalStatus":"Married","dependents":3,"vehicle":{"type":"Four-Wheeler","make":"Hyundai Creta SX(O)","regNo":"GJ01XY4821","year":2023}}'::jsonb,
    v_agent_vatsal, v_agent_vatsal
  )
  ON CONFLICT (email) DO UPDATE SET
    name = EXCLUDED.name,
    password_hash = EXCLUDED.password_hash,
    basic_details = EXCLUDED.basic_details,
    updated_by = v_agent_vatsal
  RETURNING id INTO v_cust_arjun;

  INSERT INTO users (role, name, email, mobile, password_hash, agent_status, basic_details, created_by, updated_by)
  VALUES (
    'customer',
    'Kavya Iyer',
    'kavya@gmail.com',
    '9820000202',
    '$2b$10$c01Di4mXwPyxB9H58jcbTOCOBYoPraSAI1IxJK01bRIm/gAFSULYy', -- kavya123
    NULL,
    '{"dob":"1995-09-24","age":31,"gender":"Female","city":"Bengaluru","state":"Karnataka","pincode":"560102","occupation":"Product Manager","annualIncome":1850000,"smoker":false,"maritalStatus":"Married","dependents":2,"travelFrequency":"Frequent International"}'::jsonb,
    v_agent_priya, v_agent_priya
  )
  ON CONFLICT (email) DO UPDATE SET
    name = EXCLUDED.name,
    password_hash = EXCLUDED.password_hash,
    basic_details = EXCLUDED.basic_details,
    updated_by = v_agent_priya
  RETURNING id INTO v_cust_kavya;

  INSERT INTO users (role, name, email, mobile, password_hash, agent_status, basic_details, created_by, updated_by)
  VALUES (
    'customer',
    'Siddharth Joshi',
    'siddharth@gmail.com',
    '9820000203',
    '$2b$10$xSdG1RLe8FJkGHvgvYYX3uG3yJ6SZkZlxbUjjP.0drQoUCN1Jz40q', -- siddharth123
    NULL,
    '{"dob":"1988-11-05","age":38,"gender":"Male","city":"Mumbai","state":"Maharashtra","pincode":"400076","occupation":"Chartered Accountant","annualIncome":3200000,"smoker":false,"maritalStatus":"Married","dependents":4,"vehicle":{"type":"Four-Wheeler","make":"Tata Harrier XZ+","regNo":"MH02CD9012","year":2022}}'::jsonb,
    v_agent_rohan, v_agent_rohan
  )
  ON CONFLICT (email) DO UPDATE SET
    name = EXCLUDED.name,
    password_hash = EXCLUDED.password_hash,
    basic_details = EXCLUDED.basic_details,
    updated_by = v_agent_rohan
  RETURNING id INTO v_cust_siddharth;

  INSERT INTO users (role, name, email, mobile, password_hash, agent_status, basic_details, created_by, updated_by)
  VALUES (
    'customer',
    'Meera Patel',
    'meera@gmail.com',
    '9820000204',
    '$2b$10$rMQ8n1oFKeZB/DN37BAwZu2MjgI3xSu5jelZOeMucUska3hmH4mQO', -- meera123
    NULL,
    '{"dob":"1998-02-12","age":28,"gender":"Female","city":"Surat","state":"Gujarat","pincode":"395007","occupation":"UI/UX Lead","annualIncome":1150000,"smoker":false,"maritalStatus":"Single","dependents":1,"vehicle":{"type":"Two-Wheeler","make":"Honda Activa 6G","regNo":"GJ05MN7741","year":2024}}'::jsonb,
    v_agent_vatsal, v_agent_vatsal
  )
  ON CONFLICT (email) DO UPDATE SET
    name = EXCLUDED.name,
    password_hash = EXCLUDED.password_hash,
    basic_details = EXCLUDED.basic_details,
    updated_by = v_agent_vatsal
  RETURNING id INTO v_cust_meera;

  INSERT INTO users (role, name, email, mobile, password_hash, agent_status, basic_details, created_by, updated_by)
  VALUES (
    'customer',
    'Dev Malhotra',
    'dev@gmail.com',
    '9820000205',
    '$2b$10$sSZUsKt/MAhFhwja2mOZfunxH6XgWFckGq9cb7JbnpCJ937Xz9joO', -- dev123
    NULL,
    '{"dob":"1984-07-29","age":42,"gender":"Male","city":"Gurugram","state":"Haryana","pincode":"122002","occupation":"Business Owner","annualIncome":4500000,"smoker":true,"maritalStatus":"Married","dependents":4,"propertyOwned":"4 BHK Apartment, DLF Phase 4"}'::jsonb,
    v_agent_priya, v_agent_priya
  )
  ON CONFLICT (email) DO UPDATE SET
    name = EXCLUDED.name,
    password_hash = EXCLUDED.password_hash,
    basic_details = EXCLUDED.basic_details,
    updated_by = v_agent_priya
  RETURNING id INTO v_cust_dev;

  INSERT INTO users (role, name, email, mobile, password_hash, agent_status, basic_details, created_by, updated_by)
  VALUES (
    'customer',
    'Ananya Deshmukh',
    'ananya@gmail.com',
    '9820000206',
    '$2b$10$EJrYEZCDNV7mESWkYBPaheOc/XcsT58qhjcG3wiLtAIlphIsyCTMi', -- ananya123
    NULL,
    '{"dob":"1996-12-03","age":30,"gender":"Female","city":"Pune","state":"Maharashtra","pincode":"411038","occupation":"Clinical Pharmacist","annualIncome":980000,"smoker":false,"maritalStatus":"Single","dependents":2}'::jsonb,
    v_agent_rohan, v_agent_rohan
  )
  ON CONFLICT (email) DO UPDATE SET
    name = EXCLUDED.name,
    password_hash = EXCLUDED.password_hash,
    basic_details = EXCLUDED.basic_details,
    updated_by = v_agent_rohan
  RETURNING id INTO v_cust_ananya;

  -- ===================================================================
  -- 5. Detailed Real-World Policies (12 Policies across 6 Companies)
  -- ===================================================================
  -- 5.1 LIC Tech Term Pure Protection
  INSERT INTO policies (
    company_id, category_id, uin, name, coverage, premium, term_months, free_look_days,
    benefits, exclusions, terms, commission_rate, eligibility_rules, product_details, brochure_path,
    status, created_by, updated_by
  ) VALUES (
    v_comp_lic, v_cat_life, '512N310V02', 'LIC Tech Term Pure Protection Plan',
    10000000.00, 14850.00, 240, 30,
    'Provides high-value pure life cover of ₹1 Crore with flexible Death Benefit payout options (lump sum or 5/10/15-year monthly installments). Offers special lower premium rates for women and non-smokers, optional Accidental Death Benefit Rider, and tax deductions under Section 80C and tax-free claim proceeds under Section 10(10D) of the Income Tax Act, 1961.',
    'If the Life Assured commits suicide (whether sane or insane) within 12 months from the date of commencement of risk or revival, the nominee receives 80% of total premiums paid (excluding taxes and rider premiums). Claims arising from participation in hazardous sports, criminal acts, or undisclosed pre-existing terminal illnesses during the 3-year contestability period are excluded.',
    'Policyholders receive a 30-day free-look period from receipt of the electronic policy bond. A grace period of 30 days is provided for yearly/half-yearly modes and 15 days for monthly mode. Lapsed policies can be revived within 5 consecutive years from the date of the first unpaid premium subject to satisfactory medical underwriting.',
    15.00,
    '{"minAge":18,"maxAge":65,"minIncome":300000,"smokerAllowed":true,"medicalCheckupRequired":true}'::jsonb,
    '{"summary":"Pure online/agent-assisted term life plan backed by LIC sovereign guarantee.","coverType":"Level / Increasing Term","paymentFrequency":"yearly","gstPercent":18,"copay":0,"claimProcess":"Submit death certificate, original policy bond, KYC of nominee, and medical cause certificate at any LIC branch or online portal; settled within 15 working days.","waitingPeriod":"None for natural/accidental death; 12 months suicide clause","riders":["Accidental Death Benefit Rider","Critical Illness Benefit Rider"],"categoryExtras":{"claimSettlementRatio":"98.62%","maxCoverAge":80,"nonSmokerDiscount":"Up to 22%"}}'::jsonb,
    '/uploads/brochures/lic-tech-term.pdf', 'active', v_admin_id, v_admin_id
  )
  ON CONFLICT (uin) DO UPDATE SET
    benefits = EXCLUDED.benefits, exclusions = EXCLUDED.exclusions, terms = EXCLUDED.terms,
    eligibility_rules = EXCLUDED.eligibility_rules, product_details = EXCLUDED.product_details,
    status = 'active', updated_by = v_admin_id
  RETURNING id INTO v_pol_lic_term;

  -- 5.2 LIC New Jeevan Anand
  INSERT INTO policies (
    company_id, category_id, uin, name, coverage, premium, term_months, free_look_days,
    benefits, exclusions, terms, commission_rate, eligibility_rules, product_details, brochure_path,
    status, created_by, updated_by
  ) VALUES (
    v_comp_lic, v_cat_life, '512N279V02', 'LIC New Jeevan Anand Whole Life Endowment',
    1500000.00, 44200.00, 240, 15,
    'Combines disciplined long-term savings with lifelong financial protection. On survival to the end of the 20-year policy term, the policyholder receives Basic Sum Assured plus accrued Simple Reversionary Bonuses and Final Additional Bonus. Crucially, the full ₹15 Lakh life risk cover continues free of further premiums for the rest of the policyholder''s life.',
    'Suicide within 12 months of commencement limits payout to 80% of premiums paid. Policy loan and surrender benefits do not apply until at least 2 full years of premiums have been paid. Riders exclude self-inflicted injuries, war, nuclear contamination, and substance abuse.',
    'Minimum entry age is 18 years and maximum maturity age is 75 years. Paid-up value accrues after 2 full policy years. Policy loan up to 90% of surrender value (80% for paid-up policies) is available for emergency liquidity.',
    18.00,
    '{"minAge":18,"maxAge":50,"minIncome":250000,"smokerAllowed":true}'::jsonb,
    '{"summary":"Dual-benefit participating endowment plan with lifelong post-maturity cover.","coverType":"Endowment + Whole Life","paymentFrequency":"yearly","gstPercent":4.5,"copay":0,"claimProcess":"Maturity discharge voucher submitted 30 days prior to maturity; death claim settled via NEFT to registered nominee.","waitingPeriod":"2 years for surrender/loan eligibility","riders":["Accidental Death & Disability Benefit Rider","New Term Assurance Rider"],"categoryExtras":{"bonusType":"Simple Reversionary + Final Additional Bonus","loanAvailable":true}}'::jsonb,
    '/uploads/brochures/lic-jeevan-anand.pdf', 'active', v_admin_id, v_admin_id
  )
  ON CONFLICT (uin) DO UPDATE SET
    benefits = EXCLUDED.benefits, exclusions = EXCLUDED.exclusions, terms = EXCLUDED.terms,
    eligibility_rules = EXCLUDED.eligibility_rules, product_details = EXCLUDED.product_details,
    status = 'active', updated_by = v_admin_id
  RETURNING id INTO v_pol_lic_anand;

  -- 5.3 SBI Life eShield Next
  INSERT INTO policies (
    company_id, category_id, uin, name, coverage, premium, term_months, free_look_days,
    benefits, exclusions, terms, commission_rate, eligibility_rules, product_details, brochure_path,
    status, created_by, updated_by
  ) VALUES (
    v_comp_sbil, v_cat_life, '111N132V02', 'SBI Life eShield Next Future-Proof Term Plan',
    15000000.00, 17900.00, 300, 30,
    'Offers ₹1.5 Crore life protection with three customizable plan structures: Level Cover, Increasing Cover (5% simple annual growth up to 100%), and Future Proofing Benefit that automatically raises Sum Assured at marriage and childbirth milestones without fresh medical tests. Includes Terminal Illness accelerated payout up to ₹2 Crore.',
    'Suicide within 12 months restricts payout to 80% of premiums received. Terminal illness benefit is not payable if diagnosed within 12 months of policy inception or if caused by HIV/AIDS or self-inflicted harm.',
    'Available for regular pay, limited pay (5/10/15/20 years), or single pay. Grace period of 30 days for annual/half-yearly and 15 days for monthly payments. Better-half spouse cover option continues cover for spouse after primary policyholder''s demise.',
    14.50,
    '{"minAge":18,"maxAge":65,"minIncome":500000,"smokerAllowed":true}'::jsonb,
    '{"summary":"Flexible term life plan with life-stage Sum Assured upgrades and terminal illness cover.","coverType":"Future-Proof Term","paymentFrequency":"yearly","gstPercent":18,"copay":0,"claimProcess":"Online Insta-Claim submission with 1-day express approval for verified low-risk claims.","waitingPeriod":"None for death; 12 months suicide clause","riders":["Accidental Death Benefit Rider","Accidental Total & Permanent Disability Rider"],"categoryExtras":{"claimSettlementRatio":"98.90%","lifeStageUpgrade":true}}'::jsonb,
    '/uploads/brochures/sbil-eshield-next.pdf', 'active', v_admin_id, v_admin_id
  )
  ON CONFLICT (uin) DO UPDATE SET
    benefits = EXCLUDED.benefits, exclusions = EXCLUDED.exclusions, terms = EXCLUDED.terms,
    eligibility_rules = EXCLUDED.eligibility_rules, product_details = EXCLUDED.product_details,
    status = 'active', updated_by = v_admin_id
  RETURNING id INTO v_pol_sbil_shield;

  -- 5.4 SBI Life Smart Platina Assure
  INSERT INTO policies (
    company_id, category_id, uin, name, coverage, premium, term_months, free_look_days,
    benefits, exclusions, terms, commission_rate, eligibility_rules, product_details, brochure_path,
    status, created_by, updated_by
  ) VALUES (
    v_comp_sbil, v_cat_life, '111N126V07', 'SBI Life Smart Platina Assure Guaranteed Return',
    1200000.00, 60000.00, 180, 15,
    'Non-linked, non-participating life insurance savings plan offering guaranteed additions of 5.25% to 5.75% per annum at the end of each policy year. Pay premiums for just 7 years while enjoying 15 years of full life protection and a tax-free guaranteed lump-sum maturity corpus.',
    'Suicide within 12 months of commencement returns 80% of total premiums paid. Non-payment of premiums within the first 2 policy years causes the policy to lapse without paid-up value.',
    'Premium payment terms of 6, 7, 8, or 10 years with policy terms of 12, 15, or 20 years. Policy loan up to 80% of surrender value is permitted after acquiring surrender value.',
    12.00,
    '{"minAge":18,"maxAge":60,"minIncome":300000,"smokerAllowed":true}'::jsonb,
    '{"summary":"Guaranteed-return savings + life cover with short premium payment term.","coverType":"Guaranteed Endowment","paymentFrequency":"yearly","gstPercent":4.5,"copay":0,"claimProcess":"Direct NEFT credit to policyholder on maturity or nominee on death.","waitingPeriod":"2 years for paid-up/surrender value","riders":[],"categoryExtras":{"guaranteedAdditions":"5.50% p.a.","payTermYears":7}}'::jsonb,
    '/uploads/brochures/sbil-platina-assure.pdf', 'active', v_admin_id, v_admin_id
  )
  ON CONFLICT (uin) DO UPDATE SET
    benefits = EXCLUDED.benefits, exclusions = EXCLUDED.exclusions, terms = EXCLUDED.terms,
    eligibility_rules = EXCLUDED.eligibility_rules, product_details = EXCLUDED.product_details,
    status = 'active', updated_by = v_admin_id
  RETURNING id INTO v_pol_sbil_smart;

  -- 5.5 Star Health Family Health Optima
  INSERT INTO policies (
    company_id, category_id, uin, name, coverage, premium, term_months, free_look_days,
    benefits, exclusions, terms, commission_rate, eligibility_rules, product_details, brochure_path,
    status, created_by, updated_by
  ) VALUES (
    v_comp_star, v_cat_health, 'SHAHLIP23164V072223', 'Star Family Health Optima Insurance Plan',
    1500000.00, 19450.00, 12, 15,
    'Comprehensive family floater cover of ₹15 Lakh with 300% Auto-Restoration of Sum Assured (100% each up to 3 times per year for unrelated or related illnesses), 60 days pre-hospitalization and 90 days post-hospitalization expenses, 400+ day-care procedures, organ donor expenses, domiciliary hospitalization, and annual preventive health check-up up to ₹3,500.',
    'Initial 30-day waiting period (except accidental injuries). Specific diseases such as cataract, hernia, joint replacement, and sinusitis carry a 24-month waiting period. Pre-existing diseases (PED) are covered after 36 months of continuous renewal. Cosmetic surgery, dental (unless accident-related), and fertility treatments are excluded.',
    'Covers self, spouse, and up to 3 dependent children under a single floater Sum Assured. Offers 25% No-Claim Bonus in year 1 and 10% each subsequent claim-free year up to 100% of Sum Assured. Cashless hospitalization available across 14,000+ network hospitals.',
    15.00,
    '{"minAge":18,"maxAge":65,"minIncome":200000,"smokerAllowed":true}'::jsonb,
    '{"summary":"Flagship family floater health plan with 3x automatic Sum Assured restoration.","coverType":"Family Floater","paymentFrequency":"yearly","gstPercent":18,"copay":0,"claimProcess":"In-house Star Health medical team approves cashless pre-authorization within 2 hours at 14,000+ network hospitals.","waitingPeriod":"30 days initial; 24 months specific; 36 months PED","riders":["Hospital Cash Benefit","Star Critical Illness Multipay"],"categoryExtras":{"roomRentLimit":"Single Private AC Room","restoration":"3x 100% Auto Restoration","noClaimBonus":"Up to 100%"}}'::jsonb,
    '/uploads/brochures/star-family-optima.pdf', 'active', v_admin_id, v_admin_id
  )
  ON CONFLICT (uin) DO UPDATE SET
    benefits = EXCLUDED.benefits, exclusions = EXCLUDED.exclusions, terms = EXCLUDED.terms,
    eligibility_rules = EXCLUDED.eligibility_rules, product_details = EXCLUDED.product_details,
    status = 'active', updated_by = v_admin_id
  RETURNING id INTO v_pol_star_optima;

  -- 5.6 Star Health Assure
  INSERT INTO policies (
    company_id, category_id, uin, name, coverage, premium, term_months, free_look_days,
    benefits, exclusions, terms, commission_rate, eligibility_rules, product_details, brochure_path,
    status, created_by, updated_by
  ) VALUES (
    v_comp_star, v_cat_health, 'SHAHLIP24041V022324', 'Star Health Assure Comprehensive Shield',
    2500000.00, 26800.00, 12, 15,
    'Zero room-rent capping (any room including Suite eligible), unlimited automatic restoration of Sum Assured, 100% coverage for 68 non-medical consumables (gloves, syringes, PPE kits), in-utero fetal surgery, delivery & newborn baby cover from Day 1, and Air Ambulance up to ₹5 Lakh per policy year.',
    '30-day initial waiting period; 24-month specific illness waiting period; 36-month pre-existing disease waiting period (reducible to 12 months with Quick Shield add-on). Non-allopathic treatments outside AYUSH government/NABH hospitals are excluded.',
    'Lifelong renewal guaranteed. Wellness discount up to 20% at renewal for active fitness tracking. Mid-term inclusion of newlywed spouse and newborn baby permitted within 90 days on pro-rata premium.',
    15.00,
    '{"minAge":18,"maxAge":75,"minIncome":350000,"smokerAllowed":true}'::jsonb,
    '{"summary":"Premium health plan with unlimited restoration, consumables cover, and no room rent cap.","coverType":"Individual / Family Floater","paymentFrequency":"yearly","gstPercent":18,"copay":0,"claimProcess":"Direct cashless settlement with zero TPA involvement; reimbursement settled within 7 days of document receipt.","waitingPeriod":"30 days initial; 24 months specific; 36 months PED","riders":["Consumables Cover (Built-in)","Maternity & Newborn Cover"],"categoryExtras":{"roomRentLimit":"No Capping (Any Room)","consumablesCovered":true,"unlimitedRestoration":true}}'::jsonb,
    '/uploads/brochures/star-health-assure.pdf', 'active', v_admin_id, v_admin_id
  )
  ON CONFLICT (uin) DO UPDATE SET
    benefits = EXCLUDED.benefits, exclusions = EXCLUDED.exclusions, terms = EXCLUDED.terms,
    eligibility_rules = EXCLUDED.eligibility_rules, product_details = EXCLUDED.product_details,
    status = 'active', updated_by = v_admin_id
  RETURNING id INTO v_pol_star_assure;

  -- 5.7 HDFC ERGO Optima Secure
  INSERT INTO policies (
    company_id, category_id, uin, name, coverage, premium, term_months, free_look_days,
    benefits, exclusions, terms, commission_rate, eligibility_rules, product_details, brochure_path,
    status, created_by, updated_by
  ) VALUES (
    v_comp_hdfc, v_cat_health, 'HDFHLIP24092V042324', 'HDFC ERGO Optima Secure 2X Health Cover',
    1000000.00, 16200.00, 12, 15,
    'Instantly doubles your base ₹10 Lakh Sum Assured to ₹20 Lakh from Day 1 at no extra cost (Secure Benefit). Plus Benefit adds 50% Sum Assured every year up to 100% regardless of claims made. Includes Protect Benefit for 100% non-medical consumables, 60/180 days pre- & post-hospitalization, and e-opinion for critical illnesses.',
    'Initial 30-day waiting period, 24-month listed illness waiting period, and 36-month PED waiting period. Experimental/unproven treatments, war injuries, and weight-loss/cosmetic procedures are excluded.',
    '2-year and 3-year multi-year policy tenures available with 7.5% and 10% tenure discounts respectively. Cashless network spans 13,000+ hospitals across India.',
    14.00,
    '{"minAge":18,"maxAge":65,"minIncome":250000,"smokerAllowed":true}'::jsonb,
    '{"summary":"2X coverage from Day 1 plus guaranteed 100% Plus Benefit even if you make a claim.","coverType":"Individual / Family Floater","paymentFrequency":"yearly","gstPercent":18,"copay":0,"claimProcess":"Digital cashless approval via HDFC ERGO Here App in under 60 minutes.","waitingPeriod":"30 days initial; 24 months specific; 36 months PED","riders":["Optima Wellbeing","Unlimited Restore"],"categoryExtras":{"day1Multiplier":"2X Base Cover","prePostDays":"60 / 180 days"}}'::jsonb,
    '/uploads/brochures/hdfc-optima-secure.pdf', 'active', v_admin_id, v_admin_id
  )
  ON CONFLICT (uin) DO UPDATE SET
    benefits = EXCLUDED.benefits, exclusions = EXCLUDED.exclusions, terms = EXCLUDED.terms,
    eligibility_rules = EXCLUDED.eligibility_rules, product_details = EXCLUDED.product_details,
    status = 'active', updated_by = v_admin_id
  RETURNING id INTO v_pol_hdfc_optima;

  -- 5.8 HDFC ERGO Comprehensive Zero-Dep Car Insurance
  INSERT INTO policies (
    company_id, category_id, uin, name, coverage, premium, term_months, free_look_days,
    benefits, exclusions, terms, commission_rate, eligibility_rules, product_details, brochure_path,
    status, created_by, updated_by
  ) VALUES (
    v_comp_hdfc, v_cat_vehicle, 'IRDAN146RP0001V02202122', 'HDFC ERGO Motor Secure Zero-Dep Car Cover',
    950000.00, 14900.00, 12, 15,
    'Full Own-Damage + Mandatory Third-Party Liability cover for private cars with Zero Depreciation (100% claim payout on plastic, nylon, rubber, and glass parts without depreciation deductions), Engine & Gearbox Hydrostatic Lock Protection, Consumables Cover, Key Replacement, and 24x7 Roadside Assistance (flatbed towing up to 100 km).',
    'Excludes driving without a valid driving license, driving under the influence of alcohol/drugs, consequential mechanical/electrical breakdown unrelated to an accident, commercial hire/reward usage on private registration, and normal tyre/tube wear and tear.',
    '12-month policy term with ₹15 Lakh compulsory Personal Accident cover for owner-driver. No Claim Bonus (NCB) slab ranges from 20% to 50% and is transferrable across insurers. Cashless repair at 8,200+ authorized workshops.',
    12.00,
    '{"minAge":18,"maxAge":75,"vehicleTypes":["Four-Wheeler","SUV","EV Car"],"maxVehicleAge":7}'::jsonb,
    '{"summary":"Bumper-to-bumper zero-depreciation private car insurance with engine & RSA protection.","coverType":"Comprehensive + Zero Dep","paymentFrequency":"yearly","gstPercent":18,"copay":0,"claimProcess":"Self-video survey on HDFC ERGO mobile app; cashless repair directly settled with authorized service center.","waitingPeriod":"None (active from policy start timestamp)","riders":["Zero Depreciation","Engine & Gearbox Protector","Return to Invoice","24x7 Roadside Assistance"],"categoryExtras":{"idv":950000,"compulsoryDeductible":1000,"cashlessGarages":8200}}'::jsonb,
    '/uploads/brochures/hdfc-car-zero-dep.pdf', 'active', v_admin_id, v_admin_id
  )
  ON CONFLICT (uin) DO UPDATE SET
    benefits = EXCLUDED.benefits, exclusions = EXCLUDED.exclusions, terms = EXCLUDED.terms,
    eligibility_rules = EXCLUDED.eligibility_rules, product_details = EXCLUDED.product_details,
    status = 'active', updated_by = v_admin_id
  RETURNING id INTO v_pol_hdfc_car;

  -- 5.9 ICICI Lombard Complete Car Protect
  INSERT INTO policies (
    company_id, category_id, uin, name, coverage, premium, term_months, free_look_days,
    benefits, exclusions, terms, commission_rate, eligibility_rules, product_details, brochure_path,
    status, created_by, updated_by
  ) VALUES (
    v_comp_icici, v_cat_vehicle, 'IRDAN115RP0017V01200102', 'ICICI Lombard Car Shield Return-to-Invoice',
    1250000.00, 18400.00, 12, 15,
    'Comprehensive four-wheeler protection featuring Return-to-Invoice (pays 100% original on-road invoice price including road tax and registration in case of total loss or theft), Zero Depreciation, Tyre & Alloy Rim Protect, Loss of Personal Belongings up to ₹50,000, and InstaSpect live video claim approval.',
    'Driving under intoxication, invalid license, intentional damage, war/nuclear risks, and mechanical/electrical wear not caused by external impact. Return-to-Invoice applies only to cars under 5 years old.',
    'Instant policy issuance with digital KYC. Cashless repair across 10,100+ network garages nationwide, including OEM dealership workshops for Hyundai, Tata, Maruti, Mahindra, and Kia.',
    12.50,
    '{"minAge":18,"maxAge":75,"vehicleTypes":["Four-Wheeler","SUV"],"maxVehicleAge":5}'::jsonb,
    '{"summary":"Comprehensive car cover with Return-to-Invoice for theft/total loss protection.","coverType":"Comprehensive + RTI","paymentFrequency":"yearly","gstPercent":18,"copay":0,"claimProcess":"InstaSpect live video inspection via IL TakeCare app; minor claims approved in 30 minutes.","waitingPeriod":"None","riders":["Return to Invoice","Zero Depreciation","Tyre Protect","NCB Protect"],"categoryExtras":{"idv":1250000,"cashlessGarages":10100}}'::jsonb,
    '/uploads/brochures/icici-car-rti.pdf', 'active', v_admin_id, v_admin_id
  )
  ON CONFLICT (uin) DO UPDATE SET
    benefits = EXCLUDED.benefits, exclusions = EXCLUDED.exclusions, terms = EXCLUDED.terms,
    eligibility_rules = EXCLUDED.eligibility_rules, product_details = EXCLUDED.product_details,
    status = 'active', updated_by = v_admin_id
  RETURNING id INTO v_pol_icici_car;

  -- 5.10 ICICI Lombard Two-Wheeler Secure
  INSERT INTO policies (
    company_id, category_id, uin, name, coverage, premium, term_months, free_look_days,
    benefits, exclusions, terms, commission_rate, eligibility_rules, product_details, brochure_path,
    status, created_by, updated_by
  ) VALUES (
    v_comp_icici, v_cat_vehicle, 'IRDAN115RP0015V03201415', 'ICICI Lombard Two-Wheeler Zero-Dep Secure',
    110000.00, 2350.00, 12, 15,
    'Protects scooters and motorcycles against accidental damage, fire, theft, floods, landslides, and third-party injury/property liability. Includes Zero Depreciation on fibre, plastic, and metal parts, ₹15 Lakh Owner-Driver Personal Accident cover, and 24x7 on-spot flat-tyre/battery jump-start assistance.',
    'Unlicensed riding, riding without helmet (for PA claim), racing/pace-making, drunk riding, and normal wear-and-tear of brake pads, clutch plates, or bulbs.',
    '1-year or 3-year multi-year own-damage options with ₹100 compulsory deductible. Instant digital policy copy generated upon payment.',
    10.00,
    '{"minAge":18,"maxAge":70,"vehicleTypes":["Two-Wheeler","Scooter","EV Bike"],"maxVehicleAge":10}'::jsonb,
    '{"summary":"Affordable comprehensive + zero-dep two-wheeler insurance with 24x7 RSA.","coverType":"Comprehensive Two-Wheeler","paymentFrequency":"yearly","gstPercent":18,"copay":0,"claimProcess":"Instant photo upload on IL TakeCare app with cashless settlement at authorized two-wheeler service centers.","waitingPeriod":"None","riders":["Zero Depreciation","Roadside Assistance","Pillion Rider PA Cover"],"categoryExtras":{"idv":110000,"compulsoryDeductible":100}}'::jsonb,
    '/uploads/brochures/icici-two-wheeler.pdf', 'active', v_admin_id, v_admin_id
  )
  ON CONFLICT (uin) DO UPDATE SET
    benefits = EXCLUDED.benefits, exclusions = EXCLUDED.exclusions, terms = EXCLUDED.terms,
    eligibility_rules = EXCLUDED.eligibility_rules, product_details = EXCLUDED.product_details,
    status = 'active', updated_by = v_admin_id
  RETURNING id INTO v_pol_icici_bike;

  -- 5.11 Bajaj Allianz Travel Companion Global
  INSERT INTO policies (
    company_id, category_id, uin, name, coverage, premium, term_months, free_look_days,
    benefits, exclusions, terms, commission_rate, eligibility_rules, product_details, brochure_path,
    status, created_by, updated_by
  ) VALUES (
    v_comp_bajaj, v_cat_travel, 'BAJTIOP22140V032122', 'Bajaj Allianz Travel Companion Global Gold',
    4000000.00, 3850.00, 12, 15,
    'Schengen-compliant worldwide travel insurance offering USD 50,000 (~₹40 Lakh) emergency medical hospitalization & evacuation, cashless overseas treatment via Allianz Global Assistance, trip cancellation/interruption up to USD 2,500, flight delay compensation after 6 hours, checked-in baggage loss up to USD 1,000, and passport loss assistance.',
    'Travelling against medical advice, pre-existing life-threatening conditions (unless acute unexpected emergency), adventure sports without add-on, war zones, and baggage loss without airline Property Irregularity Report (PIR).',
    'Covers single trips up to 180 days or multi-trip annual corporate/leisure travel (max 45 days per trip). Zero deductible on medical evacuation and passport loss.',
    13.00,
    '{"minAge":1,"maxAge":70,"minIncome":0,"smokerAllowed":true}'::jsonb,
    '{"summary":"Schengen & worldwide travel shield with cashless overseas medical & flight delay cover.","coverType":"International Multi-Trip / Single Trip","paymentFrequency":"single","gstPercent":18,"copay":0,"claimProcess":"24x7 global toll-free helpline for cashless overseas hospital admission; online portal for baggage/delay reimbursement.","waitingPeriod":"None (active from departure date)","riders":["Adventure Sports Cover","Home Burglary While Travelling"],"categoryExtras":{"region":"Worldwide (incl. USA/Canada/Schengen)","usdCover":"$50,000"}}'::jsonb,
    '/uploads/brochures/bajaj-travel-global.pdf', 'active', v_admin_id, v_admin_id
  )
  ON CONFLICT (uin) DO UPDATE SET
    benefits = EXCLUDED.benefits, exclusions = EXCLUDED.exclusions, terms = EXCLUDED.terms,
    eligibility_rules = EXCLUDED.eligibility_rules, product_details = EXCLUDED.product_details,
    status = 'active', updated_by = v_admin_id
  RETURNING id INTO v_pol_bajaj_travel;

  -- 5.12 Bajaj Allianz My Home All Risk
  INSERT INTO policies (
    company_id, category_id, uin, name, coverage, premium, term_months, free_look_days,
    benefits, exclusions, terms, commission_rate, eligibility_rules, product_details, brochure_path,
    status, created_by, updated_by
  ) VALUES (
    v_comp_bajaj, v_cat_home, 'IRDAN113RP0029V01201819', 'Bajaj Allianz My Home All-Risk Shield',
    5000000.00, 6400.00, 12, 15,
    'Protects residential building structure (₹40 Lakh) and household contents/electronics/appliances (₹10 Lakh) on Reinstatement Value basis against fire, lightning, explosion, floods, cyclone, earthquake, riot/strike, burglary/housebreaking, and accidental electrical breakdown. Includes alternative accommodation rent up to ₹25,000/month for 6 months if home becomes uninhabitable.',
    'Unoccupied home for more than 30 consecutive days without prior intimation, wilful negligence, wear and tear, war/nuclear risks, and unexplained disappearance of cash/jewellery without forcible entry.',
    'Available for both homeowners and tenants (contents-only option). Multi-year discounts up to 20% for 5-year building cover.',
    12.00,
    '{"minAge":18,"maxAge":80,"minIncome":200000,"smokerAllowed":true}'::jsonb,
    '{"summary":"Complete Bharat Griha Raksha + All-Risk contents & burglary home insurance.","coverType":"Building + Contents","paymentFrequency":"yearly","gstPercent":18,"copay":0,"claimProcess":"Report loss within 24 hours; surveyor inspection within 48 hours and direct settlement on repair/replacement invoice.","waitingPeriod":"None","riders":["Jewellery & Valuables All-Risk","Public Liability Cover","Rent for Alternative Accommodation"],"categoryExtras":{"buildingCover":4000000,"contentsCover":1000000}}'::jsonb,
    '/uploads/brochures/bajaj-my-home.pdf', 'active', v_admin_id, v_admin_id
  )
  ON CONFLICT (uin) DO UPDATE SET
    benefits = EXCLUDED.benefits, exclusions = EXCLUDED.exclusions, terms = EXCLUDED.terms,
    eligibility_rules = EXCLUDED.eligibility_rules, product_details = EXCLUDED.product_details,
    status = 'active', updated_by = v_admin_id
  RETURNING id INTO v_pol_bajaj_home;

  -- ===================================================================
  -- 6. Agent <-> Company Empanelment (agent_companies)
  -- ===================================================================
  INSERT INTO agent_companies (agent_id, company_id, agent_code, status, created_by, updated_by)
  VALUES
    (v_agent_vatsal, v_comp_lic,   'LIC-GJ-8841',  'approved', v_admin_id, v_admin_id),
    (v_agent_vatsal, v_comp_hdfc,  'HDFC-GJ-2219', 'approved', v_admin_id, v_admin_id),
    (v_agent_vatsal, v_comp_star,  'STAR-GJ-5503', 'approved', v_admin_id, v_admin_id),
    (v_agent_vatsal, v_comp_icici, 'ICICI-GJ-1190','approved', v_admin_id, v_admin_id),
    (v_agent_rohan,  v_comp_hdfc,  'HDFC-MH-4410', 'approved', v_admin_id, v_admin_id),
    (v_agent_rohan,  v_comp_icici, 'ICICI-MH-7731','approved', v_admin_id, v_admin_id),
    (v_agent_rohan,  v_comp_sbil,  'SBIL-MH-3302', 'approved', v_admin_id, v_admin_id),
    (v_agent_priya,  v_comp_star,  'STAR-KA-9920', 'approved', v_admin_id, v_admin_id),
    (v_agent_priya,  v_comp_bajaj, 'BAJ-KA-6612',  'approved', v_admin_id, v_admin_id),
    (v_agent_priya,  v_comp_sbil,  'SBIL-KA-4108', 'approved', v_admin_id, v_admin_id),
    (v_agent_amit,   v_comp_icici, NULL,           'pending',  v_agent_amit, v_agent_amit)
  ON CONFLICT (agent_id, company_id) DO UPDATE SET
    agent_code = EXCLUDED.agent_code,
    status = EXCLUDED.status,
    updated_by = v_admin_id;

  -- ===================================================================
  -- 7. Agent <-> Customer Requirements (customer_insure_require)
  -- ===================================================================
  INSERT INTO customer_insure_require (agent_user_id, customer_user_id, requirements, created_by, updated_by)
  VALUES
    (v_agent_vatsal, v_cust_arjun,
     '[{"category":"Life Insurance","coverageNeeded":10000000,"budget":18000,"priority":"High","notes":"Needs pure term cover for home loan & family income protection up to age 60."},{"category":"Vehicle","coverageNeeded":950000,"budget":16000,"priority":"High","notes":"2023 Hyundai Creta SX(O) zero-depreciation renewal due this month."}]'::jsonb,
     v_agent_vatsal, v_agent_vatsal),
    (v_agent_vatsal, v_cust_meera,
     '[{"category":"Health","coverageNeeded":1000000,"budget":18000,"priority":"High","notes":"Individual + mother health cover with consumables and no room rent capping."},{"category":"Vehicle","coverageNeeded":110000,"budget":2500,"priority":"Medium","notes":"Honda Activa 6G comprehensive zero-dep renewal."}]'::jsonb,
     v_agent_vatsal, v_agent_vatsal),
    (v_agent_priya, v_cust_kavya,
     '[{"category":"Health","coverageNeeded":1500000,"budget":22000,"priority":"High","notes":"Family floater for couple with maternity & restoration benefits."},{"category":"Travel Insurance","coverageNeeded":4000000,"budget":5000,"priority":"Medium","notes":"Frequent Europe & US business travel requiring Schengen-compliant cover."}]'::jsonb,
     v_agent_priya, v_agent_priya),
    (v_agent_priya, v_cust_dev,
     '[{"category":"Home Insurance","coverageNeeded":5000000,"budget":8000,"priority":"High","notes":"4 BHK apartment building + electronics & jewellery all-risk cover."},{"category":"Life Insurance","coverageNeeded":15000000,"budget":25000,"priority":"High","notes":"High-value term shield for business liabilities."}]'::jsonb,
     v_agent_priya, v_agent_priya),
    (v_agent_rohan, v_cust_siddharth,
     '[{"category":"Vehicle","coverageNeeded":1250000,"budget":20000,"priority":"High","notes":"Tata Harrier XZ+ Return-to-Invoice + Zero-Dep cover."}]'::jsonb,
     v_agent_rohan, v_agent_rohan),
    (v_agent_rohan, v_cust_ananya,
     '[{"category":"Life Insurance","coverageNeeded":1200000,"budget":65000,"priority":"Medium","notes":"Guaranteed return savings plan for 15-year goal."}]'::jsonb,
     v_agent_rohan, v_agent_rohan)
  ON CONFLICT (agent_user_id, customer_user_id) DO UPDATE SET
    requirements = EXCLUDED.requirements,
    updated_by = EXCLUDED.updated_by;

  -- ===================================================================
  -- 8. Shared Links + Shared Link Policies
  -- ===================================================================
  INSERT INTO shared_links (agent_id, customer_id, token, message, expires_at, opened_at, created_by, updated_by)
  VALUES (
    v_agent_vatsal, v_cust_arjun,
    'pk_share_vatsal_arjun_2026',
    'Hi Arjun, as discussed, I have shortlisted LIC Tech Term (₹1 Cr) and HDFC ERGO Zero-Dep Car Cover for your Creta. Please review the benefits and proceed.',
    now() + interval '14 days',
    now() - interval '2 days',
    v_agent_vatsal, v_agent_vatsal
  )
  ON CONFLICT (token) DO UPDATE SET message = EXCLUDED.message
  RETURNING id INTO v_link_1;

  INSERT INTO shared_links (agent_id, customer_id, token, message, expires_at, opened_at, created_by, updated_by)
  VALUES (
    v_agent_priya, v_cust_kavya,
    'pk_share_priya_kavya_2026',
    'Hi Kavya, here are Star Family Health Optima and Bajaj Allianz Global Travel Gold tailored to your upcoming international trips and family cover.',
    now() + interval '14 days',
    now() - interval '1 day',
    v_agent_priya, v_agent_priya
  )
  ON CONFLICT (token) DO UPDATE SET message = EXCLUDED.message
  RETURNING id INTO v_link_2;

  INSERT INTO shared_link_policies (shared_link_id, policy_id, created_by)
  VALUES
    (v_link_1, v_pol_lic_term, v_agent_vatsal),
    (v_link_1, v_pol_hdfc_car, v_agent_vatsal),
    (v_link_2, v_pol_star_optima, v_agent_priya),
    (v_link_2, v_pol_bajaj_travel, v_agent_priya)
  ON CONFLICT (shared_link_id, policy_id) DO NOTHING;

  -- ===================================================================
  -- 9. Agent Registration Fee Payments (1 success per approved agent)
  -- ===================================================================
  INSERT INTO payments (payer_user_id, application_id, payment_type, amount, status, gateway_order_id, gateway_txn_id, created_by, updated_by)
  VALUES
    (v_agent_vatsal, NULL, 'registration_fee', 1000.00, 'success', 'ORD-REG-VATSAL-001', 'TXN_REG_VATSAL_202601', v_agent_vatsal, v_admin_id),
    (v_agent_rohan,  NULL, 'registration_fee', 1000.00, 'success', 'ORD-REG-ROHAN-002',  'TXN_REG_ROHAN_202602',  v_agent_rohan,  v_admin_id),
    (v_agent_priya,  NULL, 'registration_fee', 1000.00, 'success', 'ORD-REG-PRIYA-003',  'TXN_REG_PRIYA_202603',  v_agent_priya,  v_admin_id)
  ON CONFLICT DO NOTHING;

  -- ===================================================================
  -- 10. Applications & Policy Premium Payments (Bidirectional FKs)
  -- ===================================================================
  -- App 1: Approved (Arjun -> Vatsal -> LIC Tech Term)
  SELECT id INTO v_app_1 FROM applications WHERE policy_number = 'PK-LIC-2026-000101';
  IF v_app_1 IS NULL THEN
    INSERT INTO applications (
      customer_id, agent_id, policy_id, shared_link_id, status,
      form_data, sum_insured, premium_amount, tax_fee_amount, term_months, payment_frequency,
      consent_at, policy_number, approved_at, valid_from, commission_rate, setting_id,
      created_by, updated_by
    ) VALUES (
      v_cust_arjun, v_agent_vatsal, v_pol_lic_term, v_link_1, 'approved',
      '{"nomineeName":"Riya Mehta","nomineeRelation":"Spouse","nomineeDob":"1994-05-11","annualIncome":2400000,"smoker":false,"payoutOption":"Lump Sum + Monthly Income"}'::jsonb,
      10000000.00, 14850.00, 2673.00, 240, 'yearly',
      now() - interval '20 days', 'PK-LIC-2026-000101', now() - interval '18 days', (now() - interval '18 days')::date,
      15.00, v_setting_id, v_cust_arjun, v_agent_vatsal
    ) RETURNING id INTO v_app_1;

    INSERT INTO payments (payer_user_id, application_id, payment_type, amount, status, gateway_order_id, gateway_txn_id, created_by, updated_by)
    VALUES (v_cust_arjun, v_app_1, 'policy_premium', 17523.00, 'success', 'ORD-POL-2026-1001', 'TXN_RZP_POL_1001', v_cust_arjun, v_cust_arjun)
    RETURNING id INTO v_pay_1;

    UPDATE applications SET payment_id = v_pay_1 WHERE id = v_app_1;
  END IF;

  -- App 2: Approved (Kavya -> Priya -> Star Family Health Optima)
  SELECT id INTO v_app_2 FROM applications WHERE policy_number = 'PK-STAR-2026-000102';
  IF v_app_2 IS NULL THEN
    INSERT INTO applications (
      customer_id, agent_id, policy_id, shared_link_id, status,
      form_data, sum_insured, premium_amount, tax_fee_amount, term_months, payment_frequency,
      consent_at, policy_number, approved_at, valid_from, commission_rate, setting_id,
      created_by, updated_by
    ) VALUES (
      v_cust_kavya, v_agent_priya, v_pol_star_optima, v_link_2, 'approved',
      '{"members":[{"name":"Kavya Iyer","relation":"Self","age":31},{"name":"Vikram Rao","relation":"Spouse","age":33}],"preExistingDiseases":"None","preferredHospitalCity":"Bengaluru"}'::jsonb,
      1500000.00, 19450.00, 3501.00, 12, 'yearly',
      now() - interval '45 days', 'PK-STAR-2026-000102', now() - interval '42 days', (now() - interval '42 days')::date,
      15.00, v_setting_id, v_cust_kavya, v_agent_priya
    ) RETURNING id INTO v_app_2;

    INSERT INTO payments (payer_user_id, application_id, payment_type, amount, status, gateway_order_id, gateway_txn_id, created_by, updated_by)
    VALUES (v_cust_kavya, v_app_2, 'policy_premium', 22951.00, 'success', 'ORD-POL-2026-1002', 'TXN_RZP_POL_1002', v_cust_kavya, v_cust_kavya)
    RETURNING id INTO v_pay_2;

    UPDATE applications SET payment_id = v_pay_2 WHERE id = v_app_2;
  END IF;

  -- App 3: Approved (Siddharth -> Rohan -> ICICI Lombard Car Shield RTI)
  SELECT id INTO v_app_3 FROM applications WHERE policy_number = 'PK-ICICI-2026-000103';
  IF v_app_3 IS NULL THEN
    INSERT INTO applications (
      customer_id, agent_id, policy_id, status,
      form_data, sum_insured, premium_amount, tax_fee_amount, term_months, payment_frequency,
      consent_at, policy_number, approved_at, valid_from, commission_rate, setting_id,
      created_by, updated_by
    ) VALUES (
      v_cust_siddharth, v_agent_rohan, v_pol_icici_car, 'approved',
      '{"registrationNumber":"MH02CD9012","makeModel":"Tata Harrier XZ+","mfgYear":2022,"engineNo":"REVOTEC20228812","chassisNo":"MAT631102NWP4419","previousNcbPercent":35}'::jsonb,
      1250000.00, 18400.00, 3312.00, 12, 'yearly',
      now() - interval '30 days', 'PK-ICICI-2026-000103', now() - interval '29 days', (now() - interval '29 days')::date,
      12.50, v_setting_id, v_cust_siddharth, v_agent_rohan
    ) RETURNING id INTO v_app_3;

    INSERT INTO payments (payer_user_id, application_id, payment_type, amount, status, gateway_order_id, gateway_txn_id, created_by, updated_by)
    VALUES (v_cust_siddharth, v_app_3, 'policy_premium', 21712.00, 'success', 'ORD-POL-2026-1003', 'TXN_RZP_POL_1003', v_cust_siddharth, v_cust_siddharth)
    RETURNING id INTO v_pay_3;

    UPDATE applications SET payment_id = v_pay_3 WHERE id = v_app_3;
  END IF;

  -- App 4: Pending Review (Meera -> Vatsal -> HDFC ERGO Optima Secure)
  SELECT id INTO v_app_4 FROM applications
  WHERE customer_id = v_cust_meera AND policy_id = v_pol_hdfc_optima AND status = 'pending';
  IF v_app_4 IS NULL THEN
    INSERT INTO applications (
      customer_id, agent_id, policy_id, status,
      form_data, sum_insured, premium_amount, tax_fee_amount, term_months, payment_frequency,
      consent_at, created_by, updated_by
    ) VALUES (
      v_cust_meera, v_agent_vatsal, v_pol_hdfc_optima, 'pending',
      '{"members":[{"name":"Meera Patel","relation":"Self","age":28}],"nomineeName":"Kiran Patel","nomineeRelation":"Mother","preExistingConditions":"None"}'::jsonb,
      1000000.00, 16200.00, 2916.00, 12, 'yearly',
      now() - interval '1 day', v_cust_meera, v_cust_meera
    ) RETURNING id INTO v_app_4;

    INSERT INTO payments (payer_user_id, application_id, payment_type, amount, status, gateway_order_id, gateway_txn_id, created_by, updated_by)
    VALUES (v_cust_meera, v_app_4, 'policy_premium', 19116.00, 'success', 'ORD-POL-2026-1004', 'TXN_RZP_POL_1004', v_cust_meera, v_cust_meera)
    RETURNING id INTO v_pay_4;

    UPDATE applications SET payment_id = v_pay_4 WHERE id = v_app_4;
  END IF;

  -- App 5: Rejected with Refund (Dev -> Priya -> SBI Life eShield Next)
  SELECT id INTO v_app_5 FROM applications
  WHERE customer_id = v_cust_dev AND policy_id = v_pol_sbil_shield AND status = 'rejected';
  IF v_app_5 IS NULL THEN
    INSERT INTO applications (
      customer_id, agent_id, policy_id, status,
      form_data, sum_insured, premium_amount, tax_fee_amount, term_months, payment_frequency,
      consent_at, reject_reason, created_by, updated_by
    ) VALUES (
      v_cust_dev, v_agent_priya, v_pol_sbil_shield, 'rejected',
      '{"smoker":true,"annualIncome":4500000,"nomineeName":"Ritu Malhotra","nomineeRelation":"Spouse"}'::jsonb,
      15000000.00, 17900.00, 3222.00, 300, 'yearly',
      now() - interval '10 days',
      'Tele-medical underwriting flagged elevated HbA1c and undisclosed smoker loading; premium refund processed in full.',
      v_cust_dev, v_agent_priya
    ) RETURNING id INTO v_app_5;

    INSERT INTO payments (payer_user_id, application_id, payment_type, amount, status, gateway_order_id, gateway_txn_id, created_by, updated_by)
    VALUES (v_cust_dev, v_app_5, 'policy_premium', 21122.00, 'success', 'ORD-POL-2026-1005', 'TXN_RZP_POL_1005', v_cust_dev, v_cust_dev)
    RETURNING id INTO v_pay_5;

    UPDATE applications SET payment_id = v_pay_5 WHERE id = v_app_5;

    INSERT INTO refunds (payment_id, status, gateway_refund_id, created_by, updated_by)
    VALUES (v_pay_5, 'processed', 'RFND_RZP_2026_1005', v_admin_id, v_admin_id)
    ON CONFLICT DO NOTHING;
  END IF;

  -- App 6: Query state (Ananya -> Rohan -> SBI Life Smart Platina Assure)
  SELECT id INTO v_app_6 FROM applications
  WHERE customer_id = v_cust_ananya AND policy_id = v_pol_sbil_smart AND status = 'query';
  IF v_app_6 IS NULL THEN
    INSERT INTO applications (
      customer_id, agent_id, policy_id, status,
      form_data, sum_insured, premium_amount, tax_fee_amount, term_months, payment_frequency,
      consent_at, created_by, updated_by
    ) VALUES (
      v_cust_ananya, v_agent_rohan, v_pol_sbil_smart, 'query',
      '{"nomineeName":"Suresh Deshmukh","nomineeRelation":"Father","payTermYears":7}'::jsonb,
      1200000.00, 60000.00, 2700.00, 180, 'yearly',
      now() - interval '3 days', v_cust_ananya, v_agent_rohan
    ) RETURNING id INTO v_app_6;
  END IF;

  -- ===================================================================
  -- 11. Claims (Linked to Approved Applications)
  -- ===================================================================
  SELECT id INTO v_claim_1 FROM claims WHERE insurer_ref_no = 'STAR-CLM-2026-8812';
  IF v_claim_1 IS NULL THEN
    INSERT INTO claims (
      application_id, claim_type, incident_date, description,
      claim_amount, deduction_amount, approved_amount, status,
      insurer_ref_no, remarks, settlement_details, created_by, updated_by
    ) VALUES (
      v_app_2, 'cashless_hospitalization', (now() - interval '15 days')::date,
      'Emergency laparoscopic appendectomy at Manipal Hospital, Old Airport Road, Bengaluru; 3-day inpatient stay including diagnostic CT scan and post-op medication.',
      118500.00, 3500.00, 115000.00, 'settled',
      'STAR-CLM-2026-8812',
      'Cashless final bill approved after ₹3,500 non-payable registration & visitor diet deduction.',
      '{"hospitalName":"Manipal Hospital Bengaluru","utrNumber":"UTRSTAR2026049182","settledAt":"2026-12-08","mode":"Direct Hospital NEFT"}'::jsonb,
      v_cust_kavya, v_agent_priya
    ) RETURNING id INTO v_claim_1;
  END IF;

  SELECT id INTO v_claim_2 FROM claims WHERE insurer_ref_no = 'ICICI-MOT-2026-4409';
  IF v_claim_2 IS NULL THEN
    INSERT INTO claims (
      application_id, claim_type, incident_date, description,
      claim_amount, deduction_amount, approved_amount, status,
      insurer_ref_no, remarks, settlement_details, created_by, updated_by
    ) VALUES (
      v_app_3, 'motor_own_damage', (now() - interval '4 days')::date,
      'Rear bumper, tail-lamp assembly, and tailgate dent damage caused by rear-end collision in slow-moving traffic on Western Express Highway, Mumbai.',
      46800.00, 1000.00, 45800.00, 'under_investigation',
      'ICICI-MOT-2026-4409',
      'InstaSpect surveyor inspection completed at Tata Motors Authorized Workshop, Andheri; final parts invoice awaited.',
      '{"garageName":"Wasan Tata Motors Andheri","surveyorId":"SURV-MH-219","compulsoryDeductible":1000}'::jsonb,
      v_cust_siddharth, v_agent_rohan
    ) RETURNING id INTO v_claim_2;
  END IF;

  -- ===================================================================
  -- 12. Documents (KYC, Application & Claim Proofs)
  -- ===================================================================
  IF NOT EXISTS (SELECT 1 FROM documents WHERE application_id = v_app_1 AND document_type = 'pan_card') THEN
    INSERT INTO documents (owner_user_id, application_id, document_type, file_path, status, remarks, created_by, updated_by)
    VALUES
      (v_cust_arjun, v_app_1, 'pan_card', '/uploads/docs/arjun_pan.pdf', 'approved', 'Verified against NSDL PAN record.', v_cust_arjun, v_agent_vatsal),
      (v_cust_arjun, v_app_1, 'income_proof_itr', '/uploads/docs/arjun_itr_2025.pdf', 'approved', 'ITR-V verified for ₹24L annual income.', v_cust_arjun, v_agent_vatsal),
      (v_cust_kavya, v_app_2, 'aadhaar_kyc', '/uploads/docs/kavya_aadhaar.pdf', 'approved', 'e-KYC verified.', v_cust_kavya, v_agent_priya),
      (v_cust_meera, v_app_4, 'aadhaar_kyc', '/uploads/docs/meera_aadhaar.pdf', 'pending', 'Pending agent verification.', v_cust_meera, v_cust_meera),
      (v_cust_ananya, v_app_6, 'bank_cancelled_cheque', '/uploads/docs/ananya_cheque.jpg', 'pending', 'Requested clearer scan of IFSC code.', v_cust_ananya, v_agent_rohan);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM documents WHERE claim_id = v_claim_1 AND document_type = 'discharge_summary') THEN
    INSERT INTO documents (owner_user_id, application_id, claim_id, document_type, file_path, status, remarks, created_by, updated_by)
    VALUES
      (v_cust_kavya, v_app_2, v_claim_1, 'discharge_summary', '/uploads/claims/kavya_discharge_summary.pdf', 'approved', 'Signed by attending surgeon.', v_cust_kavya, v_agent_priya),
      (v_cust_siddharth, v_app_3, v_claim_2, 'driving_license', '/uploads/claims/siddharth_dl.pdf', 'approved', 'Valid LMV license verified.', v_cust_siddharth, v_agent_rohan),
      (v_cust_siddharth, v_app_3, v_claim_2, 'repair_estimate', '/uploads/claims/harrier_estimate.pdf', 'pending', 'Workshop estimate under surveyor review.', v_cust_siddharth, v_agent_rohan);
  END IF;

  -- ===================================================================
  -- 13. Queries (Application & Claim Communication)
  -- ===================================================================
  IF NOT EXISTS (SELECT 1 FROM queries WHERE application_id = v_app_6) THEN
    INSERT INTO queries (application_id, sender_user_id, message, created_by)
    VALUES
      (v_app_6, v_agent_rohan, 'Hi Ananya, please upload a clearer photo of your cancelled cheque showing the MICR and IFSC code clearly so we can submit your Smart Platina proposal.', v_agent_rohan),
      (v_app_6, v_cust_ananya, 'Sure Rohan, I will upload the high-resolution PDF by this evening.', v_cust_ananya);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM queries WHERE claim_id = v_claim_2) THEN
    INSERT INTO queries (claim_id, sender_user_id, message, created_by)
    VALUES
      (v_claim_2, v_agent_rohan, 'Surveyor has inspected the Harrier at Wasan Motors. Delivery order will be issued once the final GST invoice is uploaded.', v_agent_rohan);
  END IF;

  -- ===================================================================
  -- 14. Tracking History (Audit Trail)
  -- ===================================================================
  IF NOT EXISTS (SELECT 1 FROM tracking_history WHERE entity_type = 'seed' AND event = 'full_seed_applied') THEN
    INSERT INTO tracking_history (user_id, user_role, category, event, entity_type, entity_id, application_id, from_status, to_status, remarks, details)
    VALUES
      (v_admin_id, 'admin', 'admin', 'full_seed_applied', 'seed', 1, NULL, NULL, 'completed', 'Seeded real-world companies, policies, agents, customers, and relational workflows.', '{"source":"policykart_seed_full.sql"}'::jsonb),
      (v_agent_vatsal, 'agent', 'application', 'application_approved', 'applications', v_app_1, v_app_1, 'pending', 'approved', 'Issued policy PK-LIC-2026-000101.', jsonb_build_object('policyNumber','PK-LIC-2026-000101')),
      (v_agent_priya, 'agent', 'application', 'application_approved', 'applications', v_app_2, v_app_2, 'pending', 'approved', 'Issued policy PK-STAR-2026-000102.', jsonb_build_object('policyNumber','PK-STAR-2026-000102')),
      (v_agent_rohan, 'agent', 'application', 'application_approved', 'applications', v_app_3, v_app_3, 'pending', 'approved', 'Issued policy PK-ICICI-2026-000103.', jsonb_build_object('policyNumber','PK-ICICI-2026-000103')),
      (v_agent_priya, 'agent', 'claim', 'claim_settled', 'claims', v_claim_1, v_app_2, 'approved', 'settled', 'Settled ₹1,15,000 cashless claim STAR-CLM-2026-8812.', jsonb_build_object('approvedAmount',115000));
  END IF;
END $$;

COMMIT;
