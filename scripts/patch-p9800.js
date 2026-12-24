const fs=require('fs');const p='builds/PUKEY_GODDESS_SHOT_TRICK/gen/funcs_0482.c';let s=fs.readFileSync(p,'latin1').replace(/\r\n/g,'\n');
if(s.includes('[P9800]')){console.log('already');process.exit(0);}
function lineEndAfter(idx){const e=s.indexOf('\n',idx);return e+1;}
let i=s.indexOf('L_4859800:\n'); if(i<0) throw new Error('no L_4859800');
let e=lineEndAfter(i);
s=s.slice(0,e)+'    host_log("[P9800] enter this=%llx arg2=%llx v268=%llx ch=%u f40=%u", (unsigned long long)R(1), (unsigned long long)R(2), (unsigned long long)LD64(R(1)+0x268), (unsigned)LD32(R(1)+0x84), (unsigned)LD32(R(1)+0x40));\n'+s.slice(e);
let tgt=s.indexOf('0x4859854ull'); if(tgt<0) throw new Error('no 4859854');
let k=s.lastIndexOf('    R(0) = LD64((R(1)));\n', tgt); if(k<0||tgt-k>500) throw new Error('no vcall anchor '+(tgt-k));
s=s.slice(0,k)+'    host_log("[P9800] vcall obj=%llx vptr=%llx tgt=%llx buf=%llx bytes=%u", (unsigned long long)R(1), (unsigned long long)LD64(R(1)), (unsigned long long)LD64(LD64(R(1))+0xa8ull), (unsigned long long)LD64(R(4)+0x28ull), (unsigned)LD32(R(4)+0x24ull));\n'+s.slice(k);
let r=s.indexOf('\nL_4859864:\n'); if(r<0) throw new Error('no L_4859864');
let r2=s.indexOf('\n', r+1)+1;
s=s.slice(0,r2)+'    host_log("[P9800] returned %llx st68=%u", (unsigned long long)R(0), (unsigned)LD32(R(3)+0x68ull));\n'+s.slice(r2);
let t=s.indexOf('L_48596d0:\n'); if(t<0) throw new Error('no L_48596d0');
let t2=lineEndAfter(t);
s=s.slice(0,t2)+'    host_log("[P96d0] StartAudioStream this=%llx v268=%llx st138=%llx st68=%u", (unsigned long long)R(1), (unsigned long long)LD64(R(1)+0x268), (unsigned long long)LD64(R(1)+0x138), (unsigned)LD32(R(1)+0x68));\n'+s.slice(t2);
fs.writeFileSync(p,s,'latin1');console.log('patched');
