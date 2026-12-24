const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/UEWASM/runtime/hle_mf.c';
let s = fs.readFileSync(p, 'utf8');
s = s.replace('if (mf_dbg()) host_log("[mf] GetOutputStreamInfo(audio) id=%u -> cbSize=%u", (unsigned)A2, sz);',
              'if (mf_dbg()) host_log("[mf] GetOutputStreamInfo(audio) obj=%llx id=%u -> cbSize=%u", (unsigned long long)THIS, (unsigned)A2, sz);');
s = s.replace('if (mf_dbg()) host_log("[mf] GetOutputStreamInfo id=%u -> cbSize=%u (%ux%u)", (unsigned)A2, sz, w, h);',
              'if (mf_dbg()) host_log("[mf] GetOutputStreamInfo obj=%llx codec=%d id=%u -> cbSize=%u (%ux%u)", (unsigned long long)THIS, t ? t->codec : -1, (unsigned)A2, sz, w, h);');
s = s.replace('host_log("[mf] ProcessOutput args codec=%d n=%u buf=%llx: %llx %llx %llx %llx", t->codec, n,',
              'host_log("[mf] ProcessOutput args obj=%llx codec=%d n=%u buf=%llx: %llx %llx %llx %llx", (unsigned long long)THIS, t->codec, n,');
fs.writeFileSync(p, s);
console.log('ok');
