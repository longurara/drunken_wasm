const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/UEWASM/runtime/web/uew_host.js';
let s = fs.readFileSync(p, 'utf8');
const a = s.indexOf("  uew_mf_open__proxy: 'sync',");
const b = s.indexOf("  uew_js_frame_request__proxy: 'sync',");
if (a < 0 || b < 0) { console.log('markers not found', a, b); process.exit(1); }
const blk = `  uew_mf_open__proxy: 'sync',
  uew_mf_open__deps: ['$UTF8ToString', '$stringToNewUTF8'],
  uew_mf_open__sig: 'iiiii',
  uew_mf_open: function (codec, w, h, stride) {
    const M = Module.uewMf || (Module.uewMf = { n: 0, s: new Map() });
    if (!Module.uewMfUtil) {
      const U = {};
      // walk Annex B NAL units: cb(nal_type, payload_start, payload_end) with absolute offsets into b
      U.nalScan = (b, cb) => {
        const n = b.length;
        const findStart = (from) => { for (let j = from; j + 3 <= n; j++) { if (b[j] === 0 && b[j + 1] === 0) { if (b[j + 2] === 1) return [j, j + 3]; if (j + 4 <= n && b[j + 2] === 0 && b[j + 3] === 1) return [j, j + 4]; } } return null; };
        let st = findStart(0);
        while (st) {
          const ps = st[1], nx = findStart(ps);
          let pe = nx ? nx[0] : n;
          while (pe > ps && b[pe - 1] === 0) pe--;
          if (pe > ps) cb(b[ps] & 0x1f, ps + 1, pe);
          st = nx;
        }
      };
      U.parseSps = (nal) => {
        const ep = [];
        for (let i = 1; i < nal.length; i++) {
          if (i + 2 < nal.length && nal[i] === 0 && nal[i + 1] === 0 && nal[i + 2] === 3) { ep.push(0, 0); i += 2; }
          else ep.push(nal[i]);
        }
        let bit = 0; const total = ep.length * 8;
        const u1 = () => { const v = bit < total ? (ep[bit >> 3] >> (7 - (bit & 7))) & 1 : 0; bit++; return v; };
        const un = (k) => { let v = 0; for (let i = 0; i < k; i++) v = (v << 1) | u1(); return v; };
        const ue = () => { let z = 0; while (bit < total && u1() === 0) z++; if (z === 0) return 0; return ((1 << z) - 1) + un(z); };
        const se = () => { const k = ue(); return (k & 1) ? ((k + 1) >> 1) : -(k >> 1); };
        const profile = un(8), cons = un(8), level = un(8); ue();
        if ([100, 110, 122, 244, 44, 83, 86, 118, 128, 138, 139, 134, 135].includes(profile)) {
          const cf = ue(); if (cf === 3) u1(); ue(); ue(); u1();
          if (u1()) {
            const cnt = cf !== 3 ? 8 : 12;
            for (let i = 0; i < cnt; i++) if (u1()) {
              let last = 8, next = 8;
              for (let j = 0; j < (i < 6 ? 16 : 64); j++) { if (next) next = (last + se() + 256) % 256; last = next || last; }
            }
          }
        }
        ue(); const poct = ue();
        if (poct === 0) ue();
        else if (poct === 1) { u1(); se(); se(); const k = ue(); for (let i = 0; i < k; i++) se(); }
        ue(); u1();
        const wmb = ue() + 1, hmu = ue() + 1, fmo = u1();
        if (!fmo) u1();
        u1();
        let cl = 0, cr = 0, ct = 0, cb2 = 0;
        if (u1()) { cl = ue(); cr = ue(); ct = ue(); cb2 = ue(); }
        const w = wmb * 16 - (cl + cr) * 2;
        const h = (2 - fmo) * hmu * 16 - (ct + cb2) * 2 * (2 - fmo);
        const hex = (v) => ('0' + (v & 255).toString(16)).slice(-2);
        return { w, h, codec: 'avc1.' + hex(profile) + hex(cons) + hex(level) };
      };
      U.findSps = (b) => { let r = null; U.nalScan(b, (t, s, e) => { if (t === 7 && !r) r = b.slice(s - 1, e); }); return r; };
      U.isKey = (b) => { let k = false; U.nalScan(b, (t) => { if (t === 5) k = true; }); return k; };
      Module.uewMfUtil = U;
    }
    const id = ++M.n;
    const st = { codec, w, h, stride, dec: null, err: false, ready: [], codecStr: '', configured: false };
    try {
      if (codec === 0 && typeof VideoDecoder === 'function') {
        st.dec = new VideoDecoder({
            output: f => {
                let rect; try { rect = f.visibleRect; } catch (e) { rect = { x: 0, y: 0, width: f.codedWidth, height: f.codedHeight }; }
                const w = rect.width, h = rect.height, fmt = f.format;
                if (fmt !== 'I420' && fmt !== 'NV12') { if (!M.fmtLogged) { M.fmtLogged = 1; console.log('[mf] decoder output format ' + fmt + ' unsupported'); } f.close(); return; }
                let buf; try { buf = new Uint8Array(f.allocationSize({ rect })); } catch (e) { f.close(); return; }
                const item = { buf, layout: null, w, h, fmt, ts: f.timestamp, dur: f.duration || 0 };
                if (!M.outLogged) { M.outLogged = 1; console.log('[mf] output callback first frame ' + w + 'x' + h + ' fmt=' + fmt + ' ts=' + f.timestamp); }
                st.ready.push(item);
                f.copyTo(buf, { rect }).then(layout => { item.layout = layout; f.close(); }, () => { f.close(); st.err = true; });
            },
            error: e => { st.err = true; if ((M.errLogged || 0) < 4) { M.errLogged = (M.errLogged || 0) + 1; console.log('[mf] VideoDecoder error: ' + (e && e.message)); } },
        });
      } else if (codec === 2 && typeof AudioDecoder === 'function') {
        st.dec = new AudioDecoder({
            output: a => {
                try {
                  const ch = a.numberOfChannels, frames = a.numberOfFrames;
                  const buf = new Float32Array(frames * ch);
                  for (let c = 0; c < ch; c++) a.copyTo(buf.subarray(c * frames, (c + 1) * frames), { planeIndex: c, format: 'f32-planar' });
                  if (!M.aoutLogged) { M.aoutLogged = 1; console.log('[mf] audio output first: ' + frames + ' frames ' + ch + 'ch ' + a.sampleRate + 'Hz fmt=' + a.format + ' ts=' + a.timestamp + ' dur=' + a.duration); }
                  st.ready.push({ audio: true, buf, frames, ch, sr: a.sampleRate, ts: a.timestamp, dur: a.duration || 0, layout: true });
                } catch (e) { if (!M.aerrLogged) { M.aerrLogged = 1; console.log('[mf] AudioData copy error: ' + e); } }
                try { a.close(); } catch (e) {}
            },
            error: e => { st.err = true; if ((M.aerrLogged || 0) < 4) { M.aerrLogged = (M.aerrLogged || 0) + 1; console.log('[mf] AudioDecoder error: ' + (e && e.message)); } },
        });
      }
    } catch (e) { st.err = true; if (!M.errLogged) { M.errLogged = 1; console.log('[mf] decoder create failed: ' + e); } }
    M.s.set(id, st);
    if (w && h) console.log('[mf] browser decoder open codec=' + codec + ' ' + w + 'x' + h);
    return id;
  },
  uew_mf_audio_init__proxy: 'sync',
  uew_mf_audio_init__deps: ['$UTF8ToString', '$stringToNewUTF8'],
  uew_mf_audio_init__sig: 'iiiii',
  uew_mf_audio_init: function (id, sr, ch, p, n) {
    const M = Module.uewMf, st = M && M.s.get(id);
    if (!st || st.codec !== 2) return 0;
    try {
      st.sr = sr || 48000; st.ch = ch || 2;
      let asc = null;
      if (p && n) asc = HEAPU8.slice(p, p + n);
      let aot = 2;
      if (asc && asc.length) aot = (asc[0] >> 3) & 0x1f;
      if (aot === 31 && asc.length >= 2) aot = 32 + (((asc[0] & 7) << 3) | (asc[1] >> 5));
      st.codecStr = 'mp4a.40.' + aot;
      if (st.dec && !st.configured && st.dec.state !== 'closed') {
        const cfg = { codec: st.codecStr, sampleRate: st.sr, numberOfChannels: st.ch };
        if (asc && asc.length) cfg.description = asc;
        st.dec.configure(cfg);
        st.configured = true;
      }
      console.log('[mf] audio decoder configured: ' + st.codecStr + ' ' + st.sr + 'Hz ch=' + st.ch + ' asc=' + (asc ? Array.from(asc).map(function (x) { return ('0' + x.toString(16)).slice(-2); }).join('') : '-'));
      return 1;
    } catch (e) { console.log('[mf] audio configure failed: ' + e); return 0; }
  },
  uew_mf_set_extra__proxy: 'sync',
  uew_mf_set_extra__deps: ['$UTF8ToString', '$stringToNewUTF8'],
  uew_mf_set_extra__sig: 'iipi',
  uew_mf_set_extra: function (id, p, n) {
    const M = Module.uewMf, st = M && M.s.get(id);
    if (!st || !p || !n || !Module.uewMfUtil) return 0;
    try {
      const b = HEAPU8.slice(p, p + n);
      const sps = Module.uewMfUtil.findSps(b);
      if (!sps) return 0;
      const info = Module.uewMfUtil.parseSps(sps);
      st.codecStr = info.codec; st.w = info.w; st.h = info.h;
      if (st.dec && !st.configured) {
        st.dec.configure({ codec: st.codecStr, optimizeForLatency: true, avc: { format: 'annexb' } });
        st.configured = true;
      }
      console.log('[mf] extra: ' + st.codecStr + ' ' + st.w + 'x' + st.h);
      return ((st.w & 0xffff) << 16) | (st.h & 0xffff);
    } catch (e) { console.log('[mf] sps parse failed: ' + e); return 0; }
  },
  uew_mf_decode__proxy: 'sync',
  uew_mf_decode__deps: ['$UTF8ToString', '$stringToNewUTF8'],
  uew_mf_decode__sig: 'iipiii',
  uew_mf_decode: function (id, p, n, tsUs, durUs) {
    const M = Module.uewMf, st = M && M.s.get(id);
    if (!st || st.err || !st.dec) return -1;
    if (st.codec === 2) {
      try {
        if (!st.configured) { if (!M.anoCfg) { M.anoCfg = 1; console.log('[mf] audio decode before configure'); } return -1; }
        const data = HEAPU8.slice(p, p + n);
        const init = { type: 'key', timestamp: tsUs < 0 ? 0 : tsUs, data };
        if (durUs > 0) init.duration = durUs;
        st.dec.decode(new EncodedAudioChunk(init));
        if (!st.inLogged) { st.inLogged = 1; console.log('[mf] audio first input len=' + n + ' ts=' + tsUs + ' dur=' + durUs + ' hdr=' + Array.from(data.subarray(0, Math.min(8, data.length))).map(function (x) { return ('0' + x.toString(16)).slice(-2); }).join('')); }
        return 0;
      } catch (e) { if (!M.adecErr) { M.adecErr = 1; console.log('[mf] audio decode error: ' + e); } return -1; }
    }
    if (st.codec !== 0 || !st.dec || !Module.uewMfUtil) return -1;
    try {
      const data = HEAPU8.slice(p, p + n);
      const key = Module.uewMfUtil.isKey(data);
      if (!st.configured) {
        const sps = Module.uewMfUtil.findSps(data);
        if (!sps) return -1;
        const info = Module.uewMfUtil.parseSps(sps);
        st.codecStr = info.codec; st.w = info.w; st.h = info.h;
        st.dec.configure({ codec: st.codecStr, optimizeForLatency: true, avc: { format: 'annexb' } });
        st.configured = true;
        console.log('[mf] configured from stream: ' + st.codecStr + ' ' + st.w + 'x' + st.h);
      }
      const init = { type: key ? 'key' : 'delta', timestamp: tsUs < 0 ? 0 : tsUs, data };
      if (durUs > 0) init.duration = durUs;
      st.dec.decode(new EncodedVideoChunk(init));
      return 0;
    } catch (e) { st.err = true; if (!M.errLogged) { M.errLogged = 1; console.log('[mf] decode error: ' + e); } return -1; }
  },
  uew_mf_peek__proxy: 'sync',
  uew_mf_peek__deps: ['$UTF8ToString', '$stringToNewUTF8'],
  uew_mf_peek__sig: 'iip',
  uew_mf_peek: function (id, out) {
    const M = Module.uewMf, st = M && M.s.get(id);
    const f = st && st.ready.length ? st.ready[0] : null;
    if (!f || !f.layout) return 0;
    if (out) {
      out /= 4;
      if (f.audio) { HEAP32[out] = f.frames * f.ch * 2; HEAP32[out + 1] = f.ts | 0; HEAP32[out + 2] = f.dur | 0; HEAP32[out + 3] = f.frames; }
      else { HEAP32[out] = f.w; HEAP32[out + 1] = f.h; HEAP32[out + 2] = f.ts | 0; HEAP32[out + 3] = f.dur | 0; }
    }
    return 1;
  },
  uew_mf_take__proxy: 'sync',
  uew_mf_take__deps: ['$UTF8ToString', '$stringToNewUTF8'],
  uew_mf_take__sig: 'iipip',
  uew_mf_take: function (id, dst, stride, out) {
    const M = Module.uewMf, st = M && M.s.get(id);
    if (!st || !st.ready.length) return 0;
    const f = st.ready[0];
    if (!f || !f.layout) return 0;
    st.ready.shift();
    const H = HEAPU8;
    if (f.audio) {
      const b = f.buf, frames = f.frames, ch = f.ch, n = frames * ch;
      for (let i = 0; i < frames; i++) {
        for (let c = 0; c < ch; c++) {
          let v = b[c * frames + i]; v = v < -1 ? -1 : v > 1 ? 1 : v;
          const sv = Math.round(v * 32767);
          H[dst + (i * ch + c) * 2] = sv & 255; H[dst + (i * ch + c) * 2 + 1] = (sv >> 8) & 255;
        }
      }
      if (out) { out /= 4; HEAP32[out] = n * 2; HEAP32[out + 1] = f.ts | 0; HEAP32[out + 2] = f.dur | 0; HEAP32[out + 3] = frames; }
      return 1;
    }
    const L = f.layout, b = f.buf, w = f.w, h = f.h;
    const cw = (w + 1) >> 1, ch = (h + 1) >> 1;
    for (let r = 0; r < h; r++) H.set(b.subarray(L[0].offset + r * L[0].stride, L[0].offset + r * L[0].stride + w), dst + r * stride);
    const uv = dst + stride * h;
    if (f.fmt === 'I420') {
      for (let r = 0; r < ch; r++) {
        const uo = L[1].offset + r * L[1].stride, vo = L[2].offset + r * L[2].stride, d = uv + r * stride;
        for (let x = 0; x < cw; x++) { H[d + 2 * x] = b[uo + x]; H[d + 2 * x + 1] = b[vo + x]; }
      }
    } else {
      for (let r = 0; r < ch; r++) H.set(b.subarray(L[1].offset + r * L[1].stride, L[1].offset + r * L[1].stride + cw * 2), uv + r * stride);
    }
    if (out) { out /= 4; HEAP32[out] = w; HEAP32[out + 1] = h; HEAP32[out + 2] = f.ts | 0; HEAP32[out + 3] = f.dur | 0; }
    return 1;
  },
  uew_mf_pending__proxy: 'sync',
  uew_mf_pending__sig: 'ii',
  uew_mf_pending: function (id) {
    const M = Module.uewMf, st = M && M.s.get(id);
    return st && st.ready.length && st.ready[0].layout ? 1 : 0;
  },
  uew_mf_close__proxy: 'sync',
  uew_mf_close__sig: 'vi',
  uew_mf_close: function (id) {
    const M = Module.uewMf, st = M && M.s.get(id);
    if (!st) return;
    try { if (st.dec && st.dec.state !== "closed") st.dec.close(); } catch (e) {}
    M.s.delete(id);
  },
`;
s = s.slice(0, a) + blk + s.slice(b);
fs.writeFileSync(p, s);
console.log('uew_host.js MF block updated, len', s.length);
