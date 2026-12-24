import { expect, test } from "vitest"
import { containsPattern } from "./search"

test("characters with a meaning in a filter are searched for as they are", () => {
  expect(containsPattern("lamp")).toBe('"%lamp%"')
  expect(containsPattern("a,b(c)")).toBe('"%a,b(c)%"')
  // Escaped once for `ilike` and again for the quotes around the value.
  expect(containsPattern("50%")).toBe('"%50\\\\%%"')
  expect(containsPattern('24" tv')).toBe('"%24\\" tv%"')
})
