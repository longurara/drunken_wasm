const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/funcs_0638.c';
let L = fs.readFileSync(p, 'latin1').split('\n');
let s = L.findIndex(l => l.startsWith('void F_5871b80(CPU* __restrict c) {'));
let e = s + 1;
while (e < L.length && !/^void F_|^static /.test(L[e])) e++;
function afterSub(sub, code) {
  for (let i = s; i < e; i++) if (L[i].includes(sub)) { if ((L[i + 1] || '').includes(code.trim().slice(0, 36))) return; L.splice(i + 1, 0, code); e++; return; }
  console.log('sub not found', sub);
}
function afterLabel(lab, code) {
  for (let i = s; i < e; i++) if (L[i].trim() === lab) { if ((L[i + 1] || '').includes(code.trim().slice(0, 36))) return; L.splice(i + 1, 0, code); e++; return; }
  console.log('label not found', lab);
}
afterSub('0x5871bb4ull', '    host_log("[probe] F_5871b80 module lookup result R0=%llx", (unsigned long long)R(0));');
afterSub('0x5871bdfull', '    host_log("[probe] F_5871b80 module vtable+40 result R0=%llx", (unsigned long long)R(0));');
afterLabel('L_5871c25:', '    host_log("[probe] F_5871b80 end R0=%llx R1=%llx R3=%llx", (unsigned long long)R(0), (unsigned long long)R(1), (unsigned long long)R(3));');
fs.writeFileSync(p, L.join('\n'), 'latin1');
console.log('patched');
