const fs=require('fs');const b=fs.readFileSync('builds/PUKEY_GODDESS_SHOT_TRICK/image.bin');const base=0x400000;
const pats=process.argv.slice(2);
for(const pat of pats){
  for(const enc of ['utf16le','latin1']){
    const u=Buffer.from(pat,enc);let p=0;let n=0;
    while((p=b.indexOf(u,p))>=0 && n<10){ console.log(pat,enc,'0x'+(base+p).toString(16)); p+=1;n++; }
  }
}
