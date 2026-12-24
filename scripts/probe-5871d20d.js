const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/builds/PUKEY_GODDESS_SHOT_TRICK/gen/funcs_0638.c';
let L = fs.readFileSync(p, 'latin1').split('\n');
if (!L.slice(0, 12).join('\n').includes('static void probe_dump')) {
  for (let i = 0; i < 10; i++) if (L[i].includes('static uint64_t g_d20_out;')) {
    const helper = `static void probe_dump(const char* tag, uint64_t p) {
    if (!p || p < 0x10000 || p > 0xE0000000ull) { host_log("[probe] %s p=%llx", tag, (unsigned long long)p); return; }
    host_log("[probe] %s p=%llx q: %llx %llx %llx %llx %llx %llx %llx %llx", tag, (unsigned long long)p, (unsigned long long)LD64(p), (unsigned long long)LD64(p+8), (unsigned long long)LD64(p+16), (unsigned long long)LD64(p+24), (unsigned long long)LD64(p+32), (unsigned long long)LD64(p+40), (unsigned long long)LD64(p+48), (unsigned long long)LD64(p+56));
    for (int o = 0; o < 0x48; o += 8) {
        uint64_t q = LD64(p + o);
        if (q > 0x10000 && q < 0x20000000ull) {
            char a[48]; int n = 0, k = 0;
            for (int j = 0; j < 12; j++) { uint32_t c = LD8(q + j); if (!c) break; a[n++] = (c >= 32 && c < 127) ? (char)c : '?'; }
            a[n] = 0;
            for (int j = 0; j < 24; j++) { uint16_t c = (uint16_t)LD16(q + 2ull * j); if (!c) break; a[n++] = (c >= 32 && c < 127) ? (char)c : '?'; }
            a[n] = 0;
            if (n >= 3) host_log("[probe]   %s+%02x -> %s", tag, o, a);
            (void)k;
        }
    }
}`;
    L.splice(i + 1, 0, helper); break;
  }
}
let s = L.findIndex(l => l.startsWith('void F_5871d20(CPU* __restrict c) {'));
let e = s + 1;
while (e < L.length && !/^void F_|^static /.test(L[e])) e++;
function addAfterLabel(label, code) {
  for (let i = s; i < e; i++) if (L[i].trim() === label) { if ((L[i + 1] || '').includes(code.trim().slice(0, 30))) return; L.splice(i + 1, 0, code); e++; return; }
  console.log('label not found', label);
}
function addAfterSub(sub, code) {
  for (let i = s; i < e; i++) if (L[i].includes(sub)) { if ((L[i + 1] || '').includes(code.trim().slice(0, 30))) return; L.splice(i + 1, 0, code); e++; return; }
  console.log('sub not found', sub);
}
addAfterLabel('L_5871e91:', '    { uint64_t it_ = LD64(R(14) + LD64(R(4)+0x30ull)); probe_dump("item", it_); }');
addAfterSub('R(6) = LD64((R(2)+R(14)+0x8ull));', '    { uint64_t ent_ = LD64((R(2)+R(14))); probe_dump("entry0", ent_); probe_dump("entry1(R6)", R(6)); }');
addAfterLabel('L_5871f01:', '    probe_dump("selected R3", R(3));');
fs.writeFileSync(p, L.join('\n'), 'latin1');
console.log('patched dumps');
