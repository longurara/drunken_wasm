const fs=require('fs');const dir='builds/PUKEY_GODDESS_SHOT_TRICK/gen/';const files=fs.readdirSync(dir).filter(f=>/^funcs_.*\.c$/.test(f));
const name=process.argv[2];const maxLines=+(process.argv[3]||400);
for(const f of files){const L=fs.readFileSync(dir+f,'latin1').split(/\r?\n/);
 const s=L.findIndex(x=>x.startsWith('void '+name+'(CPU* __restrict c) {'));
 if(s<0) continue;
 let e=s;while(e<L.length&&!/^}/.test(L[e]))e++;
 console.log('==== '+name+' '+f+' @'+(s+1)+'..'+(e+1));
 for(let j=s;j<=e && j<s+maxLines;j++){
  let x=L[j];
  if(x.includes('rt_call_ic')){
    const mm=x.match(/uint64_t t_ = ([^;]+);/);
    let regs=[];for(let k=Math.max(s,j-12);k<j;k++){const m=/R\((\d+)\) = ([^;]+);/.exec(L[k]);if(m)regs.push('R'+m[1]+'='+m[2]);}
    x='  VCALL '+(mm?mm[1]:'?')+' | '+regs.slice(-6).join(' ');
  } else {
    const cm=x.match(/(F_[0-9a-f]+)\(c\);/);
    if(cm) x='  CALL '+cm[1];
    else if(x.includes('host_log')) continue;
    else if(/^    \{ uint64_t a_ =/.test(x)&&j+4<e){ const m=x.match(/= (0x[0-9a-f]+)ull/); if(m){x='  ADD/SUB '+m[1];} }
  }
  if(x.length>200)x=x.slice(0,200);
  if(!/^\s*(\}|FL\(|\{|\/\/)/.test(x) || x.includes('CALL') || x.includes('VCALL') || /^[A-Z]?\w*L_[0-9a-f]+:/.test(x)) console.log((j+1)+': '+x);
 }
 process.exit(0);
}
console.log('not found');
