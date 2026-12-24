const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/funcs_0638.c';
let L = fs.readFileSync(p, 'latin1').split('\n');
let s = L.findIndex(l => l.startsWith('void F_5871d20(CPU* __restrict c) {'));
let e = s + 1;
while (e < L.length && !/^void F_|^static /.test(L[e])) e++;
function addAfterLabel(label, code) {
  for (let i = s; i < e; i++) if (L[i].trim() === label) { if ((L[i + 1] || '').includes(code.trim().slice(0, 30))) return; L.splice(i + 1, 0, code); e++; return; }
  console.log('label not found', label);
}
function addAfterSub(sub, code) {
  for (let i = s; i < e; i++) if (L[i].includes(sub)) { if ((L[i + 1] || '').includes(code.trim().slice(0, 30))) return; L.splice(i + 1, 0, code); e++; return; }
  console.log('sub not found', sub);
}
addAfterSub('0x5871eafull', '    host_log("[probe] F_5871d20 item call done: R0=%llx R1=%llx arr_count=%d", (unsigned long long)R(0), (unsigned long long)R(1), (int)LD32(R(4)+0x58ull));');
addAfterLabel('L_5871ebe:', '    host_log("[probe] F_5871d20 inner loop start");');
addAfterLabel('L_5871ed0:', '    host_log("[probe] F_5871d20 inner loop idx R14=%llx R6=%llx", (unsigned long long)R(14), (unsigned long long)R(6));');
addAfterLabel('L_5871f4d:', '    host_log("[probe] F_5871d20 matched branch L_5871f4d R3=%llx", (unsigned long long)R(3));');
addAfterLabel('L_5871f55:', '    host_log("[probe] F_5871d20 L_5871f55 R0=%llx R12=%d", (unsigned long long)R(0), (int)R(12));');
addAfterLabel('L_5872112:', '    host_log("[probe] F_5871d20 outer loop done R6=%d", (int)R(6));');
addAfterLabel('L_5872152:', '    host_log("[probe] F_5871d20 write out: R0=%llx R3=%llx R7=%llx", (unsigned long long)R(0), (unsigned long long)R(3), (unsigned long long)LD64(R(5)+0xffffffffffffff80ull));');
fs.writeFileSync(p, L.join('\n'), 'latin1');
console.log('patched');
