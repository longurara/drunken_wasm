const fs=require('fs');const p='builds/PUKEY_GODDESS_SHOT_TRICK/gen/funcs_0482.c';let s=fs.readFileSync(p,'latin1').replace(/\r\n/g,'\n');
if(s.includes('[P73d0]')){console.log('already');process.exit(0);}
let t=s.indexOf('L_48573d0:\n'); if(t<0) throw new Error('no L_48573d0');
let t2=s.indexOf('\n',t)+1;
s=s.slice(0,t2)+'    host_log("[P73d0] enter obj=%llx vptr=%llx t38=%llx r2=%llx r8=%llx r9=%llx f18=%u", (unsigned long long)R(1), (unsigned long long)LD64(R(1)), (unsigned long long)LD64(LD64(R(1))+0x38ull), (unsigned long long)R(2), (unsigned long long)R(8), (unsigned long long)R(9), (unsigned)LD32(R(2)+0x18ull));\n'+s.slice(t2);
let u=s.indexOf('0x485742bull'); if(u<0) throw new Error('no 742b');
let ue=s.indexOf('\n',s.indexOf('\n',u)+1)+1; // line after the call line
s=s.slice(0,ue)+'    host_log("[P73d0] ret=%llx out=%llx", (unsigned long long)R(0), (unsigned long long)LD64(R(4)+0x50ull));\n'+s.slice(ue);
// probe L_4858c03 result
let v=s.indexOf('L_4858c03:\n'); if(v<0) throw new Error('no 8c03');
let ve=s.indexOf('\n',v)+1;
s=s.slice(0,ve)+'    host_log("[P8a40] at c03 this=%llx r0=%llx v258=%llx vptr258=%llx t1a0=%llx", (unsigned long long)R(3), (unsigned long long)R(0), (unsigned long long)LD64(R(3)+0x258ull), (unsigned long long)(LD64(R(3)+0x258ull)?LD64(LD64(R(3)+0x258ull)):0), (unsigned long long)(LD64(R(3)+0x258ull)?LD64(LD64(LD64(R(3)+0x258ull))+0x1a0ull):0));\n'+s.slice(ve);
let w=s.indexOf('0x4858c23ull'); if(w<0) throw new Error('no 8c23');
let we=s.indexOf('\n',s.indexOf('\n',w)+1)+1;
s=s.slice(0,we)+'    host_log("[P8a40] after 73d0 ret=%llx v260=%llx", (unsigned long long)R(0), (unsigned long long)LD64(R(3)+0x260ull));\n'+s.slice(we);
fs.writeFileSync(p,s,'latin1');console.log('patched');
