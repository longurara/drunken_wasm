const fs=require('fs');const dir='builds/PUKEY_GODDESS_SHOT_TRICK/gen/';const files=fs.readdirSync(dir).filter(f=>/^funcs_.*\.c$/.test(f));
const names=process.argv.slice(2);
const map={};
for(const f of files){const L=fs.readFileSync(dir+f,'latin1').split('\n');let cur='';
 for(let i=0;i<L.length;i++){const m=/^void (F_[0-9a-f]+)\(CPU\* __restrict c\) \{/.exec(L[i]); if(m){cur=m[1];continue;}
  for(const n of names){ if(cur&&L[i].includes(' '+n+'(c)')){ (map[n]=map[n]||[]).push(f+':'+(i+1)+' in '+cur); } }
 }}
for(const n of names){ console.log('== callers of '+n+': '+((map[n]||[]).length)); for(const x of (map[n]||[]).slice(0,30)) console.log('  '+x); }
