const fs=require('fs');const p='builds/PUKEY_GODDESS_SHOT_TRICK/gen/funcs_0482.c';let s=fs.readFileSync(p,'latin1').replace(/\r\n/g,'\n');
if(s.includes('[P8a]')){console.log('already');process.exit(0);}
let t=s.indexOf('L_4858a40:\n'); if(t<0) throw new Error('no L_4858a40');
let t2=s.indexOf('\n',t)+1;
s=s.slice(0,t2)+'    host_log("[P8a] entry this=%llx r2=%llx f288=%x", (unsigned long long)R(1), (unsigned long long)R(2), (unsigned)LD32(R(1)+0x288ull));\n'+s.slice(t2);
// after slot 12 call: anchor 0x4858bc0ull, insert after that line
let a=s.indexOf('0x4858bc0ull'); if(a<0) throw new Error('no bc0');
let ae=s.indexOf('\n',a)+1;
s=s.slice(0,ae)+'    host_log("[P8a] after slot12 ret=%llx al=%u st40=%u", (unsigned long long)R(0), (unsigned)R(0)&0xff, (unsigned)LD32(R(4)+0x40ull));\n'+s.slice(ae);
for(const lab of ['L_4858bc8:','L_4858bd2:','L_4858bed:','L_4858cc0:','L_4858be6:']){
 let i=s.indexOf('\n'+lab+'\n'); if(i<0) throw new Error('no '+lab);
 let ie=s.indexOf('\n',i+1)+1;
 s=s.slice(0,ie)+'    host_log("[P8a] at '+lab+' r0=%llx al=%u", (unsigned long long)R(0), (unsigned)R(0)&0xff);\n'+s.slice(ie);
}
fs.writeFileSync(p,s,'latin1');console.log('patched');
