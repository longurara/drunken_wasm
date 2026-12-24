const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/funcs_0637.c';
let L = fs.readFileSync(p, 'latin1').split('\n');
if (!L.slice(0, 6).join('\n').includes('static uint64_t g_p4;')) {
  // insert right after the host_log declaration
  for (let i = 0; i < 10; i++) if (L[i].includes('void host_log(const char* fmt, ...);')) { L.splice(i + 1, 0, 'static uint64_t g_p4;'); break; }
}
let start = L.findIndex(l => l.startsWith('void F_5846bd0(CPU* __restrict c) {'));
// set g_p4 at entry probe
for (let i = start; i < start + 6; i++) {
  if (L[i].includes('F_5846bd0 enter')) { L.splice(i, 0, '    g_p4 = R(9);'); break; }
}
start = L.findIndex(l => l.startsWith('void F_5846bd0(CPU* __restrict c) {'));
let end = start + 1;
while (end < L.length && !/^void F_|^static /.test(L[end])) end++;
const labels = ['L_5846cbb:', 'L_5846fa0:', 'L_5846fb0:', 'L_5847131:', 'L_5847312:', 'L_584749f:', 'L_5847eb3:'];
for (let i = start; i < end; i++) {
  const t = L[i].trim();
  if (labels.includes(t)) {
    if ((L[i + 1] || '').includes('g_p4 probe')) continue;
    L.splice(i + 1, 0, `    host_log("[probe] g_p4 probe at ${t} p4=%llx b0=%d b50=%d", (unsigned long long)g_p4, (int)LD8(g_p4), (int)LD8(g_p4+0x50ull));`);
  }
}
fs.writeFileSync(p, L.join('\n'), 'latin1');
console.log('done');
