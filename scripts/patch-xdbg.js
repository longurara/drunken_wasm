const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/UEWASM/runtime/hle_xaudio.c';
let s = fs.readFileSync(p, 'utf8');
if (!s.includes('[xdbg]')) {
  s = s.replace(`static void mm_enum(CPU* c) { if (A4) STP(A4, com_new(&K_MMCollection, NULL, 0)); RET(0); }`,
    `static void mm_enum(CPU* c) { if (host_query_flag("audiodebug")) host_log("[xdbg] IMMDeviceEnumerator::EnumAudioEndpoints flow=%u state=%u", (unsigned)A2, (unsigned)A3); if (A4) STP(A4, com_new(&K_MMCollection, NULL, 0)); RET(0); }`);
  s = s.replace(`static void mm_default(CPU* c) { if (A4) STP(A4, device()); RET(0); }`,
    `static void mm_default(CPU* c) { if (host_query_flag("audiodebug")) host_log("[xdbg] IMMDeviceEnumerator::GetDefaultAudioEndpoint flow=%u role=%u", (unsigned)A2, (unsigned)A3); if (A4) STP(A4, device()); RET(0); }`);
  s = s.replace(`static void mm_get(CPU* c) { if (A3) STP(A3, device()); RET(0); }`,
    `static void mm_get(CPU* c) { if (host_query_flag("audiodebug")) host_log("[xdbg] IMMDeviceEnumerator::GetDevice"); if (A3) STP(A3, device()); RET(0); }`);
  s = s.replace(`static void mm_activate(CPU* c)
{`,
    `static void mm_activate(CPU* c)
{
    if (host_query_flag("audiodebug")) { uint8_t* g_ = G2H(A2); host_log("[xdbg] IMMDevice::Activate iid=%08x-%04x-%04x ctx=%x", (unsigned)LD32(A2), (unsigned)LD16(A2 + 4), (unsigned)LD16(A2 + 6), (unsigned)A3); }`);
  s = s.replace(`    if (iid_eq(clsid, CLSID_MMDeviceEnumerator)) {
        mm_setup();
        if (out) STP(out, com_new(&K_MMEnum, NULL, 0));
        RET(0);
        return 1;
    }`,
    `    if (iid_eq(clsid, CLSID_MMDeviceEnumerator)) {
        if (host_query_flag("audiodebug")) host_log("[xdbg] CoCreateInstance MMDeviceEnumerator");
        mm_setup();
        if (out) STP(out, com_new(&K_MMEnum, NULL, 0));
        RET(0);
        return 1;
    }`);
  s = s.replace(`static void create29(CPU* c)
{
    setup();`,
    `static void create29(CPU* c)
{
    host_log("[xdbg] XAudio2Create(2.9) called");
    setup();`);
  fs.writeFileSync(p, s);
  console.log('patched xaudio debug:', (s.match(/\[xdbg\]/g) || []).length);
} else console.log('already');
