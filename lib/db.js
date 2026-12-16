import { Pool } from "pg";

// Reuse one pool across hot reloads in development
const globalForPg = globalThis;

export const pool =
    globalForPg.pgPool ??
    new Pool({
        connectionString: process.env.DATABASE_URL,
        max: 10,
    });

if (process.env.NODE_ENV !== "production") globalForPg.pgPool = pool;

// Simple query helper
export async function query(text, params) {
    const result = await pool.query(text, params);
    return result;
}

// Transaction helper (needed for payment + application + refund flows)
export async function withTransaction(callback) {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const result = await callback(client);
        await client.query("COMMIT");
        return result;
    } catch (err) {
        await client.query("ROLLBACK");
        throw err;
    } finally {
        client.release();
    }
}