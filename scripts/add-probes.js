// inject entry log lines into lifted functions: node add-probes.js F_xxx F_yyy ...
const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const GEN = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen';
const names = process.argv.slice(2);
if (!names.length) process.exit(0);
const out = cp.execFileSync('rg', ['-n', '^void (' + names.join('|') + ')\\(CPU\\* __restrict c\\)', '-g', 'funcs_*.c', '.'], { cwd: GEN, encoding: 'latin1' });
const files = new Map();
for (const line of out.split(/\r?\n/)) {
  const m = /^\.\\(funcs_\d+\.c):(\d+):void (F_[0-9a-f]+)\(/.exec(line);
  if (!m) continue;
  if (!files.has(m[1])) files.set(m[1], []);
  files.get(m[1]).push([+m[2], m[3]]);
}
for (const [file, fns] of files) {
  const p = path.join(GEN, file);
  const lines = fs.readFileSync(p, 'latin1').split('\n');
  // process from bottom to top so line numbers stay valid
  fns.sort((a, b) => b[0] - a[0]);
  let changed = false;
  for (const [ln, name] of fns) {
    const i = ln - 1;
    if (lines.slice(i, i + 6).join('\n').includes('[probe] >' + name)) continue;
    // find the line with "uint8_t* const mem_ = MEM;" within the next 3 lines
    let j = i + 1;
    while (j < lines.length && j < i + 4 && !lines[j].includes('uint8_t* const mem_ = MEM;')) j++;
    if (j >= lines.length || !lines[j].includes('uint8_t* const mem_ = MEM;')) { console.log('no insertion point for', name, 'at', file, ln); continue; }
    lines.splice(j + 1, 0, `    host_log("[probe] >${name}");`);
    changed = true;
  }
  if (changed) {
    let txt = lines.join('\n');
    if (!txt.includes('void host_log(const char* fmt, ...);')) {
      txt = txt.replace(/^#include "rt.h"/m, '#include "rt.h"\nvoid host_log(const char* fmt, ...);');
    }
    fs.writeFileSync(p, txt, 'latin1');
    console.log('patched', file, fns.map(x => x[1]).join(' '));
  }
}
