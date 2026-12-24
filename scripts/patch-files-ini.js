const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/UEWASM/runtime/web/uew_files.js';
let s = fs.readFileSync(p, 'utf8');
if (!s.includes('F.addVirtual')) {
  s = s.replace(`  F.lookup = p => {`,
`  // synthetic files (config overrides, patches) layered over the game data; ?file=... style add-ons hook in here
  F.addVirtual = (path, text) => {
    const bytes = new TextEncoder().encode(text);
    const f = { id: F.files.length, size: bytes.length, mtime: 0, stub: false, z: false, mem: bytes };
    F.files.push(f);
    F.byPath.set(norm(path), f);
    let p = path.replace(/\\\\/g, "/");
    for (;;) { const i = p.lastIndexOf("/"); if (i <= 0) break; p = p.slice(0, i); const k = norm(p); if (!F.dirs.has(k)) F.dirs.set(k, new Map()); }
    return f;
  };
  F.lookup = p => {`);
  s = s.replace(`  async function download(f, b) {
    if (f.stub) return new Uint8Array(Math.min(BLOCK, f.size - b * BLOCK));`,
`  async function download(f, b) {
    if (f.mem) return f.mem.slice(b * BLOCK, Math.min(f.size, (b + 1) * BLOCK));
    if (f.stub) return new Uint8Array(Math.min(BLOCK, f.size - b * BLOCK));`);
  // apply overrides after index load (before boot starts reading)
  s = s.replace(`  F.boot = () => {`,
`  F.boot = () => {
    try {
      const q = new URLSearchParams(location.search);
      if (q.get("audiox2")) {
        F.addVirtual("/game/Users/Player/AppData/Local/PUKEY_GODDESS_SHOT_TRICK/Saved/Config/Windows/Engine.ini",
          "[ConsoleVariables]\\nau.AudioMixerModuleName=AudioMixerXAudio2\\n[Audio]\\nAudioMixerModuleName=AudioMixerXAudio2\\n");
        console.log("[files] virtual config override: AudioMixerXAudio2");
      }
    } catch (e) { console.log("[files] override failed: " + e); }`);
  fs.writeFileSync(p, s);
  console.log('patched uew_files.js:', s.includes('F.addVirtual'), s.includes('if (f.mem) return'), s.includes('audiox2'));
} else console.log('already');
