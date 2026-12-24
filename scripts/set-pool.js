const fs=require('fs');const p='builds/PUKEY_GODDESS_SHOT_TRICK/gen/funcs_0074.c';
const hex=process.argv[2]||'7ffffff'; // new constant after 0x, e.g. 7ffffff for 64MB/class (3GB total)
const fns=['F_15ad3a0','F_15b00a0','F_15b00e0','F_15b07c0','F_15b17e0','F_15b2190','F_15b2620'];
let s=fs.readFileSync(p,'latin1');
let n=0;
for(const fn of fns){
  const i=s.indexOf('void '+fn+'(CPU* __restrict c) {'); if(i<0) throw new Error('no '+fn);
  let e=s.indexOf('\n}\n',i); if(e<0) e=s.length;
  let body=s.slice(i,e);
  const b2=body.replace(/0xfffffffull/g, '0x'+hex+'ull');
  n += (body.match(/0xfffffffull/g)||[]).length;
  s=s.slice(0,i)+b2+s.slice(e);
}
fs.writeFileSync(p,s,'latin1');console.log('replaced',n,'with 0x'+hex);
