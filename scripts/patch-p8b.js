const fs=require('fs');const p='builds/PUKEY_GODDESS_SHOT_TRICK/gen/funcs_0482.c';let s=fs.readFileSync(p,'latin1').replace(/\r\n/g,'\n');
if(s.includes('[P8b]')){console.log('already');process.exit(0);}
let t=s.indexOf('[P8a] entry this=%llx');
if(t<0) throw new Error('no P8a entry');
let ls=s.lastIndexOf('\n',t)+1;
s=s.slice(0,ls)+'    host_log("[P8b] this=%llx vptr=%llx t60=%llx t68=%llx t1a0=%llx t150=%llx", (unsigned long long)R(1), (unsigned long long)LD64(R(1)), (unsigned long long)LD64(LD64(R(1))+0x60ull), (unsigned long long)LD64(LD64(R(1))+0x68ull), (unsigned long long)LD64(LD64(R(1))+0x1a0ull), (unsigned long long)LD64(LD64(R(1))+0x150ull));\n'+s.slice(ls);
fs.writeFileSync(p,s,'latin1');console.log('patched');
