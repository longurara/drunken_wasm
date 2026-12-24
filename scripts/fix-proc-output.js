const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/UEWASM/runtime/hle_mf.c';
let s = fs.readFileSync(p, 'utf8');
const a = s.indexOf('static void tf_proc_output(CPU* c)');
const b = s.indexOf('int mf_create_known(CPU* c, uint64_t clsid, uint64_t out);', a);
if (a < 0 || b < 0) { console.log('markers', a, b); process.exit(1); }
const fn = `static void tf_proc_output(CPU* c)
{
    Tf* t = com_host(THIS);
    uint32_t n = (uint32_t)A3; uint64_t bufs = A4, status = ARG(5);
    if (status) ST32(status, 0);
    if (!t || !t->dec || !bufs || n < 1) HRET(0xC00D6D72);
    uint64_t pb = bufs;
    uint64_t pm = LD64(pb + 8), ps = LD64(pb + 16);
    if (mf_dbg()) { static int dbg; if (dbg++ < 4) host_log("[mf] ProcessOutput args n=%u buf=%llx: %llx %llx %llx %llx", n, (unsigned long long)bufs, (unsigned long long)LD64(pb), (unsigned long long)pm, (unsigned long long)ps, (unsigned long long)LD64(pb + 24)); }
    if (com_kind(ps) != &K_Sample && com_kind(pm) == &K_Sample) { uint64_t tmp = ps; ps = pm; pm = tmp; }
    Sample* s = com_host(ps);
    if (!s || s->nbuf < 1) HRET(0xC00D6D72);
    uint64_t b0 = s->bufs[0];
    Buf* b = com_host(b0);
    if (!b || !b->mem) HRET(0xC00D6D72);
    int info[4] = { 0, 0, 0, 0 };
    if (!uew_mf_peek(t->dec, info)) HRET(0xC00D6D72);
    if (t->codec == 2) {
        uint32_t need = (uint32_t)info[0];
        if (need > b->max) {
            static int alog;
            if (mf_dbg() && alog++ < 3) host_log("[mf] ProcessOutput: audio buffer too small (%u < %u)", b->max, need);
            HRET(0xC00D6D72);
        }
        if (!uew_mf_take(t->dec, (uint8_t*)G2H(b->mem), 0, info)) HRET(0xC00D6D72);
        b->len = (uint32_t)info[0]; b->stride = 0; b->w = 0; b->h = 0;
        s->time = (int64_t)info[1] * 10;
        if (info[2] > 0) s->dur = (int64_t)info[2] * 10;
        if (mf_dbg()) { static int ao; if (ao++ < 12) host_log("[mf] ProcessOutput -> audio %u bytes ts=%d dur=%d frames=%d sample=%llx", (unsigned)b->len, info[1], info[2], info[3], (unsigned long long)ps); }
        RET(0);
    }
    int fw = info[0], fh = info[1];
    int need = fw * fh + (fw * fh) / 2;
    if (need > (int)b->max) {
        static int szlog;
        if (mf_dbg() && szlog++ < 3) host_log("[mf] ProcessOutput: output buffer too small (%u < %d) for %dx%d", b->max, need, fw, fh);
        HRET(0xC00D6D72);
    }
    if (!uew_mf_take(t->dec, (uint8_t*)G2H(b->mem), fw, info)) HRET(0xC00D6D72);
    fw = info[0]; fh = info[1];
    b->len = (uint32_t)(fw * fh + (fw * fh) / 2);
    b->stride = fw; b->w = fw; b->h = fh;
    t->w = fw; t->h = fh;
    s->time = (int64_t)info[2] * 10;
    if (info[3] > 0) s->dur = (int64_t)info[3] * 10;
    if (mf_dbg()) { static int so; if (so++ < 24) host_log("[mf] ProcessOutput -> frame %dx%d ts=%d dur=%d sample=%llx", fw, fh, info[2], info[3], (unsigned long long)ps); }
    RET(0);
}

`;
s = s.slice(0, a) + fn + s.slice(b);
fs.writeFileSync(p, s);
console.log('tf_proc_output updated');
