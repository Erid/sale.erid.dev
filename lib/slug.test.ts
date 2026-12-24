import { expect, test } from "vitest"
import { slugify, slugSchema } from "./slug"

test.each([
  ["Lámpara de pie", "lampara-de-pie"],
  ["  Niño & niña,  talla 4/5 ", "nino-nina-talla-45"],
  ["Mesa - 2 sillas", "mesa-2-sillas"],
  ["!!!", ""],
])("%j becomes the address %j", (name, slug) => {
  expect(slugify(name)).toBe(slug)
})

test("an address that is empty or has other characters is refused", () => {
  const problem = (slug: string) => slugSchema.safeParse(slug).error?.issues[0].message
  expect(problem("lamp-2")).toBeUndefined()
  expect(problem("")).toBe("slugRequired")
  expect(problem("Lámpara")).toBe("slugInvalid")
})
