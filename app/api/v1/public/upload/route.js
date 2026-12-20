import { NextResponse } from "next/server";
import path from "path";
import { query } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXT = new Set([".pdf", ".jpg", ".jpeg", ".png"]);
const MIME_BY_EXT = {
  ".pdf": "application/pdf",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
};

export async function POST(req) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const docType = String(formData.get("documentType") || "Document").slice(0, 60);
    const linkToken = String(formData.get("token") || "").trim();

    if (!file || typeof file === "string") {
      return NextResponse.json({ message: "No file provided." }, { status: 400 });
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json({ message: "File exceeds 5 MB limit." }, { status: 400 });
    }

    const origName = String(file.name || "document.pdf");
    const ext = path.extname(origName).toLowerCase();
    if (!ALLOWED_EXT.has(ext)) {
      return NextResponse.json(
        { message: "Only PDF, JPG, and PNG files are allowed." },
        { status: 400 }
      );
    }

    let ownerUserId = null;
    if (linkToken) {
      const linkRes = await query(
        `SELECT customer_id FROM shared_links WHERE token = $1 LIMIT 1`,
        [linkToken]
      );
      ownerUserId = linkRes.rows[0]?.customer_id || null;
    }
    if (!ownerUserId) {
      const user = await getCurrentUser();
      ownerUserId = user?.id || null;
    }
    if (!ownerUserId) {
      return NextResponse.json({ message: "Unauthorized upload context." }, { status: 401 });
    }

    const mimeType = file.type || MIME_BY_EXT[ext] || "application/octet-stream";
    const buffer = Buffer.from(await file.arrayBuffer());

    const ins = await query(
      `INSERT INTO documents (
         owner_user_id, document_type, file_path, file_name, mime_type, file_size, file_data,
         status, created_by, updated_by
       ) VALUES ($1, $2, 'pending', $3, $4, $5, $6, 'pending', $1, $1)
       RETURNING id`,
      [ownerUserId, docType, origName.slice(0, 255), mimeType, buffer.length, buffer]
    );

    const docId = ins.rows[0].id;
    const filePath = `/api/v1/documents/${docId}`;
    await query(`UPDATE documents SET file_path = $1 WHERE id = $2`, [filePath, docId]);

    return NextResponse.json(
      {
        documentId: docId,
        filePath,
        fileName: origName,
        mimeType,
        fileSize: buffer.length,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("public/upload POST error:", err);
    return NextResponse.json({ message: "Failed to upload file." }, { status: 500 });
  }
}
