const fs = require('fs');
const GEN = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/';
function edit(file, find, insert) {
  const p = GEN + file;
  const lines = fs.readFileSync(p, 'latin1').split('\n');
  let n = 0;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes(find) && !lines.slice(i, i + 3).join('\n').includes(insert.trim())) {
      lines.splice(i + 1, 0, insert);
      n++;
      i++;
    }
  }
  fs.writeFileSync(p, lines.join('\n'), 'latin1');
  console.log(file, 'inserted after', JSON.stringify(find), 'x', n);
}
edit('funcs_0680.c', 'L_5eb4f97:', '    host_log("[probe] F_5eb24c0 returns %llx", (unsigned long long)R(6));');
edit('funcs_0681.c', 'F_5eb24c0(c);', '    host_log("[probe] F_5edb4e0 after F_5eb24c0: rax=%llx", (unsigned long long)R(0));');
edit('funcs_0675.c', 'L_5da0173:', '    host_log("[probe] F_5da0130: NO VIDEO DECODER FACTORY");');
