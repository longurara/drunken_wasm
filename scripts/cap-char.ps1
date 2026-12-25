param(
  [string]$Name = "cap-char-8",
  [int]$Seconds = 210
)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$cli = Join-Path $root "UEWASM\rustlift\target\release\uewasm-cli.exe"
$web = Join-Path $root "builds\PUKEY_GODDESS_SHOT_TRICK\web"
$report = Join-Path $root "reports\$Name"

# Reaches the first Femme 2D scene (black silhouette), captures one frame, samples the color of two silhouette
# pixels after every draw of the main pass (rgba16float color target 0), and dumps the shader of the draw that
# turns the pixel black (plus the pass's draw/texture list).
$js = @'
const c=()=>document.getElementById('canvas');
const mv=(dx,dy)=>{c().dispatchEvent(new MouseEvent('mousemove',{bubbles:true,clientX:640,clientY:360,movementX:dx,movementY:dy})); console.log('[mv] '+dx+','+dy);};
for(const [t,dx,dy] of [[147500,-50,-67],[150500,3,-12],[158500,0,62]]){ setTimeout(()=>mv(dx,dy),t); }
const sc=(x,y,lag)=>{ const cv=c(); if(!cv) return; cv.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,clientX:x,clientY:y,movementX:0,movementY:0})); setTimeout(()=>{ const v=c(); if(!v) return; v.dispatchEvent(new MouseEvent('mousedown',{bubbles:true,clientX:x,clientY:y,button:0,buttons:1})); setTimeout(()=>window.dispatchEvent(new MouseEvent('mouseup',{bubbles:true,clientX:x,clientY:y,button:0,buttons:0})),lag||70); },lag||70); };
const fixed=[[105000,1080,585],[108000,1080,585],[111000,1080,585],[114000,1080,585],[131000,1080,700],[137000,990,670],[145000,1095,780]];
for(const p of fixed) setTimeout(()=>{ sc(p[1],p[2]); console.log('[bot] fixed '+p[0]+' '+p[1]+','+p[2]); },p[0]);
window.uewCaptureFrame = 1;
window.uewCapturePixels = [[640,360]];
window.uewCaptureTex = [];
const r4=x=>Math.round(x*1000)/1000;
setTimeout(()=>{ try{ window.uewCaptureFrame = (Module.uewg.frames|0) + 4; console.log('[cap] requested at frames='+(Module.uewg.frames|0)+' target='+window.uewCaptureFrame); }catch(e){ console.log('[cap] req err '+e.message); } }, 186000);
function dumpShader(id){ try{ const prof=Module.uewg.prof; if(!prof||!prof.shaders){ console.log('[cap] no prof.shaders'); return; } const code=prof.shaders.get(id); if(!code){ console.log('[cap] shader '+id+' not found'); return; } const esc=code.replace(/\r?\n/g,'\\n'); console.log('[cap] shader '+id+' len='+code.length+' chunks='+Math.ceil(esc.length/1400)); for(let i=0;i<esc.length;i+=1400) console.log('[w-' + id + '-' + Math.floor(i/1400) + '] ' + esc.slice(i,i+1400)); }catch(e){ console.log('[cap] dumpShader err '+e.message); } }
function resInfo(id){ try{ const o=Module.uewg.o[id]; if(!o) return id+':undefined'; if(o.width!==undefined) return id+':tex '+o.width+'x'+o.height+' '+o.format+' mips='+o.mipLevelCount+' layers='+o.depthOrArrayLayers+' usage='+o.usage; if(o.size!==undefined) return id+':buf '+o.size+' usage='+o.usage; return id+':'+(o.constructor&&o.constructor.name||'obj'); }catch(e){ return id+':err'; } }
function analyze(){ const C=Module.uewgCaptured; if(!C){ console.log('[cap] no captured data'); return; }
  try{
    console.log('[cap] events='+C.events.length+' images='+(C.images?C.images.length:0)+' px='+(C.px?C.px.length:0));
    const imgs=C.images.map((im,i)=> im ? ({i,fmt:im.fmt,w:im.w,h:im.h,mean:im.mean.map(r4)}) : {i,null:1});
    console.log('[cap] images '+JSON.stringify(imgs));
    const isScene = ii => C.images[ii] && C.images[ii].fmt==='rgba16float' && C.images[ii].w===1280 && C.images[ii].mean[0] < 1.5;
    let best=-1,bn=0; C.events.forEach((ev,i)=>{ const n=(ev.draws||[]).length; const rd=ev.reads||[]; console.log('[ev] e'+i+' draws='+n+' reads='+JSON.stringify(rd)); if(rd.some(x=>x!==null&&x!==undefined&&isScene(x)) && n>bn){bn=n;best=i;} });
    const e=C.events[best]; const ds=e.draws||[];
    console.log('[cap] scene pass ev'+best+' draws='+ds.length+' reads='+JSON.stringify(e.reads||[]));
    // pixel transitions (only print color samples whose value differs from the previous sample of that pixel in the same pass)
    const last={}; const lines=[];
    for(const s of (C.px||[])){ if(s.kind!=='c'||s.pass!==best) continue; const k=s.x+','+s.y; const key=s.val.map(r4).join(','); if(last[k]!==key){ last[k]=key; lines.push('x'+s.x+'y'+s.y+' d'+s.draw+' ps='+s.ps+' vs='+s.vs+' n='+s.n+' first='+s.first+' v='+key); } }
    console.log('[cap] px transitions in main pass: '+lines.length);
    for(const l of lines.slice(0,120)) console.log('[pxt] '+l);
    // draws of main pass with textures
    for(let di=0; di<ds.length; di++){ const d=ds[di]; const res=d.res||[]; let rtxt=''; for(const g of res){ if(!g) continue; const inf=(g||[]).map(x=> typeof x==='number'?resInfo(x):(typeof x==='string'?x:'?')).filter(s=>!s.startsWith('"b"')&&s!=='"s"'&&s!=='"b"'); if(inf.length) rtxt+=' {'+inf.join(' | ')+'}'; } console.log('[cd] d'+di+' vs='+d.vs+' ps='+d.ps+' n='+d.count+' inst='+d.instances+' idx='+(d.indexed?1:0)+' first='+d.first+' vp='+JSON.stringify((d.vp||[]).map(r4))+' res:'+rtxt); }
    // dump shaders of the main pass's most frequent ps and the first draw that makes a sampled pixel black (r,g,b < 0.03)
    const cnt={}; for(const d of ds) cnt[d.ps]=(cnt[d.ps]||0)+1;
    console.log('[cap] ps histogram '+JSON.stringify(cnt));
    const toDump=[]; for(const l of lines){ const m=/^x\d+y\d+ d(\d+) ps=(\d+) vs=(\d+).* v=([0-9.-]+),([0-9.-]+),([0-9.-]+)/.exec(l); if(m){ const r=+m[4],g=+m[5],b=+m[6]; if(Math.abs(r)<0.03&&Math.abs(g)<0.03&&Math.abs(b)<0.03){ const d=ds[+m[1]]; if(d){ toDump.push(['black d'+m[1],d.ps]); toDump.push(['black d'+m[1]+' vs',d.vs]); } } } }
    const seen=new Set(); for(const [tag,id] of toDump){ if(id>0&&!seen.has(id)){ seen.add(id); console.log('[cap] dumping '+tag+' shader '+id); dumpShader(id); } }
    if(!toDump.length){ const top=Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,2); for(const [id,c] of top){ console.log('[cap] no black draw found; dumping top ps '+id+' x'+c); dumpShader(+id); } }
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

& $cli test $web --seconds $Seconds --query "lowq=1&gpuprof=1" --click $clickStr --press $pressStr --init $js --report $report 2>&1 | Select-Object -Last 3

$c = Get-Content (Join-Path $report "console.txt")
"cap=$(($c | Select-String '\[cap\]').Count) cd=$(($c | Select-String '\[cd\]').Count) w=$(($c | Select-String '\[w-').Count) pxt=$(($c | Select-String '\[pxt\]').Count)"
$c | Select-String 'captured frame|\[cap\] (requested|events|main|px transitions|ps hist|analyze|shader |dumping|no black)' | Select-Object -First 16 | ForEach-Object { $_.Line.Substring(0,[Math]::Min(300,$_.Line.Length)) }
