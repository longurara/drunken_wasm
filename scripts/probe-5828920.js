const fs = require('fs');
const GEN = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/';
function insertAfter(file, anchors) {
  const p = GEN + file;
  let lines = fs.readFileSync(p, 'latin1').split('\n');
  if (!lines.join('\n').includes('void host_log(const char* fmt, ...);')) lines.splice(2, 0, 'void host_log(const char* fmt, ...);');
  let n = 0;
  for (const [anchor, code] of anchors) {
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].trim() === anchor || lines[i].includes(anchor)) {
        if ((lines[i + 1] || '').includes(code.slice(0, 40))) break;
        lines.splice(i + 1, 0, code);
        n++; i++; break;
      }
    }
  }
  fs.writeFileSync(p, lines.join('\n'), 'latin1');
  console.log(file, 'inserted', n);
}
insertAfter('funcs_0680.c', [
  ['L_5eb3372:', '    host_log("[probe] F_5eb24c0: track ignored (prepare failed)");'],
  ['L_5eb3411:', '    host_log("[probe] F_5eb24c0: track prepare OK");'],
  ['L_5eb36c0:', '    host_log("[probe] F_5eb24c0: track loop idx=%d count=%d", (int)(R(0) / 16), (int)LD32(R(5)+0xffffffffffffff98ull));'],
  ['L_5eb3a96:', '    host_log("[probe] F_5eb24c0: streams video=%d audio=%d", (int)LD32(R(14)+0x60ull), (int)LD32(R(14)+0x70ull));'],
]);
insertAfter('funcs_0636.c', [
  ['void F_5828920(CPU* __restrict c) {', '    host_log("[probe] >F_5828920");'],
  ['L_5828920:', '    host_log("[probe] F_5828920 args %llx %llx %llx %llx", (unsigned long long)R(1), (unsigned long long)R(2), (unsigned long long)R(8), (unsigned long long)R(9));'],
  ['L_58291cf:', '    host_log("[probe] F_5828920 return block R7=%d", (int)(R(7) & 0xff));'],
  ['L_5829203:', '    host_log("[probe] F_5828920 returns 0");'],
  ['L_5829214:', '    host_log("[probe] F_5828920 at L_5829214 R0=%d", (int)(R(0) & 0xff));'],
]);
