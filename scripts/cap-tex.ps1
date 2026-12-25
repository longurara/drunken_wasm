param(
  [string]$Name = "cap-tex-1",
  [int]$Seconds = 210
)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$cli = Join-Path $root "UEWASM\rustlift\target\release\uewasm-cli.exe"
$web = Join-Path $root "builds\PUKEY_GODDESS_SHOT_TRICK\web"
$report = Join-Path $root "reports\$Name"

# Reaches the first Femme 2D scene, captures one frame, lists large textures of the scene/UI passes and dumps
# 320x180 JPEG thumbnails of the uncompressed ones (render targets, UI atlases) to see what they contain.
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
async function texThumb(id,tag){ try{ const t=Module.uewg.o[id]; if(!t||t.width===undefined) return; const okfmt=/^(bgra8unorm|rgba8unorm|bgra8unorm-srgb|rgba8unorm-srgb)$/.test(t.format); console.log('[tx] '+tag+' '+id+' '+t.width+'x'+t.height+' '+t.format+(okfmt?'':' skip')); if(!okfmt||t.width>2600||t.height>2600) return; const w=t.width,h=t.height,bpr=(w*4+255)&~255; const buf=Module.uewg.device.createBuffer({size:bpr*h,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}); const enc=Module.uewg.device.createCommandEncoder(); enc.copyTextureToBuffer({texture:t,mipLevel:0},{buffer:buf,bytesPerRow:bpr,rowsPerImage:h},[w,h,1]); Module.uewg.device.queue.submit([enc.finish()]); await buf.mapAsync(GPUMapMode.READ); const src=new Uint8Array(buf.getMappedRange()); const cv=document.createElement('canvas'); cv.width=w; cv.height=h; const ctx=cv.getContext('2d'); const im=ctx.createImageData(w,h); const bgra=/^bgra/.test(t.format); for(let y=0;y<h;y++) for(let x=0;x<w;x++){ const so=y*bpr+x*4, dof=(y*w+x)*4; im.data[dof]=src[so+(bgra?2:0)]; im.data[dof+1]=src[so+1]; im.data[dof+2]=src[so+(bgra?0:2)]; im.data[dof+3]=255; } ctx.putImageData(im,0,0); const oc=document.createElement('canvas'); oc.width=320; oc.height=180; const octx=oc.getContext('2d'); octx.fillStyle='#404040'; octx.fillRect(0,0,320,180); const s=Math.min(320/w,180/h); octx.drawImage(cv,(320-w*s)/2,(180-h*s)/2,w*s,h*s); const u=oc.toDataURL('image/jpeg',0.75); const b=u.slice(u.indexOf(',')+1); console.log('[tx] '+tag+' '+id+' '+w+'x'+h+' '+t.format+' len='+b.length); for(let i=0;i<b.length;i+=1400) console.log('[tx-'+tag+'-'+Math.floor(i/1400)+'] '+b.slice(i,i+1400)); buf.unmap(); buf.destroy(); }catch(e){ console.log('[tx] err '+tag+' '+e.message); } }
function analyze(){ const C=Module.uewgCaptured; if(!C){ console.log('[cap] no captured data'); return; }
  try{
    console.log('[cap] events='+C.events.length);
    let lastEv=-1; C.events.forEach((ev,i)=>{ if((ev.draws||[]).length) lastEv=i; });
    const isScene = ii => C.images[ii] && C.images[ii].fmt==='rgba16float' && C.images[ii].w===1280 && C.images[ii].mean[0] < 1.5;
    let scene=-1,sn=0; C.events.forEach((ev,i)=>{ const n=(ev.draws||[]).length; const rd=ev.reads||[]; if(rd.some(x=>x!==null&&x!==undefined&&isScene(x)) && n>sn){ sn=n; scene=i; } });
    console.log('[cap] scene ev'+scene+' last ev'+lastEv);
    const ids=new Map();
    for(const ei of [scene,lastEv]){ const ds=(C.events[ei]&&C.events[ei].draws)||[]; for(const d of ds){ for(const g of (d.res||[])){ for(const x of (g||[])){ if(typeof x!=='number') continue; const o=Module.uewg.o[x]; if(o&&o.width!==undefined&&o.width>=600){ if(!ids.has(x)) ids.set(x,{w:o.width,h:o.height,fmt:o.format,ev:ei}); } } } } }
    console.log('[cap] big textures: '+JSON.stringify([...ids.entries()].map(([k,v])=>k+':'+v.w+'x'+v.h+' '+v.fmt+'@e'+v.ev)));
    let i=0; for(const [id,v] of ids){ if(i++>=10) break; texThumb(id,'t'+i); }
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
"cap=$(($c | Select-String '\[cap\]').Count) tx=$(($c | Select-String '^\[log\] \[tx\]').Count)"
$c | Select-String 'captured frame|\[cap\] (requested|events|scene|big)|^\[log\] \[tx\]' | Select-Object -First 20 | ForEach-Object { $_.Line.Substring(0,[Math]::Min(260,$_.Line.Length)) }
