/** Logs why something failed. The person only learns that it did. */
export function failed(message: string, error: unknown): { error: "failed" } {
  console.error(message, error)
  return { error: "failed" }
}
