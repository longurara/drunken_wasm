param(
  [string]$Name = "cap-trace-3",
  [int]$Seconds = 238
)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$cli = Join-Path $root "UEWASM\rustlift\target\release\uewasm-cli.exe"
$web = Join-Path $root "builds\PUKEY_GODDESS_SHOT_TRICK\web"
$report = Join-Path $root "reports\$Name"

$js = @'
const c=()=>document.getElementById('canvas');
const mv=(dx,dy)=>{c().dispatchEvent(new MouseEvent('mousemove',{bubbles:true,clientX:640,clientY:360,movementX:dx,movementY:dy})); console.log('[mv] '+dx+','+dy);};
for(const [t,dx,dy] of [[147500,-50,-67],[150500,3,-12],[158500,0,62]]){ setTimeout(()=>mv(dx,dy),t); }
const sc=(x,y,lag)=>{ const cv=c(); if(!cv) return; cv.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,clientX:x,clientY:y,movementX:0,movementY:0})); setTimeout(()=>{ const v=c(); if(!v) return; v.dispatchEvent(new MouseEvent('mousedown',{bubbles:true,clientX:x,clientY:y,button:0,buttons:1})); setTimeout(()=>window.dispatchEvent(new MouseEvent('mouseup',{bubbles:true,clientX:x,clientY:y,button:0,buttons:0})),lag||70); },lag||70); };
const fixed=[[105000,1080,585],[108000,1080,585],[111000,1080,585],[114000,1080,585],[131000,1080,700],[137000,990,670],[145000,1095,780],[191000,640,470],[196000,640,633],[201000,640,633]];
for(const p of fixed) setTimeout(()=>{ sc(p[1],p[2]); console.log('[bot] fixed '+p[0]+' '+p[1]+','+p[2]); },p[0]);
window.uewKeepShaders = true;
window.uewCaptureBufCount = 6;
window.uewCaptureFrame = 1;
window.uewCapturePixels = [[640,250],[380,150],[640,560]];
window.uewCapturePixelsFmt = ['rgba16float','rgb10a2unorm','bgra8unorm','rgba8unorm','bgra8unorm-srgb','rgba8unorm-srgb'];
window.uewCaptureTex = [];
setTimeout(()=>{ try{ window.uewCaptureFrame = (Module.uewg.frames|0) + 4; console.log('[cap] requested at frames='+(Module.uewg.frames|0)+' target='+window.uewCaptureFrame); }catch(e){ console.log('[cap] req err '+e.message); } }, 202000);
const r3=x=>Math.round(x*1000)/1000;
function fmtRes(res){ if(!res) return ''; const out=[]; for(const grp of res){ if(!grp) continue; const parts=[]; for(const x of grp){ if(typeof x!=='string') continue; const m=/^(\d+)#(.+)$/.exec(x); if(!m) continue; const b=+m[1], v=m[2]; if(v[0]==='t'){ const o=Module.uewg.o[+v.slice(1)]; parts.push(b+':'+v+'('+(o?o.format+','+o.width+'x'+o.height:'?')+')'); } else if(v[0]==='b' && v.length>1){ const o=Module.uewg.o[+v.slice(1)]; parts.push(b+':'+v+(o?'('+o.size+')':'')); } } if(parts.length) out.push(parts.join(' ')); } return out.join(' || '); }
function dumpShader(tag,id){ try{ if(!id){ console.log('[sh] '+tag+' id=0'); return; } const kp=Module.uewg.keptShaders||{}; const code=kp[id]||(Module.uewg.prof&&Module.uewg.prof.shaders.get(id)); if(!code){ console.log('[sh] '+tag+' id='+id+' notfound'); return; } console.log('[sh] '+tag+' id='+id+' len='+code.length); const esc=code.replace(/\r/g,'').replace(/\n/g,'\\n'); const lim=Math.min(esc.length,24000); for(let i=0;i<lim;i+=1400) console.log('[w-'+tag+'-'+Math.floor(i/1400)+'] '+esc.slice(i,i+1400)); if(esc.length>lim) console.log('[sh] '+tag+' truncated at '+lim); }catch(e){ console.log('[sh] err '+e.message); } }
function makeThumb(srcCanvas,tag){ try{ const oc=document.createElement('canvas'); oc.width=320; oc.height=180; const ctx=oc.getContext('2d'); ctx.fillStyle='#404040'; ctx.fillRect(0,0,320,180); const s=Math.min(320/srcCanvas.width,180/srcCanvas.height); ctx.drawImage(srcCanvas,(320-srcCanvas.width*s)/2,(180-srcCanvas.height*s)/2,srcCanvas.width*s,srcCanvas.height*s); const u=oc.toDataURL('image/jpeg',0.72); const b=u.slice(u.indexOf(',')+1); console.log('[thumb] '+tag+' len='+b.length); for(let i=0;i<b.length;i+=1400) console.log('[th-'+tag+'-'+Math.floor(i/1400)+'] '+b.slice(i,i+1400)); }catch(e){ console.log('[thumb] err '+tag+' '+e.message); } }
function cbInfo(e,di,d){ if(!d.cbs) return; let s=''; for(const k of Object.keys(d.cbs)){ const a=d.cbs[k]; if(a.length<=80) s+=' '+k+'='+JSON.stringify(a); else if(k==='0:0'){ const sl=(x,y)=>a.slice(x*4,y*4).map(r3); s+=' cb0[152..153]='+JSON.stringify(sl(152,154))+' [160]='+JSON.stringify(sl(160,161))+' [165]='+JSON.stringify(sl(165,166))+' [168]='+JSON.stringify(sl(168,169))+' [358]='+JSON.stringify(sl(358,359)); } } if(s) console.log('[cb] e'+e+'.d'+di+s.slice(0,1100)); }
async function analyze(){ const C=Module.uewgCaptured; if(!C){ return; } const imgs=C.images;
  try{
    console.log('[cap] events='+C.events.length+' images='+imgs.length+' px='+(C.px?C.px.length:0));
    for(let i=0;i<imgs.length;i++){ const im=imgs[i]; if(!im){ console.log('[img] '+i+' null'); continue; } const w=[]; C.events.forEach((ev,ei)=>{ if(!ev.reads) return; ev.reads.forEach((x,xi)=>{ if(x===i) w.push(ei+':'+((ev.draws||[]).length)+(xi>0?'@'+xi:'')); }); }); console.log('[img] '+i+' t'+im.tex+' '+im.fmt+' '+im.w+'x'+im.h+' mean='+im.mean.map(r3).join(',')+' min='+im.min.map(r3).join(',')+' max='+im.max.map(r3).join(',')+' reads=['+w.join(',')+']'); }
    for(let e=0;e<C.events.length;e++){ const ev=C.events[e];
      if(ev.present!==undefined){ console.log('[ev] e'+e+' PRESENT view='+ev.present+' tex='+ev.tex); continue; }
      if(ev.draws){ const rd=(ev.reads||[]).map(x=> x===null||x===undefined?'-':('i'+x+'(t'+imgs[x].tex+','+imgs[x].fmt+','+imgs[x].w+'x'+imgs[x].h+')')).join(' '); console.log('[ev] e'+e+' draws='+ev.draws.length+' reads=['+rd+']'); const detail = e>=50 || ev.draws.length<=10 || e===18 || e===45 || e===46 || e===47 || e===48 || e===49; if(detail){ for(let di=0; di<ev.draws.length; di++){ const d=ev.draws[di]; console.log('[d] e'+e+'.d'+di+' vs='+d.vs+' ps='+d.ps+' n='+d.count+' inst='+d.instances+' idx='+(d.indexed?1:0)+' topo='+d.topo+' vp='+JSON.stringify(d.vp)+' tg='+(d.targets||[]).map(t=>t.format+':'+t.writeMask).join('|')+' res='+fmtRes(d.res).slice(0,700)); cbInfo(e,di,d); } } }
      else { console.log('[ev] e'+e+' '+JSON.stringify(ev).slice(0,300)); }
    }
    const px=C.px||[]; const byPass={}; for(const s of px){ (byPass[s.pass]=byPass[s.pass]||[]).push(s); }
    for(const pk of Object.keys(byPass).map(Number).sort((a,b)=>a-b)){ const arr=byPass[pk]; const keys=[]; const seen={}; for(const s of arr){ const k=s.kind+':'+s.x+','+s.y; if(!seen[k]){ seen[k]=1; keys.push(k); } }
      for(const k of keys){ const kind=k.split(':')[0]; let last=''; const evs=[]; for(const s of arr){ if(s.kind+':'+s.x+','+s.y!==k) continue; const v=s.val.map(r3).join(','); if(v!==last){ last=v; evs.push('d'+s.draw+'['+s.ps+'/'+s.n+']='+v); } } if(kind==='c'||evs.length) console.log('[px] e'+pk+' '+kind+'@'+k.slice(2)+' -> '+evs.slice(0,14).join(' ; ')+(evs.length>14?' ...('+evs.length+')':'')); }
    }
  }catch(e){ console.log('[cap] analyze err '+e.message+' '+e.stack); }
  try{
    for(let i=0;i<imgs.length;i++){ const im=imgs[i]; if(!im) continue; if(im.w!==1280||im.h!==720) continue; if(!/^(rgba16float|bgra8unorm|bgra8unorm-srgb|rgba8unorm|rgb10a2unorm)$/.test(im.fmt)) continue;
      try{ const blob=await (await fetch(im.png)).blob(); const bmp=await createImageBitmap(blob); const cv=document.createElement('canvas'); cv.width=1280; cv.height=720; const ctx=cv.getContext('2d'); ctx.drawImage(bmp,0,0); const pts=[[640,250],[380,150],[640,560]]; const ss=pts.map(p=>{ const d=ctx.getImageData(p[0],p[1],1,1).data; return '('+p[0]+','+p[1]+')='+d[0]+'/'+d[1]+'/'+d[2]+'/'+d[3]; }).join(' '); console.log('[ipx] i'+i+' t'+im.tex+' '+im.fmt+' '+ss); makeThumb(cv,'f'+i); }catch(e){ console.log('[ipx] err i'+i+' '+e.message); }
    }
  }catch(e){ console.log('[cap] img loop err '+e.message); }
  try{
    const seen={}; const want=(tag,id)=>{ if(!id||seen[id]) return; seen[id]=1; dumpShader(tag,id); };
    for(const e of [18,45,46,47,48,49,50,82,83,84]){ const ev=C.events[e]; if(!ev||!ev.draws) continue; for(let di=0; di<ev.draws.length; di++){ const d=ev.draws[di]; if(e===18){ const rs=JSON.stringify(d.res||[]); if(!/3840x2160|2560x1440|bc3|bc5|bc7/.test(rs) || d.count!==6) continue; } want('e'+e+'d'+di+'vs',d.vs); want('e'+e+'d'+di+'ps',d.ps); } }
  }catch(e){ console.log('[cap] shader dump err '+e.message); }
}
setInterval(()=>{ if(Module.uewgCaptured && !window.__capDone){ window.__capDone=1; setTimeout(analyze, 250); } }, 1000);
'@

$clicks = New-Object System.Collections.Generic.List[string]
@("44:640:482","54:640:600","64:1168:685","86:640:432","97:640:568") | ForEach-Object { $clicks.Add($_) }
$clickStr = $clicks -join ","

$press = New-Object System.Collections.Generic.List[string]
@("100:Enter","106:Enter","110:Enter","114:Enter","126:w","128:w","133:w","141:w","153:w","156:w","159:w","162:w","165:w","172:space","175:space","178:space","181:space","184:space","187:space","176:e","194:Enter","199:Enter","204:space") | ForEach-Object { $press.Add($_) }
$pressStr = $press -join ","

& $cli test $web --seconds $Seconds --query "lowq=1" --click $clickStr --press $pressStr --init $js --report $report 2>&1 | Select-Object -Last 3

$c = Get-Content (Join-Path $report "console.txt")
"lines=$($c.Count) ev=$(($c | Select-String '^\[log\] \[ev\]').Count) img=$(($c | Select-String '^\[log\] \[img\]').Count) px=$(($c | Select-String '^\[log\] \[px\]').Count) d=$(($c | Select-String '^\[log\] \[d\]').Count) cb=$(($c | Select-String '^\[log\] \[cb\]').Count) sh=$(($c | Select-String '^\[log\] \[sh\]').Count) w=$(($c | Select-String '^\[log\] \[w-').Count) thumb=$(($c | Select-String '\[thumb\]').Count)"
