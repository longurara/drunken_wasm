const fs = require('fs');
const p = 'D:/02_Projects/drunken-web/UEWASM/runtime/web/uew_files.js';
let s = fs.readFileSync(p, 'utf8');
const a = '"[ConsoleVariables]\\nau.AudioMixerModuleName=AudioMixerXAudio2\\n[Audio]\\nAudioMixerModuleName=AudioMixerXAudio2\\n"';
const b = '"[ConsoleVariables]\\nau.AudioMixerModuleName=AudioMixerXAudio2\\nau.UseThreadedDeviceSwap=0\\nau.DisableDeviceSwap=1\\n[Audio]\\nAudioMixerModuleName=AudioMixerXAudio2\\n"';
if (s.includes(a)) { s = s.replace(a, b); fs.writeFileSync(p, s); console.log('updated override config'); }
else if (s.includes('au.UseThreadedDeviceSwap')) console.log('already');
else console.log('anchor not found');
