const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/UEWASM/runtime/web/uew_host.js';
let s = fs.readFileSync(p, 'utf8');
const before = s;
s = s.split("optimizeForLatency: true, avc: { format: 'annexb' }").join("optimizeForLatency: true, hardwareAcceleration: 'prefer-software', avc: { format: 'annexb' }");
fs.writeFileSync(p, s);
console.log('changed:', before !== s, 'count:', (s.match(/prefer-software/g) || []).length);
