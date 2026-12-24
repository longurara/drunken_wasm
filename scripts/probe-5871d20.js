const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/funcs_0638.c';
let L = fs.readFileSync(p, 'latin1').split('\n');
if (!L.slice(0, 6).join('\n').includes('static uint64_t g_d20_out')) {
  for (let i = 0; i < 8; i++) if (L[i].includes('void host_log(const char* fmt, ...);')) { L.splice(i + 1, 0, 'static uint64_t g_d20_out;'); break; }
}
for (let i = 0; i < L.length; i++) {
  if (L[i].trim() === 'host_log("[probe] >F_5871d20");' && !L[i + 1].includes('F_5871d20 args')) {
    L[i] = '    g_d20_out = R(2);';
    L.splice(i + 1, 0, '    host_log("[probe] F_5871d20 args: this=%llx r2=%llx r8=%llx r9=%llx r9_178=%d r9_17c=%d r9_180=%d", (unsigned long long)R(1), (unsigned long long)R(2), (unsigned long long)R(8), (unsigned long long)R(9), (int)LD32(R(9)+0x178ull), (int)LD32(R(9)+0x17cull), (int)LD32(R(9)+0x180ull));');
    break;
  }
}
let s = L.findIndex(l => l.startsWith('void F_5871d20(CPU* __restrict c) {'));
let e = s + 1;
while (e < L.length && !/^void F_|^static /.test(L[e])) e++;
for (let i = s; i < e; i++) {
  const t = L[i].trim();
  if (t === 'L_5871d67:' && !L[i + 1].includes('empty branch')) {
    L.splice(i + 1, 0, '    host_log("[probe] F_5871d20: EMPTY branch (r9_178 invalid) kind=%d", (int)LD32(R(9)+0x178ull));');
    e++;
  }
  if (t === 'L_5871d75:' && !L[i + 1].includes('proceed')) {
    L.splice(i + 1, 0, '    host_log("[probe] F_5871d20: proceed path");');
    e++;
  }
  if (t === 'L_58721af:' && !L[i + 1].includes('result')) {
    L.splice(i + 1, 0, '    host_log("[probe] F_5871d20: result out0=%llx out8=%llx", (unsigned long long)(g_d20_out ? LD64(g_d20_out) : 0), (unsigned long long)(g_d20_out ? LD64(g_d20_out + 8) : 0));');
    e++;
  }
}
fs.writeFileSync(p, L.join('\n'), 'latin1');
console.log('patched F_5871d20');
