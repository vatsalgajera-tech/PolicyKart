const fs = require("fs");
const path = require("path");

const files = `
lib/auth.js
lib/password.js
lib/response.js
lib/validators.js
lib/tracking.js
lib/eligibility.js
lib/payment.js
lib/notify.js
lib/upload.js
components/ui/.gitkeep
components/layout/.gitkeep
components/forms/.gitkeep
app/(auth)/login/page.js
app/(auth)/register/page.js
app/(auth)/forgot-password/page.js
app/(auth)/set-password/page.js
app/link/[token]/page.js
app/link/[token]/create-password/page.js
app/admin/layout.js
app/admin/dashboard/page.js
app/admin/agents/page.js
app/admin/agents/add/page.js
app/admin/companies/page.js
app/admin/policies/page.js
app/admin/categories/page.js
app/admin/customers/page.js
app/admin/applications/page.js
app/admin/payments/page.js
app/admin/claims/page.js
app/admin/revenue/page.js
app/admin/reports/page.js
app/admin/profile/page.js
app/agent/layout.js
app/agent/dashboard/page.js
app/agent/companies/page.js
app/agent/policies/page.js
app/agent/customers/page.js
app/agent/control-panel/page.js
app/agent/applications/page.js
app/agent/payments/page.js
app/agent/earnings/page.js
app/agent/claims/page.js
app/agent/reports/page.js
app/agent/profile/page.js
app/customer/layout.js
app/customer/dashboard/page.js
app/customer/applications/page.js
app/customer/policies/page.js
app/customer/payments/page.js
app/customer/claims/page.js
app/customer/reports/page.js
app/customer/profile/page.js
app/api/v1/auth/login/route.js
app/api/v1/auth/agent/register/route.js
app/api/v1/auth/forgot-password/route.js
app/api/v1/auth/set-password/route.js
app/api/v1/profile/route.js
app/api/v1/profile/change-password/route.js
app/api/v1/admin/agents/route.js
app/api/v1/admin/agents/[id]/status/route.js
app/api/v1/admin/agents/[agentId]/companies/[companyId]/route.js
app/api/v1/admin/companies/route.js
app/api/v1/admin/companies/[id]/route.js
app/api/v1/admin/companies/[id]/status/route.js
app/api/v1/admin/categories/route.js
app/api/v1/admin/categories/[id]/status/route.js
app/api/v1/admin/policies/route.js
app/api/v1/admin/policies/[id]/route.js
app/api/v1/admin/policies/[id]/status/route.js
app/api/v1/admin/claims/[id]/oversight/route.js
app/api/v1/admin/settings/route.js
app/api/v1/admin/tracking-history/route.js
app/api/v1/agent/companies/route.js
app/api/v1/agent/policies/route.js
app/api/v1/agent/customers/route.js
app/api/v1/agent/customers/[id]/route.js
app/api/v1/agent/links/route.js
app/api/v1/agent/links/[id]/revoke/route.js
app/api/v1/agent/applications/route.js
app/api/v1/agent/applications/[id]/approve/route.js
app/api/v1/agent/applications/[id]/reject/route.js
app/api/v1/agent/claims/route.js
app/api/v1/agent/claims/[id]/decision/route.js
app/api/v1/agent/earnings/route.js
app/api/v1/customer/policies/route.js
app/api/v1/customer/applications/route.js
app/api/v1/customer/payments/route.js
app/api/v1/customer/claims/route.js
app/api/v1/links/[token]/route.js
app/api/v1/applications/draft/route.js
app/api/v1/payments/checkout/route.js
app/api/v1/documents/route.js
app/api/v1/documents/[id]/route.js
app/api/v1/queries/route.js
`.split("\n").map((s) => s.trim()).filter(Boolean);

const root = process.cwd();

// Move the existing categories API into the admin folder (keeps your code)
const oldCat = path.join(root, "app/api/v1/categories/route.js");
const newCat = path.join(root, "app/api/v1/admin/categories/route.js");
if (fs.existsSync(oldCat) && !fs.existsSync(newCat)) {
    fs.mkdirSync(path.dirname(newCat), { recursive: true });
    fs.renameSync(oldCat, newCat);
    try { fs.rmdirSync(path.dirname(oldCat)); } catch { }
}

const templates = {
    "page.js": "export default function Page() {\n  return <div>New Feature Coming Soon! Stay Tuned</div>;\n}\n",
    "layout.js":
        "export default function Layout({ children }) {\n  return <div>{children}</div>;\n}\n",
    "route.js":
        'export async function GET() {\n  return Response.json({ message: "New Feature Coming Soon! Stay Tuned" });\n}\n',
    ".gitkeep": "",
};

let created = 0;
for (const f of files) {
    const p = path.join(root, f);
    fs.mkdirSync(path.dirname(p), { recursive: true });
    if (!fs.existsSync(p)) {
        const name = path.basename(p);
        fs.writeFileSync(p, name in templates ? templates[name] : "export {};\n");
        created++;
    }
}
console.log(`Done. Created ${created} files.`);