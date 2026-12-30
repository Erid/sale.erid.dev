import { readdirSync, readFileSync } from "node:fs"
import { expect, test } from "vitest"
import { FIXED_VALUES } from "./database"

const TABLES = new URL("../../supabase/schemas/tables/", import.meta.url)

test("the fixed values are the ones the check constraints allow", () => {
  expect(sorted(FIXED_VALUES)).toEqual(sorted(checkedValues()))
})

type Values = Record<string, Record<string, readonly string[]>>

/**
 * What each table file allows, by table and column. It finds constraints written as
 * `check (column in ('a', 'b'))`; one written another way goes unnoticed.
 */
function checkedValues(): Values {
  const values: Values = {}
  for (const file of readdirSync(TABLES)) {
    const sql = readFileSync(new URL(file, TABLES), "utf8")
    for (const [, column, list] of sql.matchAll(/check\s*\(\s*(\w+)\s+in\s*\(([^)]*)\)/gi)) {
      const table = (values[file.replace(".sql", "")] ??= {})
      table[column] = [...list.matchAll(/'([^']*)'/g)].map(([, value]) => value)
    }
  }
  return values
}

/** The order of values matters to the interface, not to the database. */
function sorted(values: Values): Values {
  return Object.fromEntries(
    Object.entries(values).map(([table, columns]) => [
      table,
      Object.fromEntries(
        Object.entries(columns).map(([column, list]) => [column, [...list].sort()]),
      ),
    ]),
  )
}
