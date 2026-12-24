const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/funcs_0637.c';
let L = fs.readFileSync(p, 'latin1').split('\n');
function addAfter(find, code) {
  for (let i = 0; i < L.length; i++) {
    if (L[i].trim() === find) {
      if ((L[i + 1] || '').includes(code.trim().slice(0, 32))) { console.log('already', find); return; }
      L.splice(i + 1, 0, code);
      console.log('added after', find);
      return;
    }
  }
  console.log('not found', find);
}
addAfter('L_5846bd0:', '    host_log("[probe] F_5846bd0 enter arg4=%llx b0=%d b50=%d", (unsigned long long)R(9), (int)LD8(R(9)), (int)LD8(R(9)+0x50ull));');
addAfter('L_5847eb3:', '    { uint64_t a4_ = LD64(R(5)+0x78ull); host_log("[probe] F_5846bd0 exit arg4=%llx b0=%d b50=%d ret=%d", (unsigned long long)a4_, (int)LD8(a4_), (int)LD8(a4_+0x50ull), (int)(R(0)&0xff)); }');
addAfter('L_5846bf6:', '    host_log("[probe] F_5846bd0: branch after liveness flag");');
fs.writeFileSync(p, L.join('\n'), 'latin1');
