#!/usr/bin/env node
// Refreshes public/screens from the firmware's host simulators.
// Usage: npm run screens -- --embermesh <embermesh dev checkout> --tdeck <feat/tdeck-ui checkout>
// Needs a Rust toolchain (with the x86_64-unknown-linux-gnu target). The simulators render every
// screen into a temporary directory; only the screens listed in scripts/lib/screens.mjs are copied.
// If `oxipng` is on PATH the copies are then optimised losslessly.
import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { copySelected, planCopies, renderCommands } from "./lib/screens.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/**
 * @param {string[]} argv
 * @returns {{ embermesh: string, tdeck: string }}
 */
export function parseCli(argv) {
  const { values } = parseArgs({
    args: argv,
    options: { embermesh: { type: "string" }, tdeck: { type: "string" } },
  });
  if (!values.embermesh || !values.tdeck) {
    throw new Error(
      "usage: npm run screens -- --embermesh <embermesh-dev-checkout> --tdeck <tdeck-ui-checkout>",
    );
  }
  return { embermesh: path.resolve(values.embermesh), tdeck: path.resolve(values.tdeck) };
}

async function main() {
  const checkouts = parseCli(process.argv.slice(2));
  const tmp = await mkdtemp(path.join(os.tmpdir(), "em-screens-"));
  try {
    const dirs = {
      t1: path.join(tmp, "t1"),
      techo: path.join(tmp, "techo"),
      tdeck: path.join(tmp, "tdeck"),
    };
    for (const dir of Object.values(dirs)) await mkdir(dir, { recursive: true });
    for (const c of renderCommands(checkouts, dirs)) {
      console.log(`rendering ${c.device}: ${c.command} ${c.args.join(" ")}`);
      const r = spawnSync(c.command, c.args, { cwd: c.cwd, stdio: "inherit" });
      if (r.status !== 0) {
        const why = r.error ?? (r.signal ? `killed by ${r.signal}` : `exit ${String(r.status)}`);
        throw new Error(`${c.device} simulator failed (${String(why)})`);
      }
    }
    const out = path.join(root, "public", "screens");
    const plan = planCopies(dirs, out);
    await copySelected(plan);
    console.log(`copied ${String(plan.length)} screens to ${out}`);
    const opt = spawnSync("oxipng", ["-o", "4", "--strip", "safe", ...plan.map((p) => p.to)], {
      stdio: "inherit",
    });
    if (opt.error) console.warn("oxipng not found: screens copied without optimising");
    else if (opt.status !== 0) {
      console.warn(
        `oxipng did not finish (${opt.signal ?? `exit ${String(opt.status)}`}): screens may be unoptimised`,
      );
    }
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
}

// Only run when invoked as a script, so the tests can import parseCli.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((/** @type {unknown} */ e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  });
}
