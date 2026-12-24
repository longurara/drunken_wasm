const fs=require('fs');const p='builds/PUKEY_GODDESS_SHOT_TRICK/gen/funcs_0482.c';let s=fs.readFileSync(p,'latin1').replace(/\r\n/g,'\n');
if(s.includes('[P7c30]')){console.log('already');process.exit(0);}
const fn=s.indexOf('void F_4857c30(CPU* __restrict c) {');
if(fn<0) throw new Error('no fn');
const a='R(2) = (uint32_t)(LD32((R(5)+0xffffffffffffffc7ull)));';
let i=s.indexOf(a,fn); if(i<0) throw new Error('no anchor');
let le=s.indexOf('\n',i)+1;
s=s.slice(0,le)+'    host_log("[P7c30] r7=%d out8=%u out0=%llx out12=%u", (int)R(7), (unsigned)LD32(R(5)+0xffffffffffffffc7ull), (unsigned long long)LD64(R(5)+0xffffffffffffffbfull), (unsigned)LD32(R(5)+0xffffffffffffffcbull));\n    if (LD32(R(5)+0xffffffffffffffc7ull) == 0) ST32(R(5)+0xffffffffffffffc7ull, 192000);\n'+s.slice(le);
fs.writeFileSync(p,s,'latin1');console.log('patched');
