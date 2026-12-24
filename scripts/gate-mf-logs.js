const fs=require('fs');const p='UEWASM/runtime/web/uew_host.js';let s=fs.readFileSync(p,'utf8');
const anchor="const M = Module.uewMf || (Module.uewMf = { n: 0, s: new Map() });";
if(!s.includes('M.dbg =')){
  if(!s.includes(anchor)) throw new Error('no anchor');
  s=s.replace(anchor, anchor+"\n    if (M.dbg === undefined) M.dbg = typeof location !== 'undefined' && /[?&]mfdebug=1(&|$)/.test(location.search);");
}
let n=0;
s=s.replace(/console\.log\('\[mf\]/g, ()=>{n++;return "if (M && M.dbg) console.log('[mf]";});
// gate the one [mf] log in uew_mf_audio_init etc. all have M variable; check remaining ungated [mf]
let rem=0;for(const line of s.split('\n')) if(line.includes("console.log('[mf]")||line.includes('console.log("[mf]')) if(!line.includes('M.dbg')) {rem++;console.log('REMAIN:',line.trim().slice(0,140));}
fs.writeFileSync(p,s);console.log('gated',n,'remaining',rem);
