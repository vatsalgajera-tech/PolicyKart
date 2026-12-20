-- =====================================================================
-- PolicyKart - Seed Data for `users` table
-- Matches `users` schema & `chk_users_agent_status` constraint
-- Usage: psql -U postgres -d PolicyKartDB -f policykart_seed_users.sql
-- =====================================================================

BEGIN;

-- 1. Admin (agent_status must be NULL)
INSERT INTO users (role, name, email, mobile, password_hash, agent_status, basic_details)
VALUES (
  'admin',
  'PolicyKart Admin',
  'admin@policykart.in',
  '9999999999',
  '$2b$10$v8WflKLfjRdb9tzA0i07n./tLIphtLs1JXYEZ13CkDrHvBRGixyoW', -- admin123
  NULL,
  '{"department": "Operations"}'::jsonb
)
ON CONFLICT (email) DO UPDATE SET
  name = EXCLUDED.name,
  mobile = EXCLUDED.mobile,
  password_hash = EXCLUDED.password_hash,
  agent_status = EXCLUDED.agent_status,
  basic_details = EXCLUDED.basic_details;

-- 2. Agents (agent_status must be NOT NULL: pending | approved | rejected | suspended)
INSERT INTO users (role, name, email, mobile, password_hash, license_no, agent_status, status_reason, basic_details)
VALUES
  (
    'agent',
    'Test Agent',
    'agent@gmail.com',
    '9000000001',
    '$2b$10$W1LJagvQcWc9KLHP.RG0ZOQSEQU0RG3XVrnZw/bqvIx5ZF9fuPAaG', -- agent123
    'IRDAI-AGT-1001',
    'approved',
    NULL,
    '{"city": "Mumbai", "experience_years": 4}'::jsonb
  ),
  (
    'agent',
    'Pending Agent',
    'pending.agent@gmail.com',
    '9000000003',
    '$2b$10$W1LJagvQcWc9KLHP.RG0ZOQSEQU0RG3XVrnZw/bqvIx5ZF9fuPAaG', -- agent123
    'IRDAI-AGT-1002',
    'pending',
    NULL,
    '{"city": "Pune", "experience_years": 2}'::jsonb
  ),
  (
    'agent',
    'Rejected Agent',
    'rejected.agent@gmail.com',
    '9000000004',
    '$2b$10$W1LJagvQcWc9KLHP.RG0ZOQSEQU0RG3XVrnZw/bqvIx5ZF9fuPAaG', -- agent123
    'IRDAI-AGT-1003',
    'rejected',
    'Incomplete KYC documents',
    '{"city": "Delhi"}'::jsonb
  ),
  (
    'agent',
    'Suspended Agent',
    'suspended.agent@gmail.com',
    '9000000005',
    '$2b$10$W1LJagvQcWc9KLHP.RG0ZOQSEQU0RG3XVrnZw/bqvIx5ZF9fuPAaG', -- agent123
    'IRDAI-AGT-1004',
    'suspended',
    'Policy compliance review',
    '{"city": "Bengaluru"}'::jsonb
  )
ON CONFLICT (email) DO UPDATE SET
  name = EXCLUDED.name,
  mobile = EXCLUDED.mobile,
  password_hash = EXCLUDED.password_hash,
  license_no = EXCLUDED.license_no,
  agent_status = EXCLUDED.agent_status,
  status_reason = EXCLUDED.status_reason,
  basic_details = EXCLUDED.basic_details;

-- 3. Customers (agent_status must be NULL)
INSERT INTO users (role, name, email, mobile, password_hash, agent_status, basic_details)
VALUES
  (
    'customer',
    'Test Customer',
    'customer@gmail.com',
    '9000000002',
    '$2b$10$gGue2ByZctybsg5OPVm6Yeka5YPK7z0L.J6fWM.n5NhHxK6LDn6o.', -- customer123
    NULL,
    '{"city": "Ahmedabad", "dob": "1995-06-15"}'::jsonb
  )
ON CONFLICT (email) DO UPDATE SET
  name = EXCLUDED.name,
  mobile = EXCLUDED.mobile,
  password_hash = EXCLUDED.password_hash,
  agent_status = EXCLUDED.agent_status,
  basic_details = EXCLUDED.basic_details;

COMMIT;

-- Verify:
-- SELECT user_code, role, name, email, mobile, agent_status FROM users ORDER BY id;
