const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/UEWASM/runtime/hle_xaudio.c';
let s = fs.readFileSync(p, 'utf8');
const defs = [
  ['static void x_register(CPU* c)', 'engine RegisterForCallbacks'],
  ['static void x_unregister(CPU* c)', 'engine UnregisterForCallbacks'],
  ['static void x_create_source(CPU* c)', 'engine CreateSourceVoice'],
  ['static void x_create_submix(CPU* c)', 'engine CreateSubmixVoice'],
  ['static void x_create_master(CPU* c) {', 'engine CreateMasteringVoice(27)'],
  ['static void x_create_master29(CPU* c) {', 'engine CreateMasteringVoice(29)'],
  ['static void x_start(CPU* c)', 'engine StartEngine'],
  ['static void x_stop(CPU* c)', 'engine StopEngine'],
  ['static void x_perf(CPU* c)', 'engine GetPerformanceData'],
];
for (const [d, msg] of defs) {
  if (s.includes(msg)) continue;
  const i = s.indexOf(d);
  if (i < 0) { console.log('def not found', d); continue; }
  // find opening brace then insert after it
  const b = s.indexOf('{', i);
  const ins = '\n    if (host_query_flag("audiodebug")) host_log("[xcall] ' + msg + ' this=%llx r2=%llx r8=%llx r9=%llx", (unsigned long long)A1, (unsigned long long)A2, (unsigned long long)A3, (unsigned long long)A4);';
  s = s.slice(0, b + 1) + ins + s.slice(b + 1);
  console.log('patched', msg);
}
fs.writeFileSync(p, s);
