const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/UEWASM/runtime/web/uew_host.js';
let s = fs.readFileSync(p, 'utf8');
s = s.replace(`      if (st.dec && !st.configured) {
        st.dec.configure({ codec: st.codecStr, optimizeForLatency: true, avc: { format: 'annexb' } });
        st.configured = true;
      }
      console.log('[mf] extra: ' + st.codecStr + ' ' + st.w + 'x' + st.h);`,
`      if (st.dec && !st.configured) {
        st.dec.configure({ codec: st.codecStr, optimizeForLatency: true, avc: { format: 'annexb' } });
        st.configured = true;
        console.log('[mf] video configured: ' + st.codecStr + ' state=' + st.dec.state);
      }
      console.log('[mf] extra: ' + st.codecStr + ' ' + st.w + 'x' + st.h);`);
s = s.replace(`      st.dec.decode(new EncodedVideoChunk(init));
      return 0;
    } catch (e) { st.err = true; if (!M.errLogged) { M.errLogged = 1; console.log('[mf] decode error: ' + e); } return -1; }`,
`      st.dec.decode(new EncodedVideoChunk(init));
      if (!st.inLogged) { st.inLogged = 1; console.log('[mf] video first input len=' + n + ' key=' + key + ' ts=' + tsUs + ' state=' + st.dec.state + ' q=' + st.dec.decodeQueueSize); }
      return 0;
    } catch (e) { st.err = true; if (!M.errLogged) { M.errLogged = 1; console.log('[mf] decode error: ' + e); } return -1; }`);
s = s.replace(`            output: f => {
                let rect;`, `            output: f => {
                if (!M.outLogged) { M.outLogged = 1; console.log('[mf] video output callback entered fmt=' + f.format + ' ts=' + f.timestamp); }
                let rect;`);
s = s.replace(`            error: e => { st.err = true; if ((M.errLogged || 0) < 4) { M.errLogged = (M.errLogged || 0) + 1; console.log('[mf] VideoDecoder error: ' + (e && e.message)); } },`,
`            error: e => { st.err = true; console.log('[mf] VideoDecoder error: ' + (e && e.message)); },`);
fs.writeFileSync(p, s);
console.log('patched js debug:', s.includes('video first input'), s.includes('video output callback entered'), s.includes('VideoDecoder error: \' + (e && e.message)); },'));
