param(
  [string]$Name = "cap-bind-1",
  [int]$Seconds = 205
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
function ti(id){ try{ const o=Module.uewg.o[id]; if(!o) return id+':none'; if(o.width!==undefined) return id+':tex '+o.width+'x'+o.height+' '+o.format; return id+':buf'; }catch(e){ return id+':err'; } }
function analyze(){ const C=Module.uewgCaptured; if(!C){ return; }
  try{
    const isScene = ii => C.images[ii] && C.images[ii].fmt==='rgba16float' && C.images[ii].w===1280 && C.images[ii].mean[0] < 1.5;
    let scene=-1,sn=0; C.events.forEach((ev,i)=>{ const n=(ev.draws||[]).length; const rd=ev.reads||[]; if(rd.some(x=>x!==null&&x!==undefined&&isScene(x)) && n>sn){ sn=n; scene=i; } });
    const ds=C.events[scene].draws||[];
    for(let di=0; di<ds.length; di++){ const d=ds[di]; let big=false; for(const grp of (d.res||[])) for(const x of (grp||[])){ const m=(typeof x==='string')?/^\d+:tex(\d+)$/.exec(x):null; const id=(typeof x==='number')?x:(m?+m[1]:0); if(id){ const o=Module.uewg.o[id]; if(o&&o.width>=2500) big=true; } } if(!big) continue; console.log('[cand] e'+scene+' d'+di+' vs='+d.vs+' ps='+d.ps+' n='+d.count+' rawres='+JSON.stringify(d.res)); for(const grp of (d.res||[])){ for(const x of (grp||[])){ const m=(typeof x==='string')?/^\d+:tex(\d+)$/.exec(x):null; const id=(typeof x==='number')?x:(m?+m[1]:0); console.log('[ri] '+x+' '+(id?ti(id):'')); } } if(d.cbs){ for(const k of Object.keys(d.cbs)){ if(k==='2:2'||k==='2:1') console.log('[cbs] '+k+' '+JSON.stringify(d.cbs[k])); } } console.log('[vp] '+JSON.stringify(d.vp)+' tg='+JSON.stringify(d.targets)); }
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

& $cli test $web --seconds $Seconds --query "lowq=1&gpuprof=1" --click $clickStr --press $pressStr --init $js --report $report 2>&1 | Select-Object -Last 3

$c = Get-Content (Join-Path $report "console.txt")
$c | Select-String 'captured frame|\[cand\]|\[ri\]|\[cbs\]|\[vp\]|analyze err' | ForEach-Object { $_.Line.Substring(0,[Math]::Min(700,$_.Line.Length)) }
