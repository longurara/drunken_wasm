const fs=require('fs');const p='builds/PUKEY_GODDESS_SHOT_TRICK/gen/funcs_0482.c';let s=fs.readFileSync(p,'latin1').replace(/\r\n/g,'\n');
if(s.includes('[DEV%02d]')){console.log('already');process.exit(0);}
const a='host_log("[P8b] this=%llx';
let i=s.indexOf(a); if(i<0) throw new Error('no P8b');
let le=s.indexOf('\n',i)+1;
s=s.slice(0,le)+'    { uint64_t d_ = LD64(R(1)+0x280ull); if (d_) { host_log("[DEV] sub=%llx", (unsigned long long)d_); for (int i_ = 0; i_ < 22; i_++) host_log("[DEV%02x] %llx", i_ * 8, (unsigned long long)LD64(d_ - 8 + i_ * 8)); } }\n'+s.slice(le);
fs.writeFileSync(p,s,'latin1');console.log('patched');
