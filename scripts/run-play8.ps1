param(
  [string]$Name = "play-8",
  [int]$Seconds = 1200,
  [string]$Query = "lowq=1"
)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$cli = Join-Path $root "UEWASM\rustlift\target\release\uewasm-cli.exe"
$web = Join-Path $root "builds\PUKEY_GODDESS_SHOT_TRICK\web"
$report = Join-Path $root "reports\$Name"

# In-page bot: synthetic clicks with movementX/Y = 0 (the camera never turns).
# 4-click cycle: Lock In (1110,560), glass (640,500), Back/fallback (1085,585), glass (640,500).
# After a match the 3D bar stays facing Femme; W/E/Space key spam walks to the bar, talks and challenges.
$js = @'
const c=()=>document.getElementById('canvas');
const mv=(dx,dy)=>{c().dispatchEvent(new MouseEvent('mousemove',{bubbles:true,clientX:640,clientY:360,movementX:dx,movementY:dy})); console.log('[mv] '+dx+','+dy);};
for(const [t,dx,dy] of [[147500,-50,-67],[150500,3,-12],[158500,0,62]]){ setTimeout(()=>mv(dx,dy),t); }
const sc=(x,y)=>{ const cv=c(); if(!cv) return; cv.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,clientX:x,clientY:y,movementX:0,movementY:0})); setTimeout(()=>{ cv.dispatchEvent(new MouseEvent('mousedown',{bubbles:true,clientX:x,clientY:y,button:0,buttons:1})); setTimeout(()=>window.dispatchEvent(new MouseEvent('mouseup',{bubbles:true,clientX:x,clientY:y,button:0,buttons:0})),70); },70); };
const pts=[[1110,560],[640,500],[1085,585],[640,500]];
let k=0;
setTimeout(()=>{ setInterval(()=>{ const p=pts[k++%4]; sc(p[0],p[1]); if((k%40)===0) console.log('[bot] clicks '+k+' last '+p[0]+','+p[1]); },1500); },266000);
'@

$clicks = New-Object System.Collections.Generic.List[string]
@("44:640:482","54:640:600","64:1168:685","86:640:432","97:640:568","105:1080:585","108:1080:585","111:1080:585","114:1080:585","131:1080:700","137:990:670","145:1095:780","191:640:470","196:640:633","206:640:470","216:1146:670","224:1146:670","232:1146:670","240:1146:670","248:1146:670") | ForEach-Object { $clicks.Add($_) }
$clickStr = $clicks -join ","

$press = New-Object System.Collections.Generic.List[string]
@("100:Enter","106:Enter","110:Enter","114:Enter","126:w","128:w","133:w","141:w","153:w","155:w","159:w","161:w","163:w","165:e","172:space","175:space","178:space","181:space","184:space","187:space","194:Enter","199:Enter","204:space","214:Enter","226:Enter") | ForEach-Object { $press.Add($_) }
for($t=228; $t -le ($Seconds-2); $t+=2){ $press.Add("${t}:space") }
for($t=361; $t -le ($Seconds-3); $t+=2){ $press.Add("${t}:w") }
for($t=360; $t -le ($Seconds-2); $t+=2){ $press.Add("${t}:e") }
$pressStr = $press -join ","

& $cli test $web --seconds $Seconds --query $Query --click $clickStr --press $pressStr --init $js --report $report 2>&1 | Select-Object -Last 7

$rj = Get-Content (Join-Path $report "report.json") -Raw | ConvertFrom-Json
"passed=$($rj.passed) fatal=$($rj.fatal) fps=$($rj.game_fps) mem_peak=$($rj.mem_peak_mb) wasm=$($rj.wasm_mb) page_errors=$($rj.page_errors.Count)"
$c = Get-Content (Join-Path $report "console.txt")
"traps=$(($c | Select-String '\[trap\]').Count) watchdog=$(($c | Select-String 'watchdog').Count) lines=$($c.Count)"
