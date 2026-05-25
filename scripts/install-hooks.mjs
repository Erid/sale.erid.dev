#!/usr/bin/env node
/**
 * Installs local git hooks from scripts/hooks/ into .git/hooks/.
 * Runs automatically via `pnpm prepare` (npm lifecycle).
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const hooksSource = path.join(__dirname, "hooks");
const hooksTarget = path.join(repoRoot, ".git", "hooks");

if (!fs.existsSync(path.join(repoRoot, ".git"))) {
  // Not a git repo (e.g. CI install without .git) — skip silently.
  process.exit(0);
}

for (const file of fs.readdirSync(hooksSource)) {
  const src = path.join(hooksSource, file);
  const dest = path.join(hooksTarget, file);
  fs.copyFileSync(src, dest);
  fs.chmodSync(dest, 0o755);
  console.log(`  installed git hook: ${file}`);
}
