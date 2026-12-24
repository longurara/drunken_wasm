const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/UEWASM/runtime/hle_mf.c';
let s = fs.readFileSync(p, 'utf8');
s = s.replace('    int info[4] = { 0, 0, 0, 0 };\n    if (!uew_mf_peek(t->dec, info)) HRET(0xC00D6D72);\n    if (t->codec == 2) {',
'    int info[4] = { 0, 0, 0, 0 };\n    if (!uew_mf_peek(t->dec, info)) {\n        if (mf_dbg()) { static int np[3]; if (np[t->codec]++ < 6) host_log("[mf] ProcessOutput codec=%d peek=0 (call %d)", t->codec, np[t->codec]); }\n        HRET(0xC00D6D72);\n    }\n    if (t->codec == 2) {');
fs.writeFileSync(p, s);
console.log('patched peek log:', s.includes('peek=0 (call'));
