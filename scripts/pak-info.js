// Reads the game's v12 pak directory index and answers simple questions:
//   node pak-info.js find <offset|path-substring>
const fs = require('fs');
const PAK = 'D:/02_Projects/drunken-web/game-patched/PUKEY_GODDESS_SHOT_TRICK/PUKEY_GODDESS_SHOT_TRICK/Content/Paks/PUKEY_GODDESS_SHOT_TRICK-Windows.pak';

function load() {
  const fd = fs.openSync(PAK, 'r');
  const st = fs.fstatSync(fd);
  const tail = Buffer.alloc(1024);
  fs.readSync(fd, tail, 0, 1024, st.size - 1024);
  let i = -1;
  for (let k = tail.length - 4; k >= 0; k--) if (tail.readUInt32LE(k) === 0x5A6F12E1) { i = k; break; }
  const ver = tail.readUInt32LE(i + 4);
  const indexOff = Number(tail.readBigUInt64LE(i + 8));
  const indexSize = Number(tail.readBigUInt64LE(i + 16));
  const idx = Buffer.alloc(indexSize);
  fs.readSync(fd, idx, 0, indexSize, indexOff);
  fs.closeSync(fd);
  let pos = 0;
  const fstr = (b) => {
    let n = b.readInt32LE(pos); pos += 4;
    if (n < 0) { const c = -n; const s = b.slice(pos, pos + c * 2).toString('utf16le').replace(/\0+$/, ''); pos += c * 2; return s; }
    const s = b.slice(pos, pos + n).toString('latin1').replace(/\0+$/, ''); pos += n; return s;
  };
  const mount = fstr(idx);
  pos += 4 + 8;
  const has = idx.readUInt32LE(pos); pos += 4;
  if (has) pos += 16 + 20;
  pos += 4;
  const fdOff = Number(idx.readBigUInt64LE(pos)); pos += 8;
  const fdSize = Number(idx.readBigUInt64LE(pos)); pos += 8;
  pos += 20;
  const encSize = idx.readInt32LE(pos); pos += 4;
  const enc = idx.slice(pos, pos + encSize);
  const fdb = Buffer.alloc(fdSize);
  const fd2 = fs.openSync(PAK, 'r'); fs.readSync(fd2, fdb, 0, fdSize, fdOff); fs.closeSync(fd2);
  let q = 0;
  const f2 = (b) => {
    let n = b.readInt32LE(q); q += 4;
    if (n < 0) { const c = -n; const s = b.slice(q, q + c * 2).toString('utf16le').replace(/\0+$/, ''); q += c * 2; return s; }
    const s = b.slice(q, q + n).toString('latin1').replace(/\0+$/, ''); q += n; return s;
  };
  const nd = fdb.readInt32LE(q); q += 4;
  const files = [];
  for (let d = 0; d < nd; d++) {
    const dir = f2(fdb);
    const nf = fdb.readInt32LE(q); q += 4;
    for (let f = 0; f < nf; f++) {
      const name = f2(fdb);
      const eo = fdb.readInt32LE(q); q += 4;
      let e = eo;
      const flags = enc.readUInt32LE(e); e += 4;
      const method = (flags >>> 23) & 0x3f;
      const bsizeRaw = flags & 0x3f;
      if (bsizeRaw === 0x3f) e += 4;
      let o;
      if ((flags >>> 31) & 1) { o = enc.readUInt32LE(e); e += 4; } else { o = Number(enc.readBigUInt64LE(e)); e += 8; }
      let usz;
      if ((flags >>> 30) & 1) { usz = enc.readUInt32LE(e); e += 4; } else { usz = Number(enc.readBigUInt64LE(e)); e += 8; }
      let sz;
      if (method !== 0) {
        if ((flags >>> 29) & 1) { sz = enc.readUInt32LE(e); e += 4; } else { sz = Number(enc.readBigUInt64LE(e)); e += 8; }
      } else sz = usz;
      files.push({ full: (dir + name).replace(/\0+$/, ''), o, usz, sz, method, flags });
    }
  }
  return { mount, ver, fileSize: st.size, indexOff, indexSize, files };
}

module.exports = { load, PAK };

if (require.main === module) {
  const { files, fileSize } = load();
  const cmd = process.argv[2];
  if (cmd === 'find') {
    for (const t of process.argv.slice(3)) {
      if (/^(0x[0-9a-f]+|\d+)$/i.test(t)) {
        const off = Number(t);
        const hit = files.find(f => off >= f.o && off < f.o + f.sz);
        console.log('offset', off, '->', hit ? JSON.stringify({ full: hit.full, o: hit.o, sz: hit.sz, usz: hit.usz, method: hit.method }) : 'none');
      } else {
        for (const f of files) if (f.full.includes(t)) console.log(JSON.stringify({ full: f.full, o: f.o, sz: f.sz, usz: f.usz, method: f.method }));
      }
    }
  } else if (cmd === 'mp4') {
    for (const f of files) if (/\.mp4$/i.test(f.full)) console.log(f.full, 'off=' + f.o, 'sz=' + f.sz, 'usz=' + f.usz, 'method=' + f.method, 'flags=0x' + f.flags.toString(16));
  } else {
    console.log('pak file size', fileSize, 'files', files.length);
  }
}
