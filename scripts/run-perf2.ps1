param(
  [string]$Name = "play-10",
  [int]$Seconds = 1200,
  [string]$Query = "lowq=1",
  [string]$Web = "web"
)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$cli = Join-Path $root "UEWASM\rustlift\target\release\uewasm-cli.exe"
$web = Join-Path $root "builds\PUKEY_GODDESS_SHOT_TRICK\$Web"
$report = Join-Path $root "reports\$Name"

# All clicks from the prologue on are synthetic (movementX/Y = 0): the real CDP cursor stays at (640,568)
# from the difficulty click, so no stray mouse delta can ever rotate the 3D camera at the bar.
# Boot clicks up to 97 s stay real (trusted user gesture for audio + 2D menus only).
# Synthetic schedule: prologue/bar-tutorial/choose/cutscene clicks, then a 10-click match/bar loop from 266 s
# (Lock In, glass, bottom-right Back, glass, bottom-center Choose, glass, Lock In, glass, mid-right Back/Discard, glass).
# [px] probe every 2 s reads the canvas through a 2D canvas (brightness, black%, pink%, sample colors, pointer lock).
# [sv] probe every 30 s lists the save folder.
$js = @'
const c=()=>document.getElementById('canvas');
const mv=(dx,dy)=>{c().dispatchEvent(new MouseEvent('mousemove',{bubbles:true,clientX:640,clientY:360,movementX:dx,movementY:dy})); console.log('[mv] '+dx+','+dy);};
for(const [t,dx,dy] of [[147500,-50,-67],[150500,3,-12],[158500,0,62]]){ setTimeout(()=>mv(dx,dy),t); }
const sc=(x,y,lag)=>{ const cv=c(); if(!cv) return; cv.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,clientX:x,clientY:y,movementX:0,movementY:0})); setTimeout(()=>{ const v=c(); if(!v) return; v.dispatchEvent(new MouseEvent('mousedown',{bubbles:true,clientX:x,clientY:y,button:0,buttons:1})); setTimeout(()=>window.dispatchEvent(new MouseEvent('mouseup',{bubbles:true,clientX:x,clientY:y,button:0,buttons:0})),lag||70); },lag||70); };
const fixed=[[105000,1080,585],[108000,1080,585],[111000,1080,585],[114000,1080,585],[131000,1080,700],[137000,990,670],[145000,1095,780],[191000,640,470],[196000,640,633],[201000,640,633],[206000,640,470],[211000,640,633],[216000,1146,670],[224000,1146,670],[232000,1146,670],[240000,1146,670],[248000,1146,670]];
for(const p of fixed) setTimeout(()=>{ sc(p[1],p[2]); console.log('[bot] fixed '+p[0]+' '+p[1]+','+p[2]); },p[0]);
const pts=[[1110,560],[640,500],[1075,662],[640,500],[640,633],[640,500],[1110,560],[640,500],[1085,585],[640,500]];
let k=0;
setTimeout(()=>{ setInterval(()=>{ const p=pts[k++%pts.length]; sc(p[0],p[1]); if((k%40)===0) console.log('[bot] clicks '+k+' last '+p[0]+','+p[1]); },1500); },266000);
const oc=document.createElement('canvas'); oc.width=32; oc.height=18; const octx=oc.getContext('2d',{willReadFrequently:true}); let pxerr=0;
let svLast='';
setInterval(()=>{ try{ const root=Module.uewSave; const fs=Module.FS||(typeof FS!=='undefined'?FS:null); if(!root||!fs) return; const out=[]; const walk=d=>{ for(const n of fs.readdir(d)){ if(n==='.'||n==='..') continue; const p=d+'/'+n; const st=fs.stat(p); if(fs.isDir(st.mode)) walk(p); else out.push(p.slice(root.length+1)+':'+st.size); } }; walk(root); const s=out.sort().join(' | '); if(s!==svLast){ svLast=s; console.log('[sv] '+s); } }catch(e){ console.log('[sv] err '+e.message); } }, 30000);
setInterval(()=>{ try{ const cv=c(); if(!cv) return; octx.drawImage(cv,0,0,32,18); const d=octx.getImageData(0,0,32,18).data; let sum=0,n=0,blk=0,pink=0; for(let i=0;i<d.length;i+=4){ const l=(d[i]*3+d[i+1]*6+d[i+2])/10; sum+=l; n++; if(l<12) blk++; if(d[i]>150&&d[i]>d[i+1]*1.6&&d[i]>d[i+2]*1.05) pink++; } const P=(x,y)=>{const i=(y*32+x)*4; return d[i]+','+d[i+1]+','+d[i+2];}; console.log('[px] m='+(sum/n).toFixed(1)+' blk='+Math.round(blk*100/n)+' pink='+Math.round(pink*100/n)+' lk='+(document.pointerLockElement?'1':'0')+' a='+P(28,14)+' b='+P(16,12)+' c='+P(16,9)+' d='+P(4,12)); }catch(e){ if(pxerr++<3) console.log('[px] err '+e.message); } }, 2000);
'@

$clicks = New-Object System.Collections.Generic.List[string]
@("44:640:482","54:640:600","64:1168:685","86:640:432","97:640:568") | ForEach-Object { $clicks.Add($_) }
$clickStr = $clicks -join ","

$press = New-Object System.Collections.Generic.List[string]
@("100:Enter","106:Enter","110:Enter","114:Enter","126:w","128:w","133:w","141:w","153:w","156:w","159:w","162:w","165:w","172:space","175:space","178:space","181:space","184:space","187:space","194:Enter","199:Enter","204:space","214:Enter","226:Enter","176:e") | ForEach-Object { $press.Add($_) }
for($t=228; $t -le ($Seconds-2); $t+=2){ $press.Add("${t}:space") }
for($t=361; $t -le ($Seconds-3); $t+=2){ $press.Add("${t}:w") }
for($t=360; $t -le ($Seconds-2); $t+=2){ $press.Add("${t}:e") }
$pressStr = $press -join ","

& $cli test $web --seconds $Seconds --query $Query --click $clickStr --press $pressStr --init $js --report $report 2>&1 | Select-Object -Last 7

$c = Get-Content (Join-Path $report "console.txt"); $c | Select-String '^\[log\] \[perf\]|^\[log\] \[gpuprof\]' | Select-Object -First 40 | ForEach-Object { $_.Line.Substring(0,[Math]::Min(260,$_.Line.Length)) }; $rj = Get-Content (Join-Path $report "report.json") -Raw | ConvertFrom-Json
"passed=$($rj.passed) fatal=$($rj.fatal) fps=$($rj.game_fps) mem_peak=$($rj.mem_peak_mb) wasm=$($rj.wasm_mb) page_errors=$($rj.page_errors.Count)"
$c = Get-Content (Join-Path $report "console.txt")
"traps=$(($c | Select-String '\[trap\]').Count) watchdog=$(($c | Select-String 'watchdog').Count) lines=$($c.Count)"
