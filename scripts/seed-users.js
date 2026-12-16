const { Pool } = require("pg");
const bcrypt = require("bcryptjs");

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const users = [
    { role: "admin", name: "PolicyKart Admin", email: "admin@policykart.com", mobile: "9999999999", password: "admin123", status: null },
    { role: "agent", name: "Test Agent", email: "agent@gmail.com", mobile: "9000000001", password: "agent123", status: "approved" },
    { role: "customer", name: "Test Customer", email: "customer@gmail.com", mobile: "9000000002", password: "customer123", status: null },
];

(async () => {
    for (const u of users) {
        const hash = await bcrypt.hash(u.password, 10);
        const { rows } = await pool.query(
            `INSERT INTO users (role, name, email, mobile, password_hash, agent_status)
       VALUES ($1,$2,$3,$4,$5,$6)
       ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash
       RETURNING user_code, role`,
            [u.role, u.name, u.email, u.mobile, hash, u.status]
        );
        console.log(rows[0].role, rows[0].user_code, u.email, u.password);
    }
    await pool.end();
})();