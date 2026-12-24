const fs = require('fs');
const gen = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/';
const meta = fs.readFileSync(gen + 'meta.c', 'utf8');
const re = /\{(0x[0-9a-f]+)ull,\s*(F_[0-9a-f]+)\}/g; let m; const want = new Set();
while ((m = re.exec(meta))) { const a = Number(m[1]); if (a >= 0x484c000 && a <= 0x4859000) want.add(m[2]); }
console.log('want fns', want.size);
const files = fs.readdirSync(gen).filter(f => /^funcs_.*\.c$/.test(f));
let total = 0;
for (const f of files) {
  let s = fs.readFileSync(gen + f, 'latin1');
  const defs = [...s.matchAll(/^void (F_[0-9a-f]+)\(CPU\* __restrict c\) \{/gm)].map(x => x[1]).filter(fn => want.has(fn));
  if (!defs.length) continue;
  const L = s.split('\n');
  const has = {}; let cur = null;
  for (const line of L) { const fm = /^void (F_[0-9a-f]+)\(CPU\* __restrict c\) \{/.exec(line); if (fm) cur = fm[1]; if (cur && /ALLFUN/.test(line)) has[cur] = 1; }
  let out = []; cur = null; let n = 0;
  for (const line of L) {
    const fm = /^void (F_[0-9a-f]+)\(CPU\* __restrict c\) \{/.exec(line); if (fm) cur = fm[1];
    out.push(line);
    if (cur && want.has(cur) && !has[cur] && /^L_[0-9a-f]+:\s*$/.test(line)) {
      out.push('    { static int pc_; if (pc_++ < 2) host_log("[ALLFUN] ' + cur + ' t=%u", sched_current_id()); }');
      n++; has[cur] = 1; cur = null; total++;
    }
  }
  if (n) { fs.writeFileSync(gen + f, out.join('\n'), 'latin1'); console.log(f, 'probed', n); }
}
console.log('total probed', total);
