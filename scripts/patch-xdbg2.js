const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/UEWASM/runtime/hle_xaudio.c';
let s = fs.readFileSync(p, 'utf8');
if (!s.includes('[xdbg2]')) {
  s = s.replace('static void mm_count(CPU* c) { if (A2) ST32(A2, 1); RET(0); }',
    'static void mm_count(CPU* c) { if (host_query_flag("audiodebug")) host_log("[xdbg2] IMMDeviceCollection::GetCount"); if (A2) ST32(A2, 1); RET(0); }');
  s = s.replace('static void mm_item(CPU* c) { if (A3) STP(A3, A2 == 0 ? device() : 0); RET(A2 == 0 ? 0 : 0x80070490); }',
    'static void mm_item(CPU* c) { if (host_query_flag("audiodebug")) host_log("[xdbg2] IMMDeviceCollection::Item idx=%u", (unsigned)A2); if (A3) STP(A3, A2 == 0 ? device() : 0); RET(A2 == 0 ? 0 : 0x80070490); }');
  s = s.replace('static void mm_props(CPU* c) { if (A3) STP(A3, com_new(&K_PropStore, NULL, 0)); RET(0); }',
    'static void mm_props(CPU* c) { if (host_query_flag("audiodebug")) host_log("[xdbg2] IMMDevice::OpenPropertyStore acc=%x", (unsigned)A2); if (A3) STP(A3, com_new(&K_PropStore, NULL, 0)); RET(0); }');
  s = s.replace('static void mm_id(CPU* c) { if (A2) STP(A2, task_wstr("{0.0.0.00000000}.{uew-audio-out}")); RET(0); }',
    'static void mm_id(CPU* c) { if (host_query_flag("audiodebug")) host_log("[xdbg2] IMMDevice::GetId"); if (A2) STP(A2, task_wstr("{0.0.0.00000000}.{uew-audio-out}")); RET(0); }');
  s = s.replace('static void mm_state(CPU* c) { if (A2) ST32(A2, 1); RET(0); }',
    'static void mm_state(CPU* c) { if (host_query_flag("audiodebug")) host_log("[xdbg2] IMMDevice::GetState"); if (A2) ST32(A2, 1); RET(0); }');
  s = s.replace('static void ps_count(CPU* c) { if (A2) ST32(A2, 0); RET(0); }',
    'static void ps_count(CPU* c) { if (host_query_flag("audiodebug")) host_log("[xdbg2] IPropertyStore::GetCount"); if (A2) ST32(A2, 0); RET(0); }');
  s = s.replace('static void ps_value(CPU* c)\n{\n    /* PROPVARIANT: type, then the value at 8 (a VT_BLOB\'s size there and its pointer after it) */\n    uint64_t key = A2, pv = A3;',
    'static void ps_value(CPU* c)\n{\n    /* PROPVARIANT: type, then the value at 8 (a VT_BLOB\'s size there and its pointer after it) */\n    uint64_t key = A2, pv = A3;\n    if (host_query_flag("audiodebug")) host_log("[xdbg2] IPropertyStore::GetValue key=%08x-%04x", (unsigned)LD32(key), (unsigned)LD16(key + 4));');
  fs.writeFileSync(p, s);
  console.log('patched xdbg2:', (s.match(/\[xdbg2\]/g) || []).length);
} else console.log('already');
