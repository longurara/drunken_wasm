const fs=require('fs');const b=fs.readFileSync('builds/PUKEY_GODDESS_SHOT_TRICK/image.bin');const base=0x400000;
const kw=new RegExp(process.argv[2]||'Audio','i');const minlen=+(process.argv[3]||6);
let out=[];let i=0;const seen=new Set();
// scan utf16le printable runs
let start=-1;let s='';
for(let p=0;p+1<b.length;p+=2){const c=b.readUInt16LE(p);if(c>=32&&c<127){if(start<0){start=p;s='';}s+=String.fromCharCode(c);}else{if(start>=0){if(s.length>=minlen&&kw.test(s)){out.push([base+start,s]);}start=-1;}}}
for(const [a,t] of out){console.log('0x'+a.toString(16),JSON.stringify(t.slice(0,160)));}
console.error('count',out.length);
