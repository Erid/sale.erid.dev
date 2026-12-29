import { describe, expect, test } from "vitest"
import { visitorHash } from "./visitor"

describe("visitorHash", () => {
  test("tells IPv4 addresses apart (CART-13)", () => {
    expect(hash("203.0.113.7")).toBe(hash("203.0.113.7"))
    expect(hash("203.0.113.7")).not.toBe(hash("203.0.113.8"))
  })

  test("treats the IPv6 addresses of one connection as one visitor (CART-13)", () => {
    const visitor = hash("2001:db8:0:12::1")
    expect(hash("2001:0DB8:0000:0012:aaaa:bbbb:cccc:dddd")).toBe(visitor)
    expect(hash("2001:db8:0:12:ffff::")).toBe(visitor)
    expect(hash("2001:db8:0:13::1")).not.toBe(visitor)
    expect(hash("2001:db8::1")).toBe(hash("2001:db8:0:0:9::"))
  })

  test("needs the key and never contains the address", () => {
    expect(visitorHash("203.0.113.7", "another key")).not.toBe(hash("203.0.113.7"))
    expect(hash("203.0.113.7")).toMatch(/^[0-9a-f]{64}$/)
  })
})

function hash(address: string) {
  return visitorHash(address, "key")
}
