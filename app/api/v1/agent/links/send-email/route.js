import { query } from "@/lib/db";
import { getApiUser } from "@/lib/auth";
import { ok, fail } from "@/lib/response";
import { logEvent } from "@/lib/tracking";
import { sendPolicyLinkEmail } from "@/lib/mail";
import { sendPolicyLinkEmailSchema } from "@/lib/validators/catalog";
import { parseWithSchema } from "@/lib/validators/parse";

function getBaseUrl(request) {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, "");
  }
  const origin = request.headers.get("origin");
  if (origin) return origin.replace(/\/+$/, "");
  return new URL(request.url).origin;
}

export async function POST(request) {
  const agent = await getApiUser(["agent"]);
  if (!agent) {
    return fail("Unauthorized", 401);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return fail("Invalid request.", 400);
  }

  const parsed = parseWithSchema(sendPolicyLinkEmailSchema, body);
  if (!parsed.success) {
    return fail(parsed.message, 400);
  }

  const { token, email } = parsed.data;

  const { rows } = await query(
    `SELECT
       sl.id,
       sl.token,
       sl.message,
       sl.expires_at,
       c.name AS customer_name,
       (SELECT COUNT(*)::int FROM shared_link_policies slp WHERE slp.shared_link_id = sl.id) AS policy_count
     FROM shared_links sl
     JOIN users c ON c.id = sl.customer_id AND c.deleted_at IS NULL
     WHERE sl.token = $1
       AND sl.agent_id = $2
       AND sl.deleted_at IS NULL
     LIMIT 1`,
    [token, agent.id]
  );

  const link = rows[0];
  if (!link) {
    return fail("Policy link not found.", 404);
  }

  if (link.expires_at && new Date(link.expires_at) <= new Date()) {
    return fail("This policy link is expired or revoked.", 400);
  }

  const linkUrl = `${getBaseUrl(request)}/link/${link.token}`;

  try {
    await sendPolicyLinkEmail({
      to: email,
      customerName: link.customer_name,
      agentName: agent.name,
      message: link.message,
      linkUrl,
      policyCount: link.policy_count,
      expiresAt: link.expires_at,
    });
  } catch (err) {
    console.error("Policy link email failed:", err.message);
    return fail("Failed to send policy link email. Please check SMTP configuration.", 500);
  }

  await logEvent({
    userId: agent.id,
    role: "agent",
    category: "links",
    event: "policy_link_emailed",
    entityType: "shared_links",
    entityId: link.id,
    details: { recipient: email, token: link.token },
  });

  return ok({
    message: `Policy link sent to ${email}.`,
  });
}
