import { afterEach, describe, expect, it, vi } from "vitest"
import { checkMigrations } from "./hosted-migrations.mts"

const TOKEN = "sbp_secret"
const FILES = ["20260101000000_first.sql", "20260102000000_second.sql", "20260103000000_third.sql"]

afterEach(() => vi.unstubAllGlobals())

describe("checkMigrations", () => {
  it("passes when the hosted database has every migration", async () => {
    const fetch = answer(history("20260101000000", "20260102000000", "20260103000000"))
    await expect(check()).resolves.toBeUndefined()
    expect(fetch).toHaveBeenCalledWith(
      "https://api.supabase.com/v1/projects/project/database/migrations",
      expect.objectContaining({ headers: { Authorization: `Bearer ${TOKEN}` } }),
    )
  })

  it("names every missing migration, and only those", async () => {
    answer(history("20260102000000"))
    const message = await failure()
    expect(message).toContain("20260101000000_first.sql")
    expect(message).toContain("20260103000000_third.sql")
    expect(message).not.toContain("20260102000000_second.sql")
    expect(message).toContain("pnpm db:push")
  })

  it("reports all of them when the hosted database has none", async () => {
    answer(history())
    const message = await failure()
    for (const file of FILES) expect(message).toContain(file)
  })

  it("accepts hosted migrations that an older commit doesn't have", async () => {
    answer(history("20260101000000", "20260102000000", "20260103000000", "20260104000000"))
    await expect(check()).resolves.toBeUndefined()
  })

  it("ignores files that aren't migrations", async () => {
    answer(history())
    await expect(checkMigrations([".DS_Store"], "project", TOKEN)).resolves.toBeUndefined()
  })

  it.each([
    [undefined, TOKEN],
    ["project", undefined],
    ["", ""],
  ])("asks for missing settings without calling Supabase (%s, %s)", async (ref, token) => {
    const fetch = answer(history())
    await expect(checkMigrations(FILES, ref, token)).rejects.toThrow("Set SUPABASE_PROJECT_REF")
    expect(fetch).not.toHaveBeenCalled()
  })

  it.each([401, 403])("says that the token was refused (%i)", async (status) => {
    answer(Response.json({ message: TOKEN }, { status }))
    const message = await failure()
    expect(message).toContain("may have expired")
    expect(message).not.toContain(TOKEN)
  })

  it("stops when Supabase has a problem", async () => {
    answer(new Response("", { status: 500 }))
    expect(await failure()).toContain("answered 500")
  })

  it.each(["<html>", "{}", '[{"name":"first"}]'])(
    "stops when the answer isn't a list of migrations: %s",
    async (body) => {
      answer(new Response(body))
      expect(await failure()).toContain("other than a list of migrations")
    },
  )

  it("stops when Supabase can't be reached, without repeating an error that has the token", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error(`Bearer ${TOKEN} is invalid`)))
    const message = await failure()
    expect(message).toContain("Couldn't reach Supabase")
    expect(message).not.toContain(TOKEN)
  })
})

function check() {
  return checkMigrations(FILES, "project", TOKEN)
}

async function failure(): Promise<string> {
  const error: unknown = await check().catch((reason: unknown) => reason)
  if (!(error instanceof Error)) throw new Error("Expected the check to fail.")
  return error.message
}

function history(...versions: string[]) {
  return Response.json(versions.map((version) => ({ version, name: "any" })))
}

function answer(response: Response) {
  const fetch = vi.fn().mockResolvedValue(response)
  vi.stubGlobal("fetch", fetch)
  return fetch
}
