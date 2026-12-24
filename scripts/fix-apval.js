const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/funcs_0482.c';
let s = fs.readFileSync(p, 'latin1');
s = s.replace(/host_log\("\[APVAL\] (F_[0-9a-f]+) thr=%u r1=%llx r2=%llx", sched_current_id\(\), \(unsigned long long\)R\(1\), \(unsigned long long\)R\(2\)\);/g, 'host_log("[APVAL] $1 thr=%u", sched_current_id());');
s = s.replace(/\n    host_log\("\[AUDIOPROBE\] (F_[0-9a-f]+) thr=%u", sched_current_id\(\)\);/g, '');
fs.writeFileSync(p, s, 'latin1');
console.log('remaining r2 probes:', (s.match(/APVAL\] F_[0-9a-f]+ thr=%u r1=/g) || []).length);
