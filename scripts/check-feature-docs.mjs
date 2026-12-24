// Fails when docs/features/ no longer matches the code: a feature folder without a page, a page
// missing from the index, a link to a file that doesn't exist, or a rule whose tests aren't the
// ones its page lists. `--fix` writes those lists. Whether the text is still true is for the
// reviewer to judge.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join, relative } from "node:path"
import { findRuleTests } from "./rule-tests.mjs"

const root = join(import.meta.dirname, "..")
const docsDir = join(root, "docs/features")
const featuresDir = join(root, "features")
const NOT_FEATURES = ["README.md", "_template.md"]

const pages = readdirSync(docsDir).filter((name) => name.endsWith(".md"))
const featurePages = pages.filter((page) => !NOT_FEATURES.includes(page))
const rules = featurePages.flatMap(rulesOf)
const ruleTests = findRuleTests(root)

if (process.argv.includes("--fix")) {
  featurePages.forEach(writeTestTable)
  process.exit()
}

const problems = [
  ...foldersWithoutPage(),
  ...pagesOutsideIndex(),
  ...pages.flatMap(brokenLinks),
  ...repeatedRules(),
  ...testsOfUnknownRules(),
  ...featurePages.flatMap(wrongTestSection),
]

if (problems.length > 0) {
  console.error(`Feature docs need attention:\n${problems.map((p) => `  - ${p}`).join("\n")}`)
  process.exit(1)
}
console.log("Feature docs match the code.")

/** The rules a page defines. One that was dropped stays on the page, as "Removed". */
function rulesOf(page) {
  return [...read(page).matchAll(/^- \*\*([A-Z]+-\d+)\*\* (Removed\b)?/gm)].map(
    ([, rule, removed]) => ({ rule, page, removed: Boolean(removed) }),
  )
}

/** Replaces the table at the start of the page's Tests section. */
function writeTestTable(page) {
  const text = read(page)
  const fixed = text.replace(/^## Tests\n\n(\|.*\n)*\n?/m, () => `## Tests\n\n${testTable(page)}\n`)
  if (withoutPadding(fixed) !== withoutPadding(text)) writeFileSync(join(docsDir, page), fixed)
}

function testTable(page) {
  const rows = rules
    .filter((entry) => entry.page === page && !entry.removed)
    .map(({ rule }) => `| ${rule} | ${testsOf(rule).map(link).join(", ") || "None"} |\n`)
  return `| Rule | Tests |\n| --- | --- |\n${rows.join("")}`
}

function testsOf(rule) {
  return ruleTests.filter((test) => test.rule === rule).map((test) => test.file)
}

function link(file) {
  return `[${file.split("/").pop()}](${relative(docsDir, join(root, file))})`
}

/** Prettier aligns the columns of a table, which changes nothing in what it says. */
function withoutPadding(text) {
  return text.replace(/^\|.*$/gm, (row) => row.replace(/ +/g, " ").replace(/-{3,}/g, "---"))
}

function read(page) {
  return readFileSync(join(docsDir, page), "utf8")
}

function foldersWithoutPage() {
  if (!existsSync(featuresDir)) return []
  return readdirSync(featuresDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !pages.includes(`${entry.name}.md`))
    .map(
      ({ name }) =>
        `features/${name}/ has no page. Create docs/features/${name}.md from _template.md.`,
    )
}

function pagesOutsideIndex() {
  const index = read("README.md")
  return featurePages
    .filter((page) => !index.includes(`(${page})`))
    .map((page) => `docs/features/${page} is not linked from docs/features/README.md.`)
}

function brokenLinks(page) {
  // [text](target), without the #section part; web links are not checked.
  const targets = [...read(page).matchAll(/\]\(([^)#\s]+)[^)]*\)/g)].map((m) => m[1])
  return targets
    .filter((target) => !/^[a-z]+:/i.test(target))
    .map((target) => join(dirname(join(docsDir, page)), decodeURI(target)))
    .filter((path) => !existsSync(path))
    .map((path) => `docs/features/${page} links to ${relative(root, path)}, which doesn't exist.`)
}

function repeatedRules() {
  return rules
    .filter(({ rule }, index) => rules.findIndex((other) => other.rule === rule) < index)
    .map(({ rule, page }) => `docs/features/${page} uses the number ${rule} a second time.`)
}

function testsOfUnknownRules() {
  return ruleTests
    .filter((test) => !rules.some(({ rule, removed }) => rule === test.rule && !removed))
    .map(({ rule, file }) => `${file} names ${rule}, which is not a current rule.`)
}

function wrongTestSection(page) {
  const section =
    withoutPadding(read(page)).match(/^## Tests\n[\s\S]*?(?=^## |(?![\s\S]))/m)?.[0] ?? ""
  const notCovered = [...section.matchAll(/^- ([A-Z]+-\d+):/gm)].map((match) => match[1])
  const current = rules.filter((entry) => entry.page === page && !entry.removed)

  return [
    ...(section.startsWith(`## Tests\n\n${testTable(page)}\n`)
      ? []
      : [`docs/features/${page} lists other tests than the code has. Run \`pnpm fix\`.`]),
    ...current
      .filter(({ rule }) => testsOf(rule).length === 0 && !notCovered.includes(rule))
      .map(
        ({ rule }) =>
          `${rule} has no test. Name it in one, or list it as not covered in docs/features/${page}.`,
      ),
    ...notCovered
      .filter((rule) => !current.some((entry) => entry.rule === rule))
      .map((rule) => `docs/features/${page} lists ${rule} as not covered, but has no such rule.`),
  ]
}
