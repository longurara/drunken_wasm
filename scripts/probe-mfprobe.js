const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/funcs_0638.c';
let L = fs.readFileSync(p, 'latin1').split('\n');
function findFn(name) {
  const s = L.findIndex(l => l.startsWith('void ' + name + '(CPU* __restrict c) {'));
  let e = s + 1;
  while (e < L.length && !/^void F_|^static /.test(L[e])) e++;
  return [s, e];
}
function addAfterLabelIn(name, label, code) {
  const [s, e] = findFn(name);
  for (let i = s; i < e; i++) if (L[i].trim() === label) { if ((L[i + 1] || '').includes(code.trim().slice(0, 34))) return; L.splice(i + 1, 0, code); return; }
  console.log('label not found', name, label);
}
function addAfterSubIn(name, sub, code) {
  const [s, e] = findFn(name);
  for (let i = s; i < e; i++) if (L[i].includes(sub)) { if ((L[i + 1] || '').includes(code.trim().slice(0, 34))) return; L.splice(i + 1, 0, code); return; }
  console.log('sub not found', name, sub);
}
addAfterSubIn('F_586f790', 'T_', ''); // noop keep fn helper warm
// entry probe for F_586f790
{
  const [s] = findFn('F_586f790');
  if (!(L[s + 1] || '').includes('[probe] MF probe enter')) L.splice(s + 1, 0, '    host_log("[probe] MF probe F_586f790 enter");');
}
{
  const [s] = findFn('F_586b6f0');
  if (!(L[s + 1] || '').includes('[probe] MF register')) L.splice(s + 1, 0, '    host_log("[probe] MF register F_586b6f0 enter (flag=%d)", (int)LD8(0x8f17528ull));');
}
addAfterSubIn('F_586f790', '0x586f7a6ull', '    host_log("[probe] MF probe first check F_172b680 ret=%d (al)", (int)(R(0) & 0xff));');
addAfterLabelIn('F_586f790', 'L_586f7aa:', '    host_log("[probe] MF probe passed first check");');
addAfterLabelIn('F_586f790', 'L_586f7c1:', '    host_log("[probe] MF probe mf.dll OK");');
addAfterLabelIn('F_586f790', 'L_586f7d2:', '    host_log("[probe] MF probe mfplat.dll OK");');
addAfterLabelIn('F_586f790', 'L_586f7e3:', '    host_log("[probe] MF probe msmpeg2vdec.dll OK");');
addAfterLabelIn('F_586f790', 'L_586f7f4:', '    host_log("[probe] MF probe MSAudDecMFT.dll OK");');
addAfterLabelIn('F_586f790', 'L_586f805:', '    host_log("[probe] MF probe about to call MFStartup");');
addAfterLabelIn('F_586f790', 'L_586f815:', '    host_log("[probe] MF probe MFStartup OK -> set flag 1");');
addAfterLabelIn('F_586f790', 'L_586f81c:', '    host_log("[probe] MF probe end flag=%d", (int)LD8(0x8f17528ull));');
fs.writeFileSync(p, L.join('\n'), 'latin1');
console.log('patched MF probes');
