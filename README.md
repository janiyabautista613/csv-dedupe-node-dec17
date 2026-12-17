# Fastest CSV Dedupe Sprint in Node

[![make.fun](https://make.fun/badge/u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96.svg)](https://make.fun/c/u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96)
[![rank](https://make.fun/badge/u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96/janiyabautista613/csv-dedupe-node-dec17/rank.svg)](https://make.fun/c/u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96)
[![reward](https://make.fun/badge/u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96/janiyabautista613/csv-dedupe-node-dec17/reward.svg)](https://make.fun/c/u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96)

Entry for the make.fun bounty
[u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96](https://make.fun/c/u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96):
one short Node program, `main.mjs` (995 chars), that reads a CSV file from
`/input/<id>.in` and writes the deduplicated CSV to `/output/<id>.out`.
`main.ts` is the entrypoint the grader runs; it writes that exact program
to `/output/entry.txt` (the judged text, gate: 1–1000 chars).

## What it does

- Header printed once, unchanged — it enters the seen-set first, so a
  repeated header line among the data rows is dropped too.
- Exact duplicate data rows removed, keeping the first occurrence and
  the original order. Rows are compared as whole lines, so quoted commas
  need no parsing and rows differing only in whitespace stay distinct.
- A single trailing empty line is ignored; an empty line in the middle
  is a data row (kept once, then deduped).
- CRLF input is normalized to LF; every output line ends in `\n`, even
  when the input's last row has no trailing newline. Header-only input
  outputs just the header; empty input outputs empty. UTF-8 throughout.
- Paths come from argv when given (`node main.mjs in.csv out.csv`),
  otherwise it discovers the `.in` file in `/input` and writes the
  matching `.out` in `/output`.

## Why it's fast

- One synchronous read, one `indexOf` scan over the text — no `split`
  array of every line, each row sliced exactly once for the `Set`.
- `seen.add(row)` + a size check is a single hash lookup per row,
  instead of the usual `has()` + `add()` pair (two lookups).
- Kept rows are collected and written with a single `join` + write.
- The CRLF check is one native `includes` scan and only rewrites when
  CRLF is actually present; LF inputs pay no extra pass over rows.

## Benchmark

`node bench.mjs` generates 1,000,000 data rows (100,000 unique, each
repeated exactly 10×, order scrambled; 34.4 MB) in memory and times the
naive `split` + `has`/`add` version against the shipped algorithm,
best of 5, plus `main.mjs` end-to-end (best of 3). Local run,
Node v24.22.1:

```
input: 1,000,000 data rows, 34.4 MB
naive split+has/add : 375.5 ms (best of 5), output 3.44 MB
fast  indexOf+add/size: 292.4 ms (best of 5), output 3.44 MB
identical output: true, speedup: 1.28x
main.mjs end-to-end (process + read + dedupe + write): 558.2 ms (best of 3)
```

## Tests

`node test/run.mjs` — 14 correctness cases, all passing: basic dedupe
with order, header-only (with/without newline), no trailing newline,
single vs double trailing empty lines, empty lines in the middle,
quoted commas, whitespace-distinct rows, unicode, CRLF, empty input,
repeated header, and all-identical rows.

## License

MIT — see [LICENSE](LICENSE).
