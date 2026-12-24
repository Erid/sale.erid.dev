// Gets a fresh clone ready for `pnpm dev`. Safe to run again: it never erases anything.
import { execFileSync } from "node:child_process"

if (Number(process.versions.node.split(".")[0]) < 24) {
  stop(`Node 24 or newer is needed; this is ${process.version}.`)
}
try {
  execFileSync("docker", ["info"], { stdio: "ignore" })
} catch {
  stop("Docker isn't running. Start Docker Desktop or OrbStack, then run this again.")
}

run("Local Supabase and its migrations", "pnpm", ["db:migrate"])
run("Demo data and a seller account", "pnpm", ["db:seed", "--keep"])
run("Browser for the tests", "pnpm", ["exec", "playwright", "install", "--only-shell", "chromium"])
console.log("\nReady. Run pnpm dev and open http://127.0.0.1:3000")

function run(step: string, command: string, args: string[]) {
  console.log(`\n${step}`)
  try {
    execFileSync(command, args, { stdio: "inherit" })
  } catch {
    stop(`That step failed: ${command} ${args.join(" ")}`)
  }
}

function stop(message: string): never {
  console.error(message)
  process.exit(1)
}
