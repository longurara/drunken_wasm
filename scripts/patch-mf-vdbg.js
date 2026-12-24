const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/UEWASM/runtime/web/uew_host.js';
let s = fs.readFileSync(p, 'utf8');
s = s.replace(`  uew_mf_peek: function (id, out) {
    const M = Module.uewMf, st = M && M.s.get(id);
    const f = st && st.ready.length ? st.ready[0] : null;`,
`  uew_mf_peek: function (id, out) {
    const M = Module.uewMf, st = M && M.s.get(id);
    if (st && st.codec === 0 && st.dec) {
      const now = performance.now();
      if (!st.lastLog || now - st.lastLog > 1500) {
        st.lastLog = now; st.peekLogs = (st.peekLogs || 0) + 1;
        if (st.peekLogs <= 12) console.log('[mf] video status t=' + Math.round(now) + ' state=' + st.dec.state + ' q=' + st.dec.decodeQueueSize + ' ready=' + st.ready.length + ' in=' + (st.inCount || 0) + ' out=' + (st.outCount || 0));
      }
    }
    const f = st && st.ready.length ? st.ready[0] : null;`);
s = s.replace(`        st.dec.decode(new EncodedVideoChunk(init));
      if (!st.inLogged) { st.inLogged = 1; console.log('[mf] video first input len=' + n + ' key=' + key + ' ts=' + tsUs + ' state=' + st.dec.state + ' q=' + st.dec.decodeQueueSize); }`,
`        st.inCount = (st.inCount || 0) + 1;
        if (st.inCount <= 8) console.log('[mf] video input #' + st.inCount + ' len=' + n + ' key=' + key + ' ts=' + tsUs + ' q=' + st.dec.decodeQueueSize);
        st.dec.decode(new EncodedVideoChunk(init));`);
s = s.replace(`                const item = { buf, layout: null, w, h, fmt, ts: f.timestamp, dur: f.duration || 0 };
                if (!M.outLogged) { M.outLogged = 1; console.log('[mf] output callback first frame ' + w + 'x' + h + ' fmt=' + fmt + ' ts=' + f.timestamp); }`,
`                const item = { buf, layout: null, w, h, fmt, ts: f.timestamp, dur: f.duration || 0 };
                st.outCount = (st.outCount || 0) + 1;
                console.log('[mf] video output #' + st.outCount + ' ' + w + 'x' + h + ' fmt=' + fmt + ' ts=' + f.timestamp + ' dur=' + f.duration);`);
fs.writeFileSync(p, s);
console.log('patched:', s.includes('video status t='), s.includes('video input #'), s.includes('video output #'));
