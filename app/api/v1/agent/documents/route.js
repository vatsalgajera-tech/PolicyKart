import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getApiUser } from "@/lib/auth";
import { logEvent } from "@/lib/tracking";
import { verifyDocumentSchema } from "@/lib/validators/application";
import { parseWithSchema } from "@/lib/validators/parse";

export async function PATCH(req) {
  try {
    const agent = await getApiUser(["agent", "admin"]);
    if (!agent) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const parsed = parseWithSchema(verifyDocumentSchema, await req.json());
    if (!parsed.success) {
      return NextResponse.json({ message: parsed.message }, { status: 400 });
    }
    const { documentId, status, remarks } = parsed.data;

    const docRes = await query(
      `SELECT d.id, d.status, d.application_id, d.claim_id, d.document_type,
              a.agent_id, a.status AS app_status,
              cl.status AS claim_status, a2.agent_id AS claim_agent_id
       FROM documents d
       LEFT JOIN applications a ON a.id = d.application_id
       LEFT JOIN claims cl ON cl.id = d.claim_id
       LEFT JOIN applications a2 ON a2.id = cl.application_id
       WHERE d.id = $1 AND d.deleted_at IS NULL
       LIMIT 1`,
      [Number(documentId)]
    );
    const doc = docRes.rows[0];
    if (!doc) {
      return NextResponse.json({ message: "Document not found." }, { status: 404 });
    }

    const ownerAgentId = doc.agent_id ?? doc.claim_agent_id;
    if (agent.role === "agent" && Number(ownerAgentId) !== Number(agent.id)) {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    if (doc.claim_id && ["approved", "rejected", "settled"].includes(doc.claim_status)) {
      return NextResponse.json(
        { message: `Cannot update documents because claim is already ${doc.claim_status}.` },
        { status: 400 }
      );
    }
    if (!doc.claim_id && doc.application_id && ["approved", "rejected"].includes(doc.app_status)) {
      return NextResponse.json(
        { message: `Cannot update documents because application is already ${doc.app_status}.` },
        { status: 400 }
      );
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
      claimId: doc.claim_id,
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
