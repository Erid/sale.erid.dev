import { createHmac } from "node:crypto"

/**
 * Tells visitors apart without keeping their address. The key matters: there are so few IPv4
 * addresses that anyone could hash them all and look a plain hash up.
 */
export function visitorHash(address: string, key: string): string {
  return createHmac("sha256", key).update(network(address)).digest("hex")
}

/** One connection owns the last 64 bits of an IPv6 address, so only the first 64 identify it. */
function network(address: string): string {
  if (!address.includes(":")) return address

  const [start, end] = address.toLowerCase().split("::")
  const groups = start.split(":").filter(Boolean)
  if (end !== undefined) {
    // "::" stands for as many zero groups as it takes to make eight.
    const rest = end.split(":").filter(Boolean)
    while (groups.length + rest.length < 8) groups.push("0")
    groups.push(...rest)
  }
  return groups
    .slice(0, 4)
    .map((group) => parseInt(group, 16).toString(16))
    .join(":")
}
