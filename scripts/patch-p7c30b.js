const fs=require('fs');const p='builds/PUKEY_GODDESS_SHOT_TRICK/gen/funcs_0482.c';let s=fs.readFileSync(p,'latin1').replace(/\r\n/g,'\n');
if(s.includes('[P7c30b]')){console.log('already');process.exit(0);}
// entry of F_4857c30
let fn=s.indexOf('void F_4857c30(CPU* __restrict c) {'); if(fn<0) throw new Error('no fn');
let le=s.indexOf('\n',s.indexOf('L_4857c30:',fn))+1;
s=s.slice(0,le)+'    host_log("[P7c30b] entry this=%llx r2=%llx r8=%llx f18=%x f80=%x f288=%x", (unsigned long long)R(1), (unsigned long long)R(2), (unsigned long long)R(8), (unsigned)LD32(R(1)+0x18ull), (unsigned)LD32(R(1)+0x80ull), (unsigned)LD32(R(1)+0x288ull));\n'+s.slice(le);
for(const lab of ['L_4857d0b:','L_4857cad:','L_4857c67:','L_4857c5c:']){
 let i=s.indexOf('\n'+lab+'\n',fn); if(i<0) throw new Error('no '+lab);
 let e=s.indexOf('\n',i+1)+1;
 s=s.slice(0,e)+'    host_log("[P7c30b] at '+lab+' r0=%llx r7=%d", (unsigned long long)R(0), (int)(uint32_t)R(7));\n'+s.slice(e);
}
// P8a40 at L_4858bd2 detail
let pd=s.indexOf('[P8a] at L_4858bd2'); let pdl=s.lastIndexOf('\n',pd)+1; let pde=s.indexOf('\n',pd)+1;
s=s.slice(0,pde)+'    host_log("[P8a] bd2 this=%llx f18=%x f80=%x f68=%x", (unsigned long long)R(3), (unsigned)LD32(R(3)+0x18ull), (unsigned)LD32(R(3)+0x80ull), (unsigned)LD32(R(3)+0x68ull));\n'+s.slice(pde);
fs.writeFileSync(p,s,'latin1');console.log('patched');
