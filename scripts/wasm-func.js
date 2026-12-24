// Inspect a wasm module's code section: per-function sizes & locals; locate a file offset.
// usage: node wasm-func.js <game.wasm> [targetOffset] [topN]
const fs = require('fs');
const file = process.argv[2];
const target = process.argv[3] ? Number(process.argv[3]) : -1;
const topN = process.argv[4] ? Number(process.argv[4]) : 10;
const fd = fs.openSync(file, 'r');
const size = fs.fstatSync(fd).size;
const buf = Buffer.allocUnsafe(1 << 20);
function readAt(pos, len) {
  const b = Buffer.allocUnsafe(len);
  fs.readSync(fd, b, 0, len, pos);
  return b;
}
function leb(b, o) {
  let r = 0n, s = 0n;
  for (;;) { const x = b[o++]; r |= BigInt(x & 0x7f) << s; if (!(x & 0x80)) break; s += 7n; }
  return [Number(r), o];
}
// section scan: read header bytes incrementally
function readU32At(pos) { // returns [value, nextPos]
  const b = readAt(pos, 10);
  let r = 0, s = 0, o = 0;
  for (;;) { const x = b[o++]; r |= (x & 0x7f) << s; if (!(x & 0x80)) break; s += 7; if (s > 35) throw new Error('leb'); }
  return [r >>> 0, pos + o];
}
let pos = 8;
const secs = {};
while (pos < size) {
  const id = readAt(pos, 1)[0];
  const [sz, p] = readU32At(pos + 1);
  secs[id] = secs[id] ? secs[id] : [];
  secs[id].push({ bodyStart: p, size: sz, end: p + sz });
  pos = p + sz;
}
console.log('file size', size, 'sections:', Object.entries(secs).map(([k, v]) => `${k}:${v.map(s => s.size).join('+')}@${v[0].bodyStart}`).join(' '));
function parseVecSection(id, name) {
  if (!secs[id]) return [];
  const s = secs[id][0];
  let p = s.bodyStart;
  let n; [n, p] = readU32At(p);
  return { n, start: p };
}
// imports: count imported funcs
let importedFuncs = 0, importedTotal = 0;
if (secs[2] && process.env.WASM_INSPECT_IMPORTS !== '0') { try {
  const s = secs[2][0];
  let p = s.bodyStart;
  let n; [n, p] = readU32At(p);
  importedTotal = n;
  for (let i = 0; i < n; i++) {
    // module name, field name
    for (let k = 0; k < 2; k++) { let l; [l, p] = readU32At(p); p += l; }
    const kind = readAt(p, 1)[0]; p++;
    if (kind === 0) { let t; [t, p] = readU32At(p); importedFuncs++; }
    else if (kind === 1) { p += 1; const fl = readAt(p, 1)[0]; let q; [q, p] = readU32At(p + 1); p = q; if (fl & 1) { let q2; [q2, p] = readU32At(p); } }
    else if (kind === 2) { const fl = readAt(p, 1)[0]; let q; [q, p] = readU32At(p + 1); p = q; if (fl & 1) { let q2; [q2, p] = readU32At(p); } }
    else if (kind === 3) { p += 2; }
    else if (kind === 4) { let q; [q, p] = readU32At(p); p = q; }
    else throw new Error('import kind ' + kind);
  }
} catch (e) { importedFuncs = 0; importedTotal = 0; } }
console.log('imports:', importedTotal, 'imported funcs:', importedFuncs);
if (!secs[10]) { console.log('no code section'); process.exit(0); }
const cs = secs[10][0];
let p = cs.bodyStart;
let nfuncs; [nfuncs, p] = readU32At(p);
console.log('defined functions:', nfuncs, 'code start', p, 'end', cs.end);
// name section
let funcNames = null;
if (secs[0]) {
  for (const s of secs[0]) {
    const nmLen = readAt(s.bodyStart, 1)[0];
    const nm = readAt(s.bodyStart + 1, nmLen).toString();
    if (nm === 'name' && s.size > 100) {
      // parse subsections; id 1 = function names
      let q = s.bodyStart + 1 + nmLen;
      while (q < s.end) {
        const sid = readAt(q, 1)[0];
        let ssz; [ssz, q] = readU32At(q + 1);
        const send = q + ssz;
        if (sid === 1) {
          let r = q; let cnt; [cnt, r] = readU32At(r);
          funcNames = new Map();
          for (let i = 0; i < cnt; i++) {
            let idx; [idx, r] = readU32At(r);
            let l; [l, r] = readU32At(r);
            funcNames.set(idx, readAt(r, l).toString());
            r += l;
          }
          console.log('name subsection: ', cnt, 'function names');
        }
        q = send;
      }
    }
  }
}
// iterate bodies
const fns = [];
let found = null;
let maxLocals = 0;
let over = [];
for (let i = 0; i < nfuncs; i++) {
  let bsz; [bsz, p] = readU32At(p);
  const bstart = p, bend = p + bsz;
  let q = p;
  let nb; [nb, q] = readU32At(q);
  let total = 0;
  for (let k = 0; k < nb; k++) {
    let cnt; [cnt, q] = readU32At(q); q++;
    total += cnt;
  }
  const info = { i, idx: importedFuncs + i, bstart, bend, locals: total, groups: nb };
  fns.push(info);
  if (total > maxLocals) maxLocals = total;
  if (total > (Number(process.env.WASM_LOCALS_OVER) || 30000)) over.push(info);
  if (target >= 0 && target >= bstart && target < bend) found = info;
  p = bend;
}
console.log('max locals:', maxLocals, 'functions with >30000 locals:', over.length);
over.sort((a, b) => b.locals - a.locals);
for (const o of over.slice(0, 20)) {
  console.log(`  func#${o.i} (idx ${o.idx}) locals=${o.locals} groups=${o.groups} body=[${o.bstart},${o.bend}) size=${o.bend - o.bstart}${funcNames && funcNames.get(o.idx) ? ' name=' + funcNames.get(o.idx) : ''}`);
}
if (found) {
  console.log('TARGET', target, 'is in func#', found.i, 'idx', found.idx, 'locals', found.locals, 'body', found.bstart, '-', found.bend, 'size', found.bend - found.bstart, funcNames && funcNames.get(found.idx) ? 'name=' + funcNames.get(found.idx) : '');
} else if (target >= 0) {
  console.log('TARGET', target, 'not inside any function body');
}
// top largest bodies
fns.sort((a, b) => (b.bend - b.bstart) - (a.bend - a.bstart));
console.log('largest bodies:');
for (const o of fns.slice(0, topN)) console.log(`  func#${o.i} idx ${o.idx} size=${o.bend - o.bstart} locals=${o.locals}${funcNames && funcNames.get(o.idx) ? ' name=' + funcNames.get(o.idx) : ''}`);
