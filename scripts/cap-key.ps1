param(
  [string]$Name = "cap-key-1",
  [int]$Seconds = 210
)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$cli = Join-Path $root "UEWASM\rustlift\target\release\uewasm-cli.exe"
$web = Join-Path $root "builds\PUKEY_GODDESS_SHOT_TRICK\web"
$report = Join-Path $root "reports\$Name"

# Reaches the first Femme 2D scene, captures one frame, finds the chroma-key shader (the one with the -45.3236
# luminance curve patched in uewg_shader_create), dumps its WGSL and lists every draw that uses it.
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
const r4=x=>Math.round(x*1000)/1000;
setTimeout(()=>{ try{ window.uewCaptureFrame = (Module.uewg.frames|0) + 4; console.log('[cap] requested at frames='+(Module.uewg.frames|0)+' target='+window.uewCaptureFrame); }catch(e){ console.log('[cap] req err '+e.message); } }, 186000);
function dumpShader(id,tag){ try{ const prof=Module.uewg.prof; const code=prof.shaders.get(id); if(!code){ console.log('[cap] shader '+id+' not found'); return; } const esc=code.replace(/\r?\n/g,'\\n'); console.log('[cap] shader '+tag+' '+id+' len='+code.length+' chunks='+Math.ceil(esc.length/1400)); for(let i=0;i<esc.length;i+=1400) console.log('[w-' + tag + '-' + id + '-' + Math.floor(i/1400) + '] ' + esc.slice(i,i+1400)); }catch(e){ console.log('[cap] dumpShader err '+e.message); } }
function resInfo(id){ try{ const o=Module.uewg.o[id]; if(!o) return id+':undefined'; if(o.width!==undefined) return id+':tex '+o.width+'x'+o.height+' '+o.format+' mips='+o.mipLevelCount+' layers='+o.depthOrArrayLayers+' usage='+o.usage; if(o.size!==undefined) return id+':buf '+o.size+' usage='+o.usage; return id+':'+(o.constructor&&o.constructor.name||'obj'); }catch(e){ return id+':err'; } }
function analyze(){ const C=Module.uewgCaptured; if(!C){ console.log('[cap] no captured data'); return; }
  try{
    const prof=Module.uewg.prof; const ids=[];
    if(prof&&prof.shaders){ for(const [id,code] of prof.shaders){ if(code.indexOf('45.323')>=0 || code.indexOf('chroma')>=0 || code.indexOf('Chroma')>=0){ ids.push(id); console.log('[cap] keyshader '+id+' len='+code.length+' patched='+(code.indexOf('uew_td')>=0)); } } }
    console.log('[cap] shaders='+(prof&&prof.shaders?prof.shaders.size:0)+' key='+JSON.stringify(ids));
    for(const id of ids) dumpShader(id,'ps');
    // find draws using those shaders
    let found=0;
    C.events.forEach((ev,ei)=>{ const ds=ev.draws||[]; ds.forEach((d,di)=>{ if(ids.includes(d.ps)||ids.includes(d.vs)){ found++; let rtxt=''; for(const g of (d.res||[])){ if(!g) continue; const inf=(g||[]).map(x=> typeof x==='number'?resInfo(x):null).filter(Boolean); if(inf.length) rtxt+=' {'+inf.join(' | ')+'}'; } console.log('[kd] e'+ei+' d'+di+' vs='+d.vs+' ps='+d.ps+' n='+d.count+' inst='+d.instances+' vp='+JSON.stringify((d.vp||[]).map(r4))+' tg='+JSON.stringify(d.targets||[])+' res:'+rtxt); const vs=ids.includes(d.vs)?d.vs:d.ps; } }); });
    console.log('[cap] key draws='+found);
    // all unique shaders count, plus events count
    console.log('[cap] events='+C.events.length);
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
"cap=$(($c | Select-String '\[cap\]').Count) kd=$(($c | Select-String '\[kd\]').Count) w=$(($c | Select-String '\[w-').Count)"
$c | Select-String 'captured frame|\[cap\] (requested|keyshader|shaders=|key draws|analyze)' | Select-Object -First 10 | ForEach-Object { $_.Line.Substring(0,[Math]::Min(240,$_.Line.Length)) }
$c | Select-String '^\[log\] \[kd\]' | Select-Object -First 12 | ForEach-Object { $_.Line.Substring(0,[Math]::Min(300,$_.Line.Length)) }
