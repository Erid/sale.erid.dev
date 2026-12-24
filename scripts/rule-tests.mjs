// Finds which tests prove which rule of docs/features/. A test names its rules at the end of its
// title, as in "a seller cancels a request (SALES-5)". A story names them in its comment, and
// counts only if it has a `play` function, because one that is just drawn proves nothing.
import { globSync, readFileSync } from "node:fs"

const RULES = String.raw`\(([A-Z]+-\d+(?:, [A-Z]+-\d+)*)\)`
const IN_TITLE = new RegExp(RULES + "[\"'`]", "g")
const IN_COMMENT = new RegExp(RULES, "g")

/** Every { rule, file } pair, with paths from the root of the repository. */
export function findRuleTests(root) {
  const files = (pattern) => globSync(pattern, { cwd: root }).sort()
  const read = (file) => readFileSync(`${root}/${file}`, "utf8")

  return [
    ...files("tests/e2e/**/*.spec.ts").flatMap((file) => cited(file, read(file), IN_TITLE)),
    ...files("{features,components,i18n,lib,messages}/**/*.test.ts").flatMap((file) =>
      cited(file, read(file), IN_TITLE),
    ),
    ...files("{features,components}/**/*.stories.tsx").flatMap((file) =>
      cited(file, commentsOfCheckingStories(read(file)), IN_COMMENT),
    ),
  ]
}

function cited(file, text, pattern) {
  const rules = [...text.matchAll(pattern)].flatMap((match) => match[1].split(", "))
  return [...new Set(rules)].map((rule) => ({ rule, file }))
}

function commentsOfCheckingStories(text) {
  const parts = text.split(/\n(?=\/\*\* |export )/)
  return parts
    .filter((part, index) => part.startsWith("/**") && /\bplay\b/.test(parts[index + 1] ?? ""))
    .join("\n")
}
