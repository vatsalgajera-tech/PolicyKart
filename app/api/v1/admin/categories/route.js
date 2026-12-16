import { query } from "@/lib/db";

export async function GET() {
    try {
        const { rows } = await query(
            "SELECT * FROM categories"
        );
        return Response.json({ ok: true, ...rows });
    } catch (err) {
        return Response.json({ ok: false, error: err.message }, { status: 500 });
    }
}