const fs = require('fs');
const gen = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/';
const [file, ...fns] = process.argv.slice(2);
const lines = fs.readFileSync(gen + file, 'latin1').split('\n');
function dump(fn, from, to) {
  let start = -1;
  for (let i = from; i < to; i++) if (new RegExp('^void ' + fn + '\\(CPU\\* __restrict c\\) \\{').test(lines[i])) { start = i; break; }
  if (start < 0) { console.log('not found', fn); return; }
  let end = start + 1;
  while (end < lines.length && !/^void F_[0-9a-f]+\(CPU\* __restrict c\) \{/.test(lines[end])) end++;
  console.log('=== ' + fn + ' lines ' + (start + 1) + '-' + end);
  let args = {};
  for (let i = start + 1; i < end; i++) {
    const L = lines[i];
    let m, r;
    const ra = /R\((\d+)\) = (0x[0-9a-f]+ull|[^;]{1,80});/g;
    while ((r = ra.exec(L))) args[r[1]] = r[2].slice(0, 60);
    if ((m = /F_[0-9a-f]+\(c\)/.exec(L))) {
      const call = m[0].replace('(c)', '');
      if (call !== fn) console.log('  L' + (i + 1) + ' call ' + call + '  ' + ['1', '2', '8', '9'].map(k => 'r' + k + '=' + (args[k] || '?')).join(' '));
      args = {};
    }
    if (/host_log\("\[AUDIOPROBE\]/.test(L)) args = {};
  }
}
for (const fn of fns) dump(fn, 0, lines.length);
