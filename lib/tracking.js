import { query } from "@/lib/db";

export async function logEvent({
    userId = null,
    role = "system",
    category,
    event,
    entityType,
    entityId = null,
    applicationId = null,
    claimId = null,
    fromStatus = null,
    toStatus = null,
    remarks = null,
    details = {},
}) {
    try {
        await query(
            `INSERT INTO tracking_history
        (user_id, user_role, category, event, entity_type, entity_id,
         application_id, claim_id, from_status, to_status, remarks, details)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
            [userId, role, category, event, entityType, entityId,
                applicationId, claimId, fromStatus, toStatus, remarks, JSON.stringify(details)]
        );
    } catch (err) {
        console.error("tracking log failed:", err.message); // never break the main request
    }
}