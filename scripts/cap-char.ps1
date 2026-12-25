param(
  [string]$Name = "cap-char-1",
  [int]$Seconds = 196
)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$cli = Join-Path $root "UEWASM\rustlift\target\release\uewasm-cli.exe"
$web = Join-Path $root "builds\PUKEY_GODDESS_SHOT_TRICK\web"
$report = Join-Path $root "reports\$Name"

# Reaches the first "Choose" screen (Femme is a black silhouette there), then captures one frame and dumps a summary.
$js = @'
const c=()=>document.getElementById('canvas');
const mv=(dx,dy)=>{c().dispatchEvent(new MouseEvent('mousemove',{bubbles:true,clientX:640,clientY:360,movementX:dx,movementY:dy})); console.log('[mv] '+dx+','+dy);};
for(const [t,dx,dy] of [[147500,-50,-67],[150500,3,-12],[158500,0,62]]){ setTimeout(()=>mv(dx,dy),t); }
const sc=(x,y,lag)=>{ const cv=c(); if(!cv) return; cv.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,clientX:x,clientY:y,movementX:0,movementY:0})); setTimeout(()=>{ const v=c(); if(!v) return; v.dispatchEvent(new MouseEvent('mousedown',{bubbles:true,clientX:x,clientY:y,button:0,buttons:1})); setTimeout(()=>window.dispatchEvent(new MouseEvent('mouseup',{bubbles:true,clientX:x,clientY:y,button:0,buttons:0})),lag||70); },lag||70); };
const fixed=[[105000,1080,585],[108000,1080,585],[111000,1080,585],[114000,1080,585],[131000,1080,700],[137000,990,670],[145000,1095,780]];
for(const p of fixed) setTimeout(()=>{ sc(p[1],p[2]); console.log('[bot] fixed '+p[0]+' '+p[1]+','+p[2]); },p[0]);
window.uewCapturePixels = [[640,230],[640,320],[640,560],[320,230]];
window.uewCaptureTex = [];
const r4=x=>Math.round(x*1000)/1000;
setTimeout(()=>{ try{ window.uewCaptureFrame = (Module.uewg.frames|0) + 4; console.log('[cap] requested at frames='+(Module.uewg.frames|0)+' target='+window.uewCaptureFrame); }catch(e){ console.log('[cap] req err '+e.message); } }, 187000);
function dumpShader(ps,vs){ try{ const prof=Module.uewg.prof; if(!prof||!prof.shaders) { console.log('[cap] no prof.shaders'); return; } for(const [tag,id] of [['ps',ps],['vs',vs]]){ const code=prof.shaders.get(id); if(!code){ console.log('[cap] shader '+tag+' '+id+' not found'); continue; } console.log('[cap] shader '+tag+' '+id+' len='+code.length); for(let i=0;i<code.length;i+=1800) console.log('[wgsl-'+tag+'-'+id+'] '+code.slice(i,i+1800)); } }catch(e){ console.log('[cap] dumpShader err '+e.message); } }
function analyze(){ const w=Module.uewg; const C=Module.uewgCaptured; if(!C){ console.log('[cap] no captured data'); return; }
  try{
    console.log('[cap] events='+C.events.length+' images='+C.images.length+' px='+(C.px?C.px.length:0));
    const imgs=C.images.map((im,i)=>({i,fmt:im.fmt,w:im.w,h:im.h,tex:im.tex,min:im.min.map(r4),max:im.max.map(r4),mean:im.mean.map(r4),nonfinite:im.nonfinite,neg:im.neg,huge:im.huge}));
    console.log('[cap] images '+JSON.stringify(imgs));
    C.events.forEach((e,ei)=>{ const ds=e.draws||[]; console.log('[cap] ev'+ei+' draws='+ds.length+' reads='+JSON.stringify(e.reads||[])); });
    // per-pixel changes
    if(C.px){ const last={}; const lines=[]; for(const s of C.px){ if(s.kind!=='c') continue; const k=s.x+','+s.y; const v=s.val.map(r4).join(','); const prev=last[k]; last[k]={v,pass:s.pass,draw:s.draw}; if(!prev||prev!==v){ lines.push('x'+s.x+'y'+s.y+' e'+s.pass+' d'+s.draw+' ps='+s.ps+' vs='+s.vs+' n='+s.n+' v='+v); } } console.log('[cap] pxchanges '+lines.length); for(const l of lines.slice(0,160)) console.log('[pxc] '+l); }
    // list draws of the last 8 events with details
    const start=Math.max(0,C.events.length-8);
    for(let ei=start; ei<C.events.length; ei++){ const ds=C.events[ei].draws||[]; for(let di=0; di<ds.length; di++){ const d=ds[di]; console.log('[cd] e'+ei+' d'+di+' vs='+d.vs+' ps='+d.ps+' n='+d.count+' inst='+d.instances+' idx='+(d.indexed?1:0)+' tg='+JSON.stringify(d.targets||[])+' vp='+JSON.stringify((d.vp||[]).map(r4))+' res='+JSON.stringify((d.res||[]).map(g=>g&&g.slice?g.slice(0,12):g))); } }
    // shaders for any black color samples drawn in the last 8 events
    if(C.px){ const found=new Set(); for(const s of C.px){ if(s.kind!=='c') continue; const v=s.val; if(v[3]>0.3 && v[0]<0.02 && v[1]<0.02 && v[2]<0.02 && s.pass>=start){ const key=s.ps+'/'+s.vs; if(!found.has(key)){ found.add(key); console.log('[cap] black draw e'+s.pass+' d'+s.draw+' ps='+s.ps+' vs='+s.vs+' n='+s.n+' at '+s.x+','+s.y+' val='+v.map(r4).join(',')+' first='+s.first); const ev=C.events[s.pass]; const dr=ev&&ev.draws&&ev.draws[s.draw]; if(dr){ console.log('[cap] black draw info '+JSON.stringify({vs:dr.vs,ps:dr.ps,n:dr.count,inst:dr.instances,idx:dr.indexed,first:dr.first,targets:dr.targets,depth:dr.depth,res:(dr.res||[]).map(g=>g&&g.slice?g.slice(0,16):g),cbsKeys:dr.cbs?Object.keys(dr.cbs):null})); if(dr.cbs) console.log('[cap] cbs '+JSON.stringify(dr.cbs).slice(0,4000)); dumpShader(s.ps,s.vs); } } } } }
  }catch(e){ console.log('[cap] analyze err '+e.message+' '+e.stack); }
}
setInterval(()=>{ if(Module.uewgCaptured && !window.__capDone){ window.__capDone=1; setTimeout(analyze, 200); } }, 1000);
'@

