const fs=require('fs');const p='builds/PUKEY_GODDESS_SHOT_TRICK/gen/funcs_0482.c';let s=fs.readFileSync(p,'latin1').replace(/\r\n/g,'\n');
if(s.includes('[P7acb]')){console.log('already');process.exit(0);}
let t=s.indexOf('\nL_4857acb:\n'); if(t<0) throw new Error('no L_4857acb');
let te=s.indexOf('\n',t+1)+1;
s=s.slice(0,te)+'    host_log("[P7acb] devobj=%llx vptr=%llx f0=%llx f8=%x fc=%x f10=%x f14=%x f18=%llx f20=%llx", (unsigned long long)R(0), (unsigned long long)LD64(R(0)), (unsigned long long)LD64(R(0)), (unsigned)LD32(R(0)+8), (unsigned)LD32(R(0)+0xc), (unsigned)LD32(R(0)+0x10), (unsigned)LD32(R(0)+0x14), (unsigned long long)LD64(R(0)+0x18), (unsigned long long)LD64(R(0)+0x20));\n'+s.slice(te);
// probe F_48576e0 entry
let u=s.indexOf('\nL_48576e0:\n'); if(u>=0){let e=s.indexOf('\n',u+1)+1; s=s.slice(0,e)+'    host_log("[P76e0] enter this=%llx f280=%llx vptr=%llx", (unsigned long long)R(1), (unsigned long long)LD64(R(1)+0x280ull), (unsigned long long)LD64(R(1)));\n'+s.slice(e);}
fs.writeFileSync(p,s,'latin1');console.log('patched');
