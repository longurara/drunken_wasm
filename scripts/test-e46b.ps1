param(
  [string]$Name = "test-e46-1",
  [int]$Seconds = 214
)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$cli = Join-Path $root "UEWASM\rustlift\target\release\uewasm-cli.exe"
$web = Join-Path $root "builds\PUKEY_GODDESS_SHOT_TRICK\web"
$report = Join-Path $root "reports\$Name"

$js = @'
window.uewShaderPatch = code => {
  try {
    if (code.indexOf('var<uniform> cb1: array<vec4<f32>, 351>;') >= 0 && code.indexOf('fn uew_body() {') >= 0 && code.indexOf('t7: texture_2d<f32>') >= 0) {
      const inj = 'fn uew_body() {\n    { let uew_uv = ((v[0].xy - cb0[2].xy) * cb0[2].zw) * cb0[0].zw + cb0[0].xy; o0 = textureSample(t7, s1, uew_uv); return; }\n';
      code = code.replace('fn uew_body() {', inj);
      console.log('[sha] e46 passthrough injected len=' + code.length);
    }
  } catch (e) { console.log('[sha] err ' + e.message); }
  return code;
};
const c=()=>document.getElementById('canvas');
const mv=(dx,dy)=>{c().dispatchEvent(new MouseEvent('mousemove',{bubbles:true,clientX:640,clientY:360,movementX:dx,movementY:dy})); console.log('[mv] '+dx+','+dy);};
for(const [t,dx,dy] of [[147500,-50,-67],[150500,3,-12],[158500,0,62]]){ setTimeout(()=>mv(dx,dy),t); }
const sc=(x,y,lag)=>{ const cv=c(); if(!cv) return; cv.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,clientX:x,clientY:y,movementX:0,movementY:0})); setTimeout(()=>{ const v=c(); if(!v) return; v.dispatchEvent(new MouseEvent('mousedown',{bubbles:true,clientX:x,clientY:y,button:0,buttons:1})); setTimeout(()=>window.dispatchEvent(new MouseEvent('mouseup',{bubbles:true,clientX:x,clientY:y,button:0,buttons:0})),lag||70); },lag||70); };
const fixed=[[105000,1080,585],[108000,1080,585],[111000,1080,585],[114000,1080,585],[131000,1080,700],[137000,990,670],[145000,1095,780],[191000,640,470],[196000,640,633],[201000,640,633],[206000,640,470],[211000,640,633],[216000,1146,670],[224000,1146,670],[232000,1146,670],[240000,1146,670],[248000,1146,670]];
for(const p of fixed) setTimeout(()=>{ sc(p[1],p[2]); console.log('[bot] fixed '+p[0]+' '+p[1]+','+p[2]); },p[0]);
const pts=[[1110,560],[640,500],[1075,662],[640,500],[640,633],[640,500],[1110,560],[640,500],[1085,585],[640,500]];
let k=0;
setTimeout(()=>{ setInterval(()=>{ const p=pts[k++%pts.length]; sc(p[0],p[1]); },1500); },266000);
'@

$clicks = New-Object System.Collections.Generic.List[string]
@("44:640:482","54:640:600","64:1168:685","86:640:432","97:640:568") | ForEach-Object { $clicks.Add($_) }
$clickStr = $clicks -join ","

$press = New-Object System.Collections.Generic.List[string]
@("100:Enter","106:Enter","110:Enter","114:Enter","126:w","128:w","133:w","141:w","153:w","156:w","159:w","162:w","165:w","172:space","175:space","178:space","181:space","184:space","187:space","176:e","194:Enter","199:Enter","204:space","214:Enter","226:Enter") | ForEach-Object { $press.Add($_) }
for($t=228; $t -le ($Seconds-2); $t+=2){ $press.Add("${t}:space") }
for($t=361; $t -le ($Seconds-3); $t+=2){ $press.Add("${t}:w") }
for($t=360; $t -le ($Seconds-2); $t+=2){ $press.Add("${t}:e") }
$pressStr = $press -join ","

& $cli test $web --seconds $Seconds --query "lowq=1" --click $clickStr --press $pressStr --init $js --report $report 2>&1 | Select-Object -Last 3

$c = Get-Content (Join-Path $report "console.txt")
$c | Select-String '\[sha\]' | Select-Object -First 6 | ForEach-Object { $_.Line }
$c | Select-String 'shader .*:[0-9]+:[0-9]+ ' | Select-Object -First 5 | ForEach-Object { $_.Line }
Get-Content (Join-Path $report "report.json") | Select-String 'passed|page_errors|game_fps'
