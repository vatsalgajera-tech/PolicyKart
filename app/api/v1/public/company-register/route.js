import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { query } from "@/lib/db";
import { filterPlatformInsuranceTypes } from "@/lib/eligibility";
import { companyRegisterSchema } from "@/lib/validators/auth";
import { parseWithSchema } from "@/lib/validators/parse";

export async function GET() {
  try {
    const res = await query(
      `SELECT id, name FROM categories WHERE is_active = true AND deleted_at IS NULL ORDER BY id ASC`
    );
    return NextResponse.json({ categories: res.rows });
  } catch (err) {
    console.error("company-register GET error:", err);
    return NextResponse.json({ message: "Failed to load categories" }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const fd = await req.formData();
    const legalName = String(fd.get("legalName") || "").trim();
    const name = String(fd.get("name") || "").trim() || legalName;
    const shortCode = String(fd.get("shortCode") || "").trim().toUpperCase();
    const irdaiRegNo = String(fd.get("irdaiRegNo") || "").trim();
    const cin = String(fd.get("cin") || "").trim().toUpperCase();
    const pan = String(fd.get("pan") || "").trim().toUpperCase();
    const gst = String(fd.get("gst") || "").trim().toUpperCase();
    const email = String(fd.get("email") || "").trim().toLowerCase();
    const mobile = String(fd.get("mobile") || "").trim();
    const password = String(fd.get("password") || "");
    const typesRaw = String(fd.get("types") || "[]");

    let insuranceTypes = [];
    try {
      insuranceTypes = JSON.parse(typesRaw);
    } catch {
      insuranceTypes = [];
    }

    const parsed = parseWithSchema(companyRegisterSchema, {
      legalName,
      name,
      shortCode,
      irdaiRegNo,
      cin,
      pan,
      gst,
      email,
      mobile,
      password,
      insuranceTypes,
    });
    if (!parsed.success) {
      return NextResponse.json({ message: parsed.message }, { status: 400 });
    }
    const v = parsed.data;
    const finalName = v.name || v.legalName;

    const catRes = await query(
      `SELECT name FROM categories WHERE is_active = true AND deleted_at IS NULL`
    );
    const validTypes = filterPlatformInsuranceTypes(v.insuranceTypes, catRes.rows);
    if (validTypes.length === 0) {
      return NextResponse.json(
        { message: "Please select at least one active platform insurance category." },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(v.password, 10);

    const contact = {
      email: v.email,
      phone: v.mobile,
      tollFree: String(fd.get("tollFree") || "").trim(),
      website: String(fd.get("website") || "").trim(),
    };

    const details = {
      legalName: v.legalName,
      description: String(fd.get("description") || "").trim(),
      passwordHash,
      sigName: String(fd.get("sigName") || "").trim(),
      sigDesig: String(fd.get("sigDesig") || "").trim(),
      sigEmail: String(fd.get("sigEmail") || "").trim(),
      sigMobile: String(fd.get("sigMobile") || "").trim(),
      regAddr1: String(fd.get("regAddr1") || "").trim(),
      city: String(fd.get("city") || "").trim(),
      regState: String(fd.get("regState") || "").trim(),
      regPin: String(fd.get("regPin") || "").trim(),
      cin: v.cin,
      pan: v.pan,
      gst: v.gst,
      incorpDate: String(fd.get("incorpDate") || "").trim(),
      documents: {
        irdaiCert: fd.get("irdaiCert")?.name || "IRDAI_Certificate.pdf",
        incorpCert: fd.get("incorpCert")?.name || "Incorporation_Certificate.pdf",
        panGstCert: fd.get("panGstCert")?.name || "PAN_GST_Certificate.pdf",
        authLetter: fd.get("authLetter")?.name || "Authorisation_Letter.pdf",
      },
    };

    const res = await query(
      `INSERT INTO companies (
        name, short_code, irdai_reg_no, insurance_types,
        verification_status, is_active, contact, details
      ) VALUES ($1,$2,$3,$4,'pending',false,$5,$6)
      RETURNING id, name, verification_status`,
      [
        finalName,
        v.shortCode,
        v.irdaiRegNo,
        JSON.stringify(validTypes),
        JSON.stringify(contact),
        JSON.stringify(details),
      ]
    );

    return NextResponse.json({ company: res.rows[0] }, { status: 201 });
  } catch (err) {
    console.error("company-register POST error:", err);
    return NextResponse.json({ message: "Company registration failed." }, { status: 500 });
  }
}
