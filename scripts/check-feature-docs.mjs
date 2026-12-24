// Fails when docs/features/ no longer matches the code: a feature folder without a page, a page
// missing from the index, or a link to a file that doesn't exist. Whether the text is still true is
// for the reviewer to judge.
import { existsSync, readdirSync, readFileSync } from "node:fs"
import { dirname, join, relative } from "node:path"

const root = join(import.meta.dirname, "..")
const docsDir = join(root, "docs/features")
const featuresDir = join(root, "features")
const NOT_FEATURES = ["README.md", "_template.md"]

const pages = readdirSync(docsDir).filter((name) => name.endsWith(".md"))
const problems = [...foldersWithoutPage(), ...pagesOutsideIndex(), ...pages.flatMap(brokenLinks)]

if (problems.length > 0) {
  console.error(`Feature docs need attention:\n${problems.map((p) => `  - ${p}`).join("\n")}`)
  process.exit(1)
}
console.log("Feature docs match the code.")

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
  const index = readFileSync(join(docsDir, "README.md"), "utf8")
  return pages
    .filter((page) => !NOT_FEATURES.includes(page) && !index.includes(`(${page})`))
    .map((page) => `docs/features/${page} is not linked from docs/features/README.md.`)
}

function brokenLinks(page) {
  const file = join(docsDir, page)
  // [text](target), without the #section part; web links are not checked.
  const targets = [...readFileSync(file, "utf8").matchAll(/\]\(([^)#\s]+)[^)]*\)/g)].map(
    (m) => m[1],
  )
  return targets
    .filter((target) => !/^[a-z]+:/i.test(target))
    .map((target) => join(dirname(file), decodeURI(target)))
    .filter((path) => !existsSync(path))
    .map((path) => `docs/features/${page} links to ${relative(root, path)}, which doesn't exist.`)
}
