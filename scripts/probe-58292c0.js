const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/funcs_0636.c';
let lines = fs.readFileSync(p, 'latin1').split('\n');
let txt = lines.join('\n');
if (!txt.includes('void host_log(const char* fmt, ...);')) {
  lines.splice(2, 0, 'void host_log(const char* fmt, ...);');
}
const labels = ['L_58292f1', 'L_58293e2', 'L_58295bc', 'L_5829649', 'L_58296d5', 'L_5829740', 'L_5829846', 'L_58298e5', 'L_5829984', 'L_5829a26', 'L_5829ab2', 'L_5829ec3', 'L_5829f32', 'L_5829ffa', 'L_582a563', 'L_582a81a', 'L_582a8d4', 'L_582a95f', 'L_582a9a3'];
let added = 0;
for (let i = 0; i < lines.length; i++) {
  const m = /^(L_[0-9a-f]+):\s*$/.exec(lines[i]);
  if (m && labels.includes(m[1])) {
    if (lines[i + 1] && lines[i + 1].includes('[probe] F_58292c0 hit')) continue;
    lines.splice(i + 1, 0, `    host_log("[probe] F_58292c0 hit ${m[1]}");`);
    added++; i++;
    if (m[1] === 'L_582a9a3') {
      lines.splice(i + 1, 0, '    host_log("[probe] F_58292c0 ret=%d", (int)(R(0) & 0xff));');
      i++;
    }
  }
}
fs.writeFileSync(p, lines.join('\n'), 'latin1');
console.log('inserted', added, 'label probes');
