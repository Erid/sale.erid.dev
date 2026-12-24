/**
 * A quoted `ilike` value matching rows that contain `text`, for use inside `.or()`. Without it, a
 * comma or parenthesis in the text ends the filter early and the query fails.
 */
export function containsPattern(text: string): string {
  const literal = text.replace(/[\\%_]/g, "\\$&")
  return `"%${literal.replace(/[\\"]/g, "\\$&")}%"`
}
