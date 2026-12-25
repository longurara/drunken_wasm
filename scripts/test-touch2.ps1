param(
  [string]$Name = "test-touch-1",
  [int]$Seconds = 215
)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$cli = Join-Path $root "UEWASM\rustlift\target\release\uewasm-cli.exe"
$web = Join-Path $root "builds\PUKEY_GODDESS_SHOT_TRICK\web"
$report = Join-Path $root "reports\$Name"

$js = @'
const c=()=>document.getElementById('canvas');
const sc=(x,y)=>{ const cv=c(); if(!cv) return; cv.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,clientX:x,clientY:y,movementX:0,movementY:0})); setTimeout(()=>{ const v=c(); if(!v) return; v.dispatchEvent(new MouseEvent('mousedown',{bubbles:true,clientX:x,clientY:y,button:0,buttons:1})); setTimeout(()=>window.dispatchEvent(new MouseEvent('mouseup',{bubbles:true,clientX:x,clientY:y,button:0,buttons:0})),60); },60); };
for(const p of [[105000,1080,585],[108000,1080,585],[111000,1080,585],[114000,1080,585]]) setTimeout(()=>sc(p[1],p[2]),p[0]);
// synthetic touches
const TT={};
const mk=(id,x,y)=>new Touch({identifier:id,target:c(),clientX:x,clientY:y,pageX:x,pageY:y,screenX:x,screenY:y,radiusX:8,radiusY:8,force:1});
function tev(type,list){
  try{
    const changed=list.map(([id,x,y])=>{ const t=mk(id,x,y); if(type==='touchend'||type==='touchcancel') delete TT[id]; else TT[id]=t; return t; });
    const touches=Object.values(TT);
    const ev=new TouchEvent(type,{bubbles:true,cancelable:true,touches:touches,targetTouches:touches,changedTouches:changed});
    c().dispatchEvent(ev);
    console.log('[tx] '+type+' id='+list[0][0]+' at '+list[0][1]+','+list[0][2]+' -> touches='+touches.length);
  }catch(e){ console.log('[tx] err '+e.message); }
}
// schedule
for(const [t,id,x,y] of [
  [134000,1,220,480],[134300,1,220,420],[147000,1,220,420],
  [150000,2,900,320],[150300,2,960,320],[150600,2,1020,320],[150900,2,1020,320],
  [155000,2,1000,320],[155300,2,940,320],[155600,2,880,320],[155900,2,880,320],
  [160000,3,1126,518],[160200,3,1126,518],
  [165000,4,640,360],[165200,4,640,360],
  [168500,4,640,360],[168700,4,640,360],
  [172000,4,640,360],[172200,4,640,360],
  [175500,4,640,360],[175700,4,640,360],
  [179000,4,640,360],[179200,4,640,360],
  [182500,4,640,360],[182700,4,640,360],
  [186000,4,640,360],[186200,4,640,360]
]){
  const type = (t===134000||t===150000||t===155000||t===160000||t===165000||t===168500||t===172000||t===175500||t===179000||t===182500||t===186000) ? 'touchstart'
    : (t===147000||t===150900||t===155900||t===160200||t===165200||t===168700||t===172200||t===175700||t===179200||t===182700||t===186200) ? 'touchend' : 'touchmove';
  setTimeout(()=>tev(type,[[id,x,y]]),t);
}
setInterval(()=>{ try{ const el=document.getElementById('uewT'); const sec=Math.round(performance.now()/1000); if(sec>=120 && sec<=205 && sec%4===0) console.log('[t] '+sec+'s wl='+(Module.uewWantLock?1:0)+' curs='+(Module.uewShowCursor===undefined?'?':(Module.uewShowCursor?'show':'hide'))+' walk='+(Module.uewTouch&&Module.uewTouch.walking?1:0)+' on='+(el&&el.classList.contains('on')?1:0)); }catch(e){} }, 1000);
'@

$clicks = New-Object System.Collections.Generic.List[string]
@("44:640:482","54:640:600","64:1168:685","86:640:432","97:640:568") | ForEach-Object { $clicks.Add($_) }
$clickStr = $clicks -join ","

$press = New-Object System.Collections.Generic.List[string]
@("100:Enter","106:Enter","110:Enter","114:Enter") | ForEach-Object { $press.Add($_) }
$pressStr = $press -join ","

& $cli test $web --seconds $Seconds --query "lowq=1&touch=1&touchdebug=1" --click $clickStr --press $pressStr --init $js --report $report 2>&1 | Select-Object -Last 3

$c = Get-Content (Join-Path $report "console.txt")
$c | Select-String '^\[log\] \[(t|tx|touch)\]' | Select-Object -First 90 | ForEach-Object { $_.Line.Substring(0,[Math]::Min(160,$_.Line.Length)) }
Get-Content (Join-Path $report "report.json") | Select-String 'passed|page_errors|game_fps'
