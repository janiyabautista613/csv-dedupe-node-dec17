// SPDX-License-Identifier: MIT
// Correctness tests: run main.mjs on temp files via argv paths.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";

const dir = mkdtempSync(join(tmpdir(), "csv-dedupe-"));
const inp = join(dir, "in.csv");
const outp = join(dir, "out.csv");
let n = 0;
function check(name, input, expected) {
  writeFileSync(inp, input, "utf8");
  execFileSync(process.execPath, ["main.mjs", inp, outp], { cwd: new URL("..", import.meta.url) });
  assert.equal(readFileSync(outp, "utf8"), expected, name);
  console.log(`ok ${++n} - ${name}`);
}

check("basic dupes, first occurrence, order", "id,name\n1,ana\n2,bo\n1,ana\n3,cy\n2,bo\n", "id,name\n1,ana\n2,bo\n3,cy\n");
check("header only with newline", "id,name\n", "id,name\n");
check("header only, no trailing newline", "id,name", "id,name\n");
check("no trailing newline on last row", "h\na\nb\na", "h\na\nb\n");
check("single trailing empty line ignored", "h\na\nb\n\n", "h\na\nb\n");
check("two trailing empty lines: one kept as data", "h\na\n\n\n", "h\na\n\n");
check("empty line in middle is a data row, deduped", "h\na\n\nb\n\na\n", "h\na\n\nb\n");
check("quoted commas compare as whole lines", 'h\n"a,b",1\n"a,b",1\n"a,b",2\n', 'h\n"a,b",1\n"a,b",2\n');
check("whitespace differences are distinct rows", "h\na \na\na \n", "h\na \na\n");
check("unicode rows", " pangalan\nJosé,₱100\nJosé,₱100\nAna,₱50\n", " pangalan\nJosé,₱100\nAna,₱50\n");
check("CRLF input normalized to LF, deduped", "h\r\na\r\nb\r\na\r\n", "h\na\nb\n");
check("empty input stays empty", "", "");
check("repeated header line among data is dropped (header once)", "id,name\n1,ana\nid,name\n2,bo\n", "id,name\n1,ana\n2,bo\n");
check("all rows identical", "h\nx\nx\nx\n", "h\nx\n");
console.log(`\n${n}/${n} tests passed`);
