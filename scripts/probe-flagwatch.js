const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/funcs_0637.c';
let L = fs.readFileSync(p, 'latin1').split('\n');
let s = L.findIndex(l => l.startsWith('void F_5846bd0(CPU* __restrict c) {'));
let e = s + 1;
while (e < L.length && !/^void F_|^static /.test(L[e])) e++;
const sites = [];
for (let i = s; i < e; i++) {
  const l = L[i];
  if (/F_[0-9a-f]+\(c\);/.test(l) || /rt_call_ic\(c,/.test(l) || /ic_\.f\(c\)/.test(l)) sites.push(i);
}
for (let k = sites.length - 1; k >= 0; k--) {
  const i = sites[k];
  const check = `    if (g_p4 && (int)LD8(g_p4) != 1) { static int said_; if (said_ < 3) { said_++; host_log("[probe] flag changed to %d right after call at original line ${i + 1}", (int)LD8(g_p4)); } }`;
  L.splice(i + 1, 0, check);
}
fs.writeFileSync(p, L.join('\n'), 'latin1');
console.log('inserted', sites.length, 'flag checks');
