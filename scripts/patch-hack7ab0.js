const fs=require('fs');const p='builds/PUKEY_GODDESS_SHOT_TRICK/gen/funcs_0482.c';let s=fs.readFileSync(p,'latin1').replace(/\r\n/g,'\n');
if(s.includes('[HACK7ab0]')){console.log('already');process.exit(0);}
const p7=s.indexOf('[P7acb]'); if(p7<0) throw new Error('no P7acb');
const a='R(1) = (uint32_t)(LD32((R(0)+0x8ull)));';
let i=s.indexOf(a,p7); if(i<0) throw new Error('no anchor');
const st=s.indexOf('ST32((R(7)), (uint64_t)(uint32_t)R(1));', i); if(st<0||st-i>600) throw new Error('no st '+st+' '+i);
s=s.slice(0,st)+'host_log("[HACK7ab0] val before=%u", (unsigned)R(1)); if ((uint32_t)R(1) == 0) R(1) = 48000;\n    '+s.slice(st);
fs.writeFileSync(p,s,'latin1');console.log('patched');
