const fs=require('fs');const dir='builds/PUKEY_GODDESS_SHOT_TRICK/gen/';const files=fs.readdirSync(dir).filter(f=>/^funcs_.*\.c$/.test(f));
const name=process.argv[2];const from=+(process.argv[3]||0);const n=+(process.argv[4]||200);
for(const f of files){const L=fs.readFileSync(dir+f,'latin1').split('\n');
 for(let i=0;i<L.length;i++){if(L[i].startsWith('void '+name+'(CPU* __restrict c) {')){
  console.log('==== '+name+' '+f+' @'+(i+1));
  for(let j=i+from;j<i+from+n&&j<L.length;j++){ if(j>i&&/^void F_/.test(L[j]))break; let s=L[j].replace(/c->r\[[^\]]+\] = r\d+_;.*$/,'').replace(/^    \}/,'        }'); if(s.length>200)s=s.slice(0,200); console.log((j+1)+': '+s); }
  process.exit(0);
 }}}
console.log('not found');
