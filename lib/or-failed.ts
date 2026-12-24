/**
 * Waits for a server action. A call that never reaches the server, for example without a connection,
 * rejects instead of answering, so this turns it into the action's own "failed" error.
 */
export async function orFailed<T>(action: Promise<T>): Promise<T | Failed> {
  try {
    return await action
  } catch (error) {
    console.error("The server could not be reached", error)
    return { error: "failed" }
  }
}

interface Failed {
  error: "failed"
  id?: undefined
  photo?: undefined
}
