const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/UEWASM/runtime/hle_mf.c';
let s = fs.readFileSync(p, 'utf8');
const a = s.indexOf('static void tf_out_info(CPU* c)');
const b = s.indexOf('static void tf_get_attr(CPU* c)', a);
if (a < 0 || b < 0) { console.log('tf_out_info markers', a, b); process.exit(1); }
const outfn = `static void tf_out_info(CPU* c)
{
    Tf* t = com_host(THIS);
    uint32_t sz;
    if (t && t->codec == 2) {
        sz = 16384; /* PCM output scratch: enough for one AAC frame (up to 2048 samples x 2ch x 2 bytes) */
        if (A3) { memset(G2H(A3), 0, 12); ST32(A3, 0); ST32(A3 + 4, sz); ST32(A3 + 8, 16); }
        if (mf_dbg()) host_log("[mf] GetOutputStreamInfo(audio) obj=%llx id=%u -> cbSize=%u", (unsigned long long)THIS, (unsigned)A2, sz);
        HRET(0);
    }
    uint32_t w = t && t->w ? (uint32_t)t->w : 1280, h = t && t->h ? (uint32_t)t->h : 720;
    sz = w * h + (w * h) / 2; /* NV12 at pitch = width */
    if (A3) { memset(G2H(A3), 0, 12); ST32(A3, 0); ST32(A3 + 4, sz); ST32(A3 + 8, 16); }
    if (mf_dbg()) host_log("[mf] GetOutputStreamInfo obj=%llx codec=%d id=%u -> cbSize=%u (%ux%u)", (unsigned long long)THIS, t ? t->codec : -1, (unsigned)A2, sz, w, h);
    RET(0);
}
`;
s = s.slice(0, a) + outfn + s.slice(b);
// audio branch in tf_proc_output: RET(0) -> HRET(0)
s = s.replace('        if (mf_dbg()) { static int ao; if (ao++ < 12) host_log("[mf] ProcessOutput -> audio %u bytes ts=%d dur=%d frames=%d sample=%llx", (unsigned)b->len, info[1], info[2], info[3], (unsigned long long)ps); }\n        RET(0);\n    }',
              '        if (mf_dbg()) { static int ao; if (ao++ < 12) host_log("[mf] ProcessOutput -> audio %u bytes ts=%d dur=%d frames=%d sample=%llx", (unsigned)b->len, info[1], info[2], info[3], (unsigned long long)ps); }\n        HRET(0);\n    }');
fs.writeFileSync(p, s);
const chk = fs.readFileSync(p, 'utf8');
console.log('tf_out_info HRET:', chk.includes('GetOutputStreamInfo(audio) obj=%llx id=%u -> cbSize=%u", (unsigned long long)THIS, (unsigned)A2, sz);\n        HRET(0);'));
console.log('audio proc HRET:', chk.includes('frames=%d sample=%llx", (unsigned)b->len, info[1], info[2], info[3], (unsigned long long)ps); }\n        HRET(0);'));
