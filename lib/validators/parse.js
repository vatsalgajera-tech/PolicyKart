/**
 * Validate input data - Helper function
 */
export function parseWithSchema(schema, input) {
  const result = schema.safeParse(input);
  if (result.success) {
    return { success: true, data: result.data };
  }
  const firstIssue = result.error?.issues?.[0];
  return {
    success: false,
    message: firstIssue?.message || "Invalid input.",
    issues: result.error?.issues || [],
  };
}
