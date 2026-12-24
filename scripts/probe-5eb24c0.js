const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/funcs_0680.c';
let lines = fs.readFileSync(p, 'latin1').split('\n');
function add(label, code) {
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim() === label) {
      if ((lines[i + 1] || '').includes(code.trim().slice(0, 30))) { console.log('already', label); return; }
      lines.splice(i + 1, 0, code);
      console.log('added', label);
      return;
    }
  }
  console.log('label not found', label);
}
add('L_5eb29c2:', '    host_log("[probe] F_5eb24c0 trak loop idx=%d count=%d", (int)R(15), (int)LD32(R(5)));');
add('L_5eb35d7:', '    host_log("[probe] F_5eb24c0 trak loop done");');
add('L_5eb2d10:', '    host_log("[probe] F_5eb24c0: F_5846bd0 returned 0");');
add('L_5eb2d55:', '    host_log("[probe] F_5eb24c0: F_5846bd0 ok, parsing track");');
add('L_5eb315e:', '    host_log("[probe] F_5eb24c0: branch L_5eb315e (type table A)");');
add('L_5eb32a7:', '    host_log("[probe] F_5eb24c0: branch L_5eb32a7 (type table B)");');
add('L_5eb2dad:', '    host_log("[probe] F_5eb24c0: branch L_5eb2dad (field 1f8 != 0)");');
add('L_5eb2de3:', '    host_log("[probe] F_5eb24c0: branch L_5eb2de3");');
add('L_5eb2e38:', '    host_log("[probe] F_5eb24c0: branch L_5eb2e38");');
add('L_5eb30fc:', '    host_log("[probe] F_5eb24c0: branch L_5eb30fc");');
add('L_5eb30b4:', '    host_log("[probe] F_5eb24c0: branch L_5eb30b4");');
add('L_5eb2f58:', '    host_log("[probe] F_5eb24c0: branch L_5eb2f58");');
add('L_5eb3051:', '    host_log("[probe] F_5eb24c0: branch L_5eb3051");');
add('L_5eb32a7:', '    host_log("[probe] F_5eb24c0: at L_5eb32a7");');
add('L_5eb35b1:', '    host_log("[probe] F_5eb24c0: trak iter end idx=%d", (int)R(15));');
fs.writeFileSync(p, lines.join('\n'), 'latin1');
