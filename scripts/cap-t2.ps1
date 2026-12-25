param(
  [string]$Name = "cap-t2-1",
  [int]$Seconds = 214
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
const fixed=[[105000,1080,585],[108000,1080,585],[111000,1080,585],[114000,1080,585],[131000,1080,700],[137000,990,670],[145000,1095,780]];
for(const p of fixed) setTimeout(()=>{ sc(p[1],p[2]); console.log('[bot] fixed '+p[0]+' '+p[1]+','+p[2]); },p[0]);
window.uewCaptureFrame = 1;
window.uewCapturePixels = [];
window.uewCaptureTex = [];
window.uewCaptureAllCbs = true;
setTimeout(()=>{ try{ window.uewCaptureFrame = (Module.uewg.frames|0) + 4; console.log('[cap] requested at frames='+(Module.uewg.frames|0)+' target='+window.uewCaptureFrame); }catch(e){ console.log('[cap] req err '+e.message); } }, 186000);
async function readBuf(id,off,size,tag){ try{ const o=Module.uewg.o[id]; if(!o||o.size===undefined) return; if(o.mapState!==undefined){} const dev=Module.uewg.device; const tmp=dev.createBuffer({size:256,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}); const enc=dev.createCommandEncoder(); enc.copyBufferToBuffer(o,off||0,tmp,0,Math.min(256,size||256)); dev.queue.submit([enc.finish()]); await tmp.mapAsync(GPUMapMode.READ); const ab=tmp.getMappedRange(); const u32=new Uint32Array(ab.slice(0,64)); const f32=new Float32Array(ab.slice(0,64)); console.log('[buf] '+tag+' id='+id+' off='+(off||0)+' size='+size+' u32='+Array.from(u32).join(',')+' f32='+Array.from(f32).map(x=>(Math.round(x*1e6)/1e6)).join(',')); tmp.unmap(); tmp.destroy(); }catch(e){ console.log('[buf] err '+tag+' '+e.message); } }
function analyze(){ const C=Module.uewgCaptured; if(!C){ return; }
  try{
    const isScene = ii => C.images[ii] && C.images[ii].fmt==='rgba16float' && C.images[ii].w===1280 && C.images[ii].mean[0] < 1.5;
    let scene=-1,sn=0; C.events.forEach((ev,i)=>{ const n=(ev.draws||[]).length; const rd=ev.reads||[]; if(rd.some(x=>x!==null&&x!==undefined&&isScene(x)) && n>sn){ sn=n; scene=i; } });
    console.log('[cap] scene ev'+scene+' draws='+sn);
    const ds=C.events[scene].draws||[];
    for(let di=0; di<ds.length; di++){ const d=ds[di]; const res=d.res||[]; let hasBig=false; for(const grp of res) for(const x of (grp||[])){ if(typeof x==='string'){ const m=/^\d+#t(\d+)$/.exec(x); if(m){ const o=Module.uewg.o[+m[1]]; if(o&&o.width>=2500) hasBig=true; } } } if(!hasBig) continue; console.log('[cand] e'+scene+' d'+di+' vs='+d.vs+' ps='+d.ps+' n='+d.count+' vp='+JSON.stringify(d.vp)+' tg='+JSON.stringify(d.targets)+' res='+JSON.stringify(res)); if(d.cbs){ for(const k of Object.keys(d.cbs)){ if(k==='2:2'||k==='2:1'||k==='2:0') console.log('[cbs] '+k+' len='+d.cbs[k].length+' '+JSON.stringify(k==='2:0'?d.cbs[k].slice(0,24):d.cbs[k]).slice(0,300)); } }
      for(const grp of res){ if(!grp) continue; let hasTex=false; for(const x of grp){ if(typeof x==='string' && /^\d+#t\d+$/.test(x)) hasTex=true; } if(!hasTex) continue; for(const x of grp){ if(typeof x!=='string') continue; const m=/^(\d+)#(.+)$/.exec(x); if(!m) continue; const b=+m[1], v=m[2]; if(v==='b'){ console.log('[g3] binding '+b+' = RING buffer'); } else { const mm=/^b(\d+)@(\d+)\+(\d+)$/.exec(v); if(mm){ const id=+mm[1], off=+mm[2], size=+mm[3]; console.log('[g3] binding '+b+' = buf '+id+' off '+off+' size '+size); if(b<=18) readBuf(id,off,size,'b'+b); } else console.log('[g3] binding '+b+' = '+v); } } }
    }
  }catch(e){ console.log('[cap] analyze err '+e.message+' '+e.stack); }
}
setInterval(()=>{ if(Module.uewgCaptured && !window.__capDone){ window.__capDone=1; setTimeout(analyze, 300); } }, 1000);
'@

$clicks = New-Object System.Collections.Generic.List[string]
@("44:640:482","54:640:600","64:1168:685","86:640:432","97:640:568") | ForEach-Object { $clicks.Add($_) }
$clickStr = $clicks -join ","

$press = New-Object System.Collections.Generic.List[string]
@("100:Enter","106:Enter","110:Enter","114:Enter","126:w","128:w","133:w","141:w","153:w","156:w","159:w","162:w","165:w","172:space","175:space","178:space","181:space","184:space","187:space","176:e") | ForEach-Object { $press.Add($_) }
$pressStr = $press -join ","

& $cli test $web --seconds $Seconds --query "lowq=1" --click $clickStr --press $pressStr --init $js --report $report 2>&1 | Select-Object -Last 3

$c = Get-Content (Join-Path $report "console.txt")
$c | Select-String 'captured frame|\[cap\] scene|\[cand\]|\[g3\]|\[buf\]|\[cbs\]' | Select-Object -First 60 | ForEach-Object { $_.Line.Substring(0,[Math]::Min(900,$_.Line.Length)) }
