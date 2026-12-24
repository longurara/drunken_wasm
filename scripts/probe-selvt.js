const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/funcs_0638.c';
let L = fs.readFileSync(p, 'latin1').split('\n');
for (let i = 0; i < L.length; i++) {
  if (L[i].trim() === 'L_5871f01:' && !(L[i + 1] || '').includes('probe_dump("selected R3"')) {
    console.log('unexpected layout'); break;
  }
  if (L[i].includes('probe_dump("selected R3", R(3));')) {
    if (!(L[i + 1] || '').includes('selected vtable')) {
      L.splice(i + 1, 0, '    { uint64_t svt_ = R(3) ? LD64(R(3)) : 0; host_log("[probe] selected R3 vtable=%llx slots: %llx %llx %llx %llx %llx %llx", (unsigned long long)svt_, (unsigned long long)(svt_?LD64(svt_):0), (unsigned long long)(svt_?LD64(svt_+8ull):0), (unsigned long long)(svt_?LD64(svt_+16ull):0), (unsigned long long)(svt_?LD64(svt_+24ull):0), (unsigned long long)(svt_?LD64(svt_+32ull):0), (unsigned long long)(svt_?LD64(svt_+40ull):0)); }');
      console.log('inserted');
    }
    break;
  }
}
fs.writeFileSync(p, L.join('\n'), 'latin1');
