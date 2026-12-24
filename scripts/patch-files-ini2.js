const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/UEWASM/runtime/web/uew_files.js';
let s = fs.readFileSync(p, 'utf8');
if (!s.includes('if (f.mem) return')) {
  const a = 'if (f.stub) return new Uint8Array(Math.min(BLOCK, f.size - b * BLOCK));';
  const i = s.indexOf(a);
  if (i < 0) { console.log('anchor not found'); process.exit(1); }
  s = s.slice(0, i) + 'if (f.mem) return f.mem.slice(b * BLOCK, Math.min(f.size, (b + 1) * BLOCK));\n    ' + s.slice(i);
  fs.writeFileSync(p, s);
  console.log('patched mem download');
} else console.log('already');
