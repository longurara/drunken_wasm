param(
  [string]$Name = "cap-chain-1",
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
setTimeout(()=>{ try{ window.uewCaptureFrame = (Module.uewg.frames|0) + 4; console.log('[cap] requested at frames='+(Module.uewg.frames|0)+' target='+window.uewCaptureFrame); }catch(e){ console.log('[cap] req err '+e.message); } }, 186000);
const r4=x=>Math.round(x*1000)/1000;
function thumb(dataUrl,tag){ try{ const img=new Image(); img.onload=()=>{ try{ const cv=document.createElement('canvas'); cv.width=320; cv.height=180; const ctx=cv.getContext('2d'); ctx.fillStyle='#404040'; ctx.fillRect(0,0,320,180); const s=Math.min(320/img.width,180/img.height); ctx.drawImage(img,(320-img.width*s)/2,(180-img.height*s)/2,img.width*s,img.height*s); const u=cv.toDataURL('image/jpeg',0.72); const b=u.slice(u.indexOf(',')+1); console.log('[th] '+tag+' len='+b.length); for(let i=0;i<b.length;i+=1400) console.log('[th-'+tag+'-'+Math.floor(i/1400)+'] '+b.slice(i,i+1400)); }catch(e){ console.log('[th] err '+tag+' '+e.message); } }; img.src=dataUrl; }catch(e){ console.log('[th] err2 '+e.message); } }
function analyze(){ const C=Module.uewgCaptured; if(!C){ return; }
  try{
    console.log('[cap] events='+C.events.length+' images='+C.images.length);
    const writes={};
    C.events.forEach((ev,ei)=>{ const ds=(ev.draws||[]); (ev.reads||[]).forEach(x=>{ if(x!==null&&x!==undefined){ (writes[x]=writes[x]||[]).push(ei+':'+ds.length); } }); });
    for(let i=0;i<C.images.length;i++){ const im=C.images[i]; if(!im){ console.log('[img] '+i+' null'); continue; } console.log('[img] '+i+' '+im.fmt+' '+im.w+'x'+im.h+' mean='+im.mean.map(r4).join(',')+' tex='+im.tex+' writers='+JSON.stringify(writes[i]||[])); }
    let n=0; for(let i=0;i<C.images.length && n<20;i++){ const im=C.images[i]; if(im && (im.w===1280||im.w===2560) && im.png && im.fmt!=='depth32float-stencil8' && im.fmt!=='rg32float'){ n++; thumb(im.png,'i'+i); } }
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
"cap=$(($c | Select-String '\[cap\]').Count) img=$(($c | Select-String '\[img\]').Count) th=$(($c | Select-String '\[th\]').Count)"
$c | Select-String 'captured frame|\[cap\] events|^\[log\] \[img\]|^\[log\] \[th\]' | Select-Object -First 80 | ForEach-Object { $_.Line.Substring(0,[Math]::Min(200,$_.Line.Length)) }
