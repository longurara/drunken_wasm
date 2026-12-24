const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/funcs_0638.c';
let L = fs.readFileSync(p, 'latin1').split('\n');
let s = L.findIndex(l => l.startsWith('void F_5871d20(CPU* __restrict c) {'));
let e = s + 1;
while (e < L.length && !/^void F_|^static /.test(L[e])) e++;
function insertAfterLabel(label, code) {
  for (let i = s; i < e; i++) {
    if (L[i].trim() === label) {
      if ((L[i + 1] || '').includes(code.trim().slice(0, 40))) return;
      L.splice(i + 1, 0, code); e++; return;
    }
  }
  console.log('label not found', label);
}
function insertAfterSubstr(sub, code) {
  for (let i = s; i < e; i++) {
    if (L[i].includes(sub)) {
      if ((L[i + 1] || '').includes(code.trim().slice(0, 40))) return;
      L.splice(i + 1, 0, code); e++; return;
    }
  }
  console.log('substr not found', sub);
}
insertAfterLabel('L_5871dd5:', '    host_log("[probe] F_5871d20 L_5871dd5: R15=%llx R15_vt=%llx global_8f173d8=%llx", (unsigned long long)R(15), (unsigned long long)(R(15) ? LD64(R(15)) : 0), (unsigned long long)LD64(0x8f173d8ull));');
insertAfterSubstr('0x5871dfcull', '    host_log("[probe] F_5871d20 after vtable+18 call: R0=%lld R15=%llx", (long long)(int64_t)R(0), (unsigned long long)R(15));');
insertAfterLabel('L_5871e66:', '    host_log("[probe] F_5871d20 L_5871e66: count(R12)=%d", (int)R(12));');
fs.writeFileSync(p, L.join('\n'), 'latin1');
console.log('patched');
