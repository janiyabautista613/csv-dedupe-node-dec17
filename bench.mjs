// SPDX-License-Identifier: MIT
// Benchmark: naive split+has/add vs the shipped indexOf-scan + add/size.
// Generates 1,000,000 data rows (100,000 unique, each repeated ~10x,
// shuffled deterministically) in memory; nothing large is committed.
// Also times main.mjs end-to-end on the same data via temp files.
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const ROWS = 1_000_000, UNIQUE = 100_000;
const lines = ["id,name,city,amount"];
for (let i = 0; i < ROWS; i++) {
  const id = (i * 7919) % UNIQUE; // each unique row exactly 10x, order scrambled
  lines.push(`${id},customer-${id},city-${id % 500},${(id * 37) % 10000}`);
}
const text = lines.join("\n") + "\n";
console.log(`input: ${ROWS.toLocaleString()} data rows, ${(text.length / 1e6).toFixed(1)} MB`);

function naive(t) {
  const rows = t.split("\n");
  if (rows.at(-1) === "") rows.pop();
  const seen = new Set(), kept = [];
  for (const row of rows) {
    if (!seen.has(row)) { seen.add(row); kept.push(row); }
  }
  return kept.join("\n") + "\n";
}

function fast(t) { // mirrors main.mjs exactly (LF input, no trailing blank)
  const seen = new Set(), kept = [];
  for (let s = 0; s < t.length;) {
    let e = t.indexOf("\n", s); if (e === -1) e = t.length;
    const row = t.slice(s, e), size = seen.size;
    seen.add(row);
    if (seen.size !== size) kept.push(row);
    s = e + 1;
  }
  return kept.join("\n") + "\n";
}

function time(label, fn) {
  fn(text); // warmup
  let best = Infinity, out;
  for (let i = 0; i < 5; i++) {
    const t0 = performance.now();
    out = fn(text);
    best = Math.min(best, performance.now() - t0);
  }
  console.log(`${label}: ${best.toFixed(1)} ms (best of 5), output ${(out.length / 1e6).toFixed(2)} MB`);
  return { best, out };
}

const a = time("naive split+has/add ", naive);
const b = time("fast  indexOf+add/size", fast);
console.log(`identical output: ${a.out === b.out}, speedup: ${(a.best / b.best).toFixed(2)}x`);

const dir = mkdtempSync(join(tmpdir(), "csv-bench-"));
const inp = join(dir, "big.in"), outp = join(dir, "big.out");
writeFileSync(inp, text);
let best = Infinity;
for (let i = 0; i < 3; i++) {
  const t0 = performance.now();
  execFileSync(process.execPath, ["main.mjs", inp, outp], { cwd: new URL(".", import.meta.url) });
  best = Math.min(best, performance.now() - t0);
}
console.log(`main.mjs end-to-end (process + read + dedupe + write): ${best.toFixed(1)} ms (best of 3)`);