$clicks = New-Object System.Collections.Generic.List[string]
@("44:640:482","54:640:600","64:1168:685","86:640:432","97:640:568") | ForEach-Object { $clicks.Add($_) }
$clickStr = $clicks -join ","

$press = New-Object System.Collections.Generic.List[string]
@("100:Enter","106:Enter","110:Enter","114:Enter","126:w","128:w","133:w","141:w","153:w","156:w","159:w","162:w","165:w","172:space","175:space","178:space","181:space","184:space","187:space","176:e") | ForEach-Object { $press.Add($_) }
$pressStr = $press -join ","

& $cli test $web --seconds $Seconds --query "lowq=1&gpuprof=1" --click $clickStr --press $pressStr --init $js --report $report 2>&1 | Select-Object -Last 7

$rj = Get-Content (Join-Path $report "report.json") -Raw | ConvertFrom-Json
"passed=$($rj.passed) fatal=$($rj.fatal) fps=$($rj.game_fps) mem_peak=$($rj.mem_peak_mb) lines=$((Get-Content (Join-Path $report 'console.txt')).Count)"
$c = Get-Content (Join-Path $report "console.txt")
$c | Select-String '^\[log\] \[cap\]|^\[log\] \[pxc\]|^\[log\] \[cd\]' | Select-Object -First 40 | ForEach-Object { $_.Line.Substring(0,[Math]::Min(300,$_.Line.Length)) }
