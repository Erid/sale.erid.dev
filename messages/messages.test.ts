import { expect, test } from "vitest"
import en from "./en.json"
import es from "./es.json"

// `pnpm typecheck` already fails when a message is missing from one language.
test("both languages fill in the same values (LOCALE-4)", () => {
  const spanish = new Map(messages(es))
  for (const [key, text] of messages(en)) {
    expect({ key, values: values(spanish.get(key)!) }).toEqual({ key, values: values(text) })
  }
})

function messages(tree: object, prefix = ""): [key: string, text: string][] {
  return Object.entries(tree).flatMap(([name, value]) =>
    typeof value === "string" ? [[prefix + name, value]] : messages(value, `${prefix}${name}.`),
  )
}

/** The names in `{count, plural, …}` and `{name}`, but not words such as `{item}` inside a plural. */
function values(text: string): string[] {
  const names = new Set<string>()
  let depth = 0
  for (const [index, character] of [...text].entries()) {
    if (character === "}") depth--
    if (character !== "{") continue
    // Depth 1 is inside a plural, where braces hold text; the names are at even depths.
    if (depth % 2 === 0)
      names.add(
        text
          .slice(index + 1)
          .match(/^\s*\w+/)![0]
          .trim(),
      )
    depth++
  }
  return [...names].sort()
}
