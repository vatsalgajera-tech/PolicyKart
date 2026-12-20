import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getApiUser } from "@/lib/auth";
import { logEvent } from "@/lib/tracking";

export async function PATCH(req) {
  try {
    const agent = await getApiUser(["agent", "admin"]);
    if (!agent) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { documentId, status, remarks } = await req.json();
    if (!documentId || !["approved", "rejected"].includes(status)) {
      return NextResponse.json(
        { message: "documentId and status ('approved' or 'rejected') are required." },
        { status: 400 }
      );
    }

    const docRes = await query(
      `SELECT d.id, d.status, d.application_id, d.document_type, a.agent_id
       FROM documents d
       LEFT JOIN applications a ON a.id = d.application_id
       WHERE d.id = $1 AND d.deleted_at IS NULL
       LIMIT 1`,
      [Number(documentId)]
    );
    const doc = docRes.rows[0];
    if (!doc) {
      return NextResponse.json({ message: "Document not found." }, { status: 404 });
    }

    if (agent.role === "agent" && Number(doc.agent_id) !== Number(agent.id)) {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    await query(
      `UPDATE documents
       SET status = $1, remarks = $2, updated_by = $3, updated_at = NOW()
       WHERE id = $4`,
      [status, String(remarks || "").trim() || null, agent.id, doc.id]
    );

    await logEvent({
      userId: agent.id,
      role: agent.role,
      category: "document",
      event: status === "approved" ? "document_verified" : "document_rejected",
      entityType: "documents",
      entityId: doc.id,
      applicationId: doc.application_id,
      fromStatus: doc.status,
      toStatus: status,
      remarks: `${doc.document_type} ${status}${remarks ? `: ${remarks}` : ""}`,
    });

    return NextResponse.json({ ok: true, status });
  } catch (err) {
    console.error("agent/documents PATCH error:", err);
    return NextResponse.json({ message: "Failed to verify document." }, { status: 500 });
  }
}
