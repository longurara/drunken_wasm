// Copies the original game executable into the working copy and applies the allocator seeding patch
// that lets UE 5.8's MallocBinned3 fit inside the wasm guest's 4 GB memory (12 immediate fields:
// 0x7FFFFFFF -> 0x03FFFFFF, i.e. 48 x 32 MB arenas = 1.5 GB instead of 48 x 1 GB = 48 GB).
// The game's peak guest memory with this is ~2.83 GB (see reports/mem4g-full); the 8192 MB build needed
// 0x0FFFFFFF (48 x 128 MB) and peaked at ~7.45 GB.
//
// usage: node patch-exe.js <original-game-root> <patched-game-root>
const fs = require('fs');
const path = require('path');

const srcRoot = process.argv[2] || 'D:/02_Projects/drunken-web/PUKEY_GODDESS_SHOT_TRICK';
const dstRoot = process.argv[3] || 'D:/02_Projects/drunken-web/game-patched/PUKEY_GODDESS_SHOT_TRICK';
const rel = 'PUKEY_GODDESS_SHOT_TRICK/Binaries/Win64/PUKEY_GODDESS_SHOT_TRICK-Win64-Shipping.exe';
const src = path.join(srcRoot, rel);
const dst = path.join(dstRoot, rel);

// File offsets of the 4th (most significant) immediate byte of `mov r32, 0x7FFFFFFF` in the
// MallocBinned3 setup functions. Each site is checked to be ff ff ff 7f at offset-3..offset.
const sites = [
  0x11aca7f, 0x11acbd8, 0x11ace66, 0x11acfc4,
  0x11af6a7, 0x11af734, 0x11af990, 0x11afde2,
  0x11b104a, 0x11b17d0, 0x11b1833, 0x11b1c36,
];

fs.mkdirSync(path.dirname(dst), { recursive: true });
const b = Buffer.from(fs.readFileSync(src));
for (const off of sites) {
  if (b.subarray(off - 3, off + 1).toString('hex') !== 'ffffff7f')
    throw new Error(`unexpected bytes at 0x${off.toString(16)}: ${b.subarray(off - 3, off + 1).toString('hex')}`);
  b[off] = 0x03;
}
fs.writeFileSync(dst, b);
console.log(`wrote ${dst} (${b.length} bytes, ${sites.length} patches)`);
