// Fails when the docs no longer match the code: a feature folder without a page, a page missing from
// the index, a rule whose tests aren't the ones its page lists, or, in any document, a link to a
// file or section that doesn't exist. `--fix` writes the lists of tests. Whether the text is still
// true is for the reviewer to judge.
import { existsSync, globSync, readdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join, relative } from "node:path"
import { findRuleTests } from "./rule-tests.mjs"

const root = join(import.meta.dirname, "..")
const docsDir = join(root, "docs/features")
const featuresDir = join(root, "features")
const NOT_FEATURES = ["README.md", "_template.md"]
const DOCUMENTS = ["*.md", "docs/**/*.md", ".claude/skills/**/*.md"]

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
  ...globSync(DOCUMENTS, { cwd: root }).flatMap(brokenLinks),
  ...repeatedRules(),
  ...testsOfUnknownRules(),
  ...featurePages.flatMap(wrongTestSection),
]

if (problems.length > 0) {
  console.error(`The docs need attention:\n${problems.map((p) => `  - ${p}`).join("\n")}`)
  process.exit(1)
}
console.log("The docs match the code.")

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

function brokenLinks(document) {
  const text = readFileSync(join(root, document), "utf8")
  // [text](file#section); web links are not checked, nor are examples in code.
  const targets = [...text.replace(/^```[\s\S]*?^```/gm, "").matchAll(/\]\(([^)\s]+)\)/g)]
  return targets
    .map((match) => match[1])
    .filter((target) => !/^[a-z]+:/i.test(target) && !leadsSomewhere(document, target))
    .map((target) => `${document} links to ${target}, which doesn't exist.`)
}

function leadsSomewhere(document, target) {
  const [path, section] = decodeURI(target).split("#")
  const file = path ? join(root, dirname(document), path) : join(root, document)
  if (!existsSync(file)) return false
  return !section || !file.endsWith(".md") || sectionsOf(file).includes(section)
}

/** The names GitHub gives the headings of a document. */
function sectionsOf(file) {
  return [...readFileSync(file, "utf8").matchAll(/^#+ (.+)$/gm)].map(([, heading]) =>
    heading
      .toLowerCase()
      .replace(/[^\p{L}\p{N}_ -]/gu, "")
      .replaceAll(" ", "-"),
  )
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
