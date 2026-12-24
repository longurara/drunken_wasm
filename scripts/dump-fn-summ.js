const fs=require('fs');const dir='builds/PUKEY_GODDESS_SHOT_TRICK/gen/';const files=fs.readdirSync(dir).filter(f=>/^funcs_.*\.c$/.test(f));
const want=process.argv.slice(2);
for(const f of files){const L=fs.readFileSync(dir+f,'latin1').split('\n');
 for(let i=0;i<L.length;i++){const m=/^void (F_[0-9a-f]+)\(CPU\* __restrict c\) \{/.exec(L[i]); if(!m||!want.includes(m[1]))continue; let cnt=0;const body=[];for(let j=i+1;j<L.length&&j<i+1500;j++){if(/^void F_/.test(L[j]))break;const s=L[j];const mm=s.match(/F_[0-9a-f]+\(c\)|0x[0-9a-f]{6,}ull|host_log\("[^"]*"/g);if(mm)body.push(...mm);cnt++;}
  console.log('==== '+m[1]+' '+f+' @'+(i+1)+' lines '+cnt); console.log([...new Set(body)].slice(0,30).join(' '));
 }}
