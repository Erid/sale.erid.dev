import { expect, test } from "vitest"
import { phoneSchema } from "./phone-utils"

test.each(["+1234567", "+50688880000", "+123456789012345"])("%j is a phone number", (phone) => {
  expect(phoneSchema.safeParse(phone).success).toBe(true)
})

test.each(["", "+506", "+123456", "+1234567890123456", "50688880000", "+506 8888-0000"])(
  "%j is refused",
  (phone) => {
    expect(phoneSchema.safeParse(phone).error?.issues[0].message).toBe("phoneInvalid")
  },
)
