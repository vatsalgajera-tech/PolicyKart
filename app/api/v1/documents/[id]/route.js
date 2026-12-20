import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET(req, { params }) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const docId = Number(id);
    if (!docId) {
      return NextResponse.json({ message: "Invalid document ID." }, { status: 400 });
    }

    const res = await query(
      `SELECT d.id, d.owner_user_id, d.application_id, d.document_type, d.file_name,
              d.mime_type, d.file_data, d.file_path, a.agent_id
       FROM documents d
       LEFT JOIN applications a ON a.id = d.application_id
       WHERE d.id = $1 AND d.deleted_at IS NULL
       LIMIT 1`,
      [docId]
    );

    const doc = res.rows[0];
    if (!doc) {
      return NextResponse.json({ message: "Document not found." }, { status: 404 });
    }

    const isAllowed =
      user.role === "admin" ||
      Number(doc.owner_user_id) === Number(user.id) ||
      (user.role === "agent" && Number(doc.agent_id) === Number(user.id));

    if (!isAllowed) {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    if (!doc.file_data) {
      return NextResponse.json({ message: "Document binary not stored in database." }, { status: 404 });
    }

    const { searchParams } = new URL(req.url);
    const asDownload = searchParams.get("download") === "1";
    const fileName = doc.file_name || `document-${doc.id}`;
    const disposition = asDownload ? "attachment" : "inline";

    return new NextResponse(doc.file_data, {
      status: 200,
      headers: {
        "Content-Type": doc.mime_type || "application/octet-stream",
        "Content-Disposition": `${disposition}; filename="${fileName.replace(/"/g, "")}"`,
        "Cache-Control": "private, max-age=300",
      },
    });
  } catch (err) {
    console.error("documents/[id] GET error:", err);
    return NextResponse.json({ message: "Failed to fetch document." }, { status: 500 });
  }
}
