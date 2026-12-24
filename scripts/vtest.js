// standalone WebCodecs VideoDecoder latency probe: extracts H.264 track from an mp4 served over http and
// feeds samples with several VideoDecoderConfig variants, logging when outputs arrive.
setTimeout(async () => {
  const log = (...a) => console.log('[vtest] ' + a.join(' '));
  try {
    const MP4 = 'T_PRERENDER_OP_EN.mp4';
    const ab = await (await fetch(MP4)).arrayBuffer();
    const dv = new DataView(ab); const u8 = new Uint8Array(ab);
    const str = (p, n) => String.fromCharCode.apply(null, u8.subarray(p, p + n));
    const boxes = (start, end) => { const r = []; let p = start; while (p + 8 <= end) { let sz = dv.getUint32(p); const ty = str(p + 4, 4); let hdr = 8; if (sz === 1) { sz = Number(dv.getBigUint64(p + 8)); hdr = 16; } if (sz === 0) sz = end - p; r.push({ ty, p, sz, d: p + hdr }); p += sz; } return r; };
    const child = (b, ty) => boxes(b.d, b.p + b.sz).find(x => x.ty === ty);
    const root = boxes(0, u8.length);
    const moov = root.find(b => b.ty === 'moov');
    let track = null;
    for (const trak of boxes(moov.d, moov.p + moov.sz).filter(b => b.ty === 'trak')) {
      const mdia = child(trak, 'mdia'), hdlr = child(mdia, 'hdlr');
      if (str(hdlr.d + 8, 4) !== 'vide') continue;
      const minf = child(mdia, 'minf'), stbl = child(minf, 'stbl');
      const stsd = child(stbl, 'stsd');
      const avc1 = boxes(stsd.d + 8, stsd.p + stsd.sz).find(b => b.ty === 'avc1' || b.ty === 'avc3');
      let avcC = null; let w = 0, h = 0;
      if (avc1) {
        w = dv.getUint16(avc1.d + 24); h = dv.getUint16(avc1.d + 26);
        avcC = boxes(avc1.d + 78, avc1.p + avc1.sz).find(b => b.ty === 'avcC');
      }
      const sz = child(stbl, 'stsz'); const n = dv.getUint32(sz.d + 8); const sizes = [];
      for (let i = 0; i < n; i++) sizes.push(dv.getUint32(sz.d + 12 + 4 * i));
      const stsc = child(stbl, 'stsc'); const ns = dv.getUint32(stsc.d + 4); const sc = [];
      for (let i = 0; i < ns; i++) sc.push([dv.getUint32(stsc.d + 8 + 12 * i), dv.getUint32(stsc.d + 12 + 12 * i), dv.getUint32(stsc.d + 16 + 12 * i)]);
      const stco = boxes(stbl.d, stbl.p + stbl.sz).find(b => b.ty === 'stco' || b.ty === 'co64');
      const nc = dv.getUint32(stco.d + 4); const co = [];
      for (let i = 0; i < nc; i++) co.push(stco.ty === 'stco' ? dv.getUint32(stco.d + 8 + 4 * i) : Number(dv.getBigUint64(stco.d + 8 + 8 * i)));
      const stts = child(stbl, 'stts'); const nt = dv.getUint32(stts.d + 4); const durs = [];
      for (let i = 0; i < nt; i++) { const c = dv.getUint32(stts.d + 8 + 8 * i), d = dv.getUint32(stts.d + 12 + 8 * i); for (let j = 0; j < c; j++) durs.push(d); }
      const mdhd = child(mdia, 'mdhd');
      let timescale = dv.getUint32(mdhd.d + 12); // v0
      // chunks -> sample offsets
      const samples = [];
      let si = 0;
      for (let ci = 0; ci < nc; ci++) {
        let per = 0;
        for (let k = 0; k < sc.length; k++) if (sc[k][0] <= ci + 1) per = sc[k][1];
        let off = co[ci];
        for (let k = 0; k < per && si < n; k++, si++) { samples.push({ off, size: sizes[si], dur: durs[si] || 0 }); off += sizes[si]; }
      }
      track = { avcC: avcC ? u8.slice(avcC.d, avcC.p + avcC.sz) : null, w, h, samples, timescale };
      break;
    }
    if (!track) { log('no video track'); return; }
    const c = track.avcC;
    const hex = v => ('0' + v.toString(16)).slice(-2);
    const codec = 'avc1.' + hex(c[1]) + hex(c[2]) + hex(c[3]);
    log('track ' + track.w + 'x' + track.h + ' ' + codec + ' samples=' + track.samples.length + ' timescale=' + track.timescale + ' firstSize=' + track.samples[0].size + ' secondSize=' + track.samples[1].size);
    // build annex-b per sample
    const annex = (s) => {
      const out = []; let p = s.off; const e = s.off + s.size;
      while (p + 4 <= e) { let len = dv.getUint32(p); p += 4; if (len <= 0 || p + len > e) break; out.push(0, 0, 0, 1); for (let i = 0; i < len; i++) out.push(u8[p + i]); p += len; }
      return new Uint8Array(out);
    };
    const isKey = (b) => { for (let i = 0; i + 4 < b.length; i++) if (b[i] === 0 && b[i + 1] === 0 && b[i + 2] === 0 && b[i + 3] === 1 && (b[i + 4] & 0x1f) === 5) return true; return false; };
    const variants = [
      { name: 'optlat', cfg: { codec, optimizeForLatency: true, avc: { format: 'annexb' } } },
      { name: 'default', cfg: { codec, avc: { format: 'annexb' } } },
      { name: 'sw-optlat', cfg: { codec, optimizeForLatency: true, hardwareAcceleration: 'prefer-software', avc: { format: 'annexb' } } },
    ];
    for (const v of variants) {
      await new Promise(async (resolve) => {
        const t0 = performance.now(); let ins = 0, outs = 0; let done = false;
        let dec;
        try { dec = new VideoDecoder({
          output: f => { outs++; log(v.name + ' OUT#' + outs + ' ts=' + f.timestamp + ' fmt=' + f.format + ' ' + f.codedWidth + 'x' + f.codedHeight + ' at ' + Math.round(performance.now() - t0) + 'ms (fed ' + ins + ')'); if (outs === 3) { done = true; try { dec.close(); } catch (e) {} resolve(); } f.close(); },
          error: e => { log(v.name + ' ERROR ' + (e && e.message)); if (!done) { done = true; resolve(); } }
        }); } catch (e) { log(v.name + ' create failed ' + e); resolve(); return; }
        try { const sup = await VideoDecoder.isConfigSupported(v.cfg); log(v.name + ' supported=' + sup.supported); } catch (e) {}
        try { dec.configure(v.cfg); } catch (e) { log(v.name + ' configure failed ' + e); resolve(); return; }
        let ts = 0;
        for (let i = 0; i < Math.min(track.samples.length, 14); i++) {
          const s = track.samples[i];
          const data = annex(s);
          const dur = track.timescale ? Math.round(s.dur * 1e6 / track.timescale) : 0;
          const tsUs = track.timescale ? Math.round((ts) * 1e6 / track.timescale) : i * 41666;
          ts += s.dur;
          try { dec.decode(new EncodedVideoChunk({ type: isKey(data) ? 'key' : 'delta', timestamp: tsUs, duration: dur, data })); ins++; } catch (e) { log(v.name + ' decode failed at ' + i + ': ' + e); break; }
          if (v.name === 'sw-optlat' && i === 0) await new Promise(r => setTimeout(r, 50));
        }
        log(v.name + ' fed ' + ins + ' samples, q=' + dec.decodeQueueSize + ' outs=' + outs + ' at ' + Math.round(performance.now() - t0) + 'ms');
        setTimeout(() => { if (!done) { done = true; log(v.name + ' timeout outs=' + outs); try { dec.close(); } catch (e) {} resolve(); } }, 2500);
      });
    }
  } catch (e) { log('EXC ' + e + '\n' + (e && e.stack)); }
}, 600);
