// Fastest nested JSON flattener to dotted CSV.
// Reads the only file in MAKEFUN_INPUT_DIR (fallback /input), writes the
// same basename with a .out extension into MAKEFUN_OUTPUT_DIR (fallback
// /output). Node 22 standard library only; plain JavaScript syntax.
//
// Approach (chosen by benchmarking against a Map-per-row reference, a
// null-prototype dense-index variant and a two-pass variant on the
// practice example plus synthetic wide-sparse / deep / arrays / text /
// dense inputs): one JSON.parse, one recursive walk per row. Column
// paths are interned in a tree keyed by single keys, so a repeated path
// costs one short-key lookup per level instead of building and hashing
// the whole dotted name; the dotted name is built once per distinct
// path, and a null-prototype map from name to column index makes a
// dotted key ({"a.b":1}) share its column with the nested path
// ({"a":{"b":2}}), and keeps __proto__/constructor keys safe. Non-empty
// cells are stored in one flat [columnIndex, text] pairs array with row
// offsets, already CSV-quoted. After all rows, column names are sorted
// with the default string order, each column gets its output position,
// and rows are rendered by scattering into a reused dense array, or —
// for wide sparse tables — by insertion-sorting each row's pairs by
// position and emitting comma runs across the empty gaps.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const file = readdirSync(inDir)[0];
const data = JSON.parse(readFileSync(join(inDir, file), 'utf8'));

// Quote exactly when the field holds a comma, double quote, LF or CR.
const NEED_QUOTE = /[",\n\r]/;
function quote(s) {
  return NEED_QUOTE.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
}

const colIdx = Object.create(null);
const names = [];
const pairs = [];
const starts = new Array(data.length + 1);
const root = { name: '', idx: -1, kids: Object.create(null) };

function walk(obj, node) {
  const kids = node.kids;
  for (const k in obj) {
    const v = obj[k];
    let child = kids[k];
    if (child === undefined) {
      child = {
        name: node.name ? node.name + '.' + k : k,
        idx: -1,
        kids: Object.create(null),
      };
      kids[k] = child;
    }
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      walk(v, child);
      continue;
    }
    let idx = child.idx;
    if (idx < 0) {
      idx = colIdx[child.name];
      if (idx === undefined) {
        idx = names.length;
        colIdx[child.name] = idx;
        names.push(child.name);
      }
      child.idx = idx;
    }
    // null and empty string are empty cells: the column is named above,
    // but there is nothing to render, so store no pair.
    if (v === null || v === '') continue;
    pairs.push(idx,
      typeof v === 'string' ? quote(v)
      : Array.isArray(v) ? quote(JSON.stringify(v))
      : String(v)); // number, true, false: String() matches JSON.stringify
  }
}

for (let r = 0; r < data.length; r++) {
  starts[r] = pairs.length;
  walk(data[r], root);
}
starts[data.length] = pairs.length;

const sorted = names.slice().sort();
const n = sorted.length;
const pos = new Int32Array(n);
for (let i = 0; i < n; i++) pos[colIdx[sorted[i]]] = i;

const parts = [];
const head = new Array(n);
for (let i = 0; i < n; i++) head[i] = quote(sorted[i]);
parts.push(head.join(','), '\n');

const avgCells = data.length ? pairs.length / 2 / data.length : 0;
if (n > 64 && avgCells * 4 < n) {
  // Wide sparse: insertion-sort each row's pairs by output position
  // (rows hold few cells) and emit comma runs across the empty gaps.
  for (let r = 0; r < data.length; r++) {
    const s = starts[r];
    const e = starts[r + 1];
    for (let i = s + 2; i < e; i += 2) {
      const idx = pairs[i];
      const text = pairs[i + 1];
      const pi = pos[idx];
      let j = i - 2;
      while (j >= s && pos[pairs[j]] > pi) {
        pairs[j + 2] = pairs[j];
        pairs[j + 3] = pairs[j + 1];
        j -= 2;
      }
      pairs[j + 2] = idx;
      pairs[j + 3] = text;
    }
    let cur = 0;
    for (let i = s; i < e; i += 2) {
      const c = pos[pairs[i]];
      if (c > cur) parts.push(','.repeat(c - cur));
      parts.push(pairs[i + 1], ',');
      cur = c + 1;
    }
    if (n > cur) parts.push(','.repeat(n - cur - 1));
    else if (e > s) parts.pop(); // drop the separator after the last cell
    parts.push('\n');
  }
} else {
  // Dense: scatter into a reused array and join, then clear only the
  // slots this row filled.
  const dense = new Array(n).fill('');
  for (let r = 0; r < data.length; r++) {
    const s = starts[r];
    const e = starts[r + 1];
    for (let i = s; i < e; i += 2) dense[pos[pairs[i]]] = pairs[i + 1];
    parts.push(dense.join(','), '\n');
    for (let i = s; i < e; i += 2) dense[pos[pairs[i]]] = '';
  }
}

const outName = file.replace(/\.[^.]*$/, '') + '.out';
writeFileSync(join(outDir, outName), parts.join(''));
