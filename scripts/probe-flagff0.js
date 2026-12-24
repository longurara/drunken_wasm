const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/funcs_0637.c';
let L = fs.readFileSync(p, 'latin1').split('\n');
let s = L.findIndex(l => l.startsWith('void F_5834ff0(CPU* __restrict c) {'));
let e = s + 1;
while (e < L.length && !/^void F_|^static /.test(L[e])) e++;
const sites = [];
for (let i = s; i < e; i++) {
  const l = L[i];
  if (/F_[0-9a-f]+\(c\);/.test(l) || /rt_call_ic\(c,/.test(l) || /ic_\.f\(c\)/.test(l)) sites.push(i);
}
for (let k = sites.length - 1; k >= 0; k--) {
  const i = sites[k];
  const check = `    if (g_p4 && (int)LD8(g_p4) != 1 && !g_said_ff0) { g_said_ff0 = 1; host_log("[probe] F_5834ff0 cleared flag after call at line ${i + 1}: next=%s", "${(L[i + 1] || '').trim().replace(/"/g, "'").slice(0, 60)}"); }`;
  L.splice(i + 1, 0, check);
}
// entry / exit probes
for (let i = s; i < s + 20; i++) {
  if (L[i].includes('L_5834ff0:')) {
    L.splice(i + 1, 0, '    host_log("[probe] F_5834ff0 enter p4=%llx b0=%d", (unsigned long long)g_p4, (int)LD8(g_p4));');
    break;
  }
}
// global flag var
for (let i = 0; i < 12; i++) if (L[i].includes('static uint64_t g_p4;')) { L.splice(i + 1, 0, 'static int g_said_ff0;'); break; }
fs.writeFileSync(p, L.join('\n'), 'latin1');
console.log('inserted', sites.length, 'checks into F_5834ff0');
