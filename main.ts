// SPDX-License-Identifier: MIT
// Entry program for make.fun "Fastest CSV Dedupe Sprint in Node".
// Writes the judged main.mjs program (kept identical to ./main.mjs,
// 995 chars, inside the 1-1000 gate) to /output/entry.txt.
import { mkdirSync, writeFileSync } from "node:fs";

const ENTRY = `// SPDX-License-Identifier: MIT
// CSV dedupe: header once, first occurrence + order kept.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
let [src, dst] = process.argv.slice(2); // else /input/<id>.in -> /output/<id>.out
if (!src) {
  const n = readdirSync("/input").find((f) => f.endsWith(".in"));
  src = \`/input/\${n}\`; dst = \`/output/\${n.slice(0, -3)}.out\`;
}
let text = readFileSync(src, "utf8");
if (text.includes("\\r\\n")) text = text.replaceAll("\\r\\n", "\\n");
if (text.endsWith("\\n\\n")) text = text.slice(0, -1); // trailing empty line
const seen = new Set(), kept = [];
// indexOf scan, no split array; add+size = 1 lookup, not has+add.
for (let s = 0; s < text.length;) {
  let e = text.indexOf("\\n", s); if (e === -1) e = text.length;
  const row = text.slice(s, e), size = seen.size;
  seen.add(row); // header first: repeated header drops too
  if (seen.size !== size) kept.push(row);
  s = e + 1;
}
writeFileSync(dst, kept.length ? kept.join("\\n") + "\\n" : "");
`;

if (ENTRY.length < 1 || ENTRY.length > 1000) {
  throw new Error(`entry is ${ENTRY.length} chars; gate allows 1-1000`);
}
mkdirSync("/output", { recursive: true });
writeFileSync("/output/entry.txt", ENTRY, "utf8");
