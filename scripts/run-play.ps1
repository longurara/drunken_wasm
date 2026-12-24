param(
  [string]$Name = "play-5",
  [int]$Seconds = 592,
  [string]$Query = "lowq=1"
)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$cli = Join-Path $root "UEWASM\rustlift\target\release\uewasm-cli.exe"
$web = Join-Path $root "builds\PUKEY_GODDESS_SHOT_TRICK\web"
$report = Join-Path $root "reports\$Name"

# Synthetic camera moves (time ms, dx, dy).
# 147.5-158.5: aim at the stool before match 1.
# 374.5-388.5: after match 1 the game resets the view facing the bar; pitch down ~53 deg to put the stool in view.
# 391-397: small yaw sweep around the stool while E is pressed.
$moves = @(
  @(147500,-50,-67), @(150500,3,-12), @(158500,0,62),
  @(374500,0,70), @(376500,0,70), @(378500,0,70), @(380500,0,50), @(382500,0,30),
  @(384500,0,30), @(386500,0,30), @(388500,0,30),
  @(391000,-60,0), @(394000,120,0), @(397000,-60,0)
)
$mv = ($moves | ForEach-Object { "[$($_[0]),$($_[1]),$($_[2])]" }) -join ","
$js = "const c=()=>document.getElementById('canvas'); const mv=(dx,dy)=>{c().dispatchEvent(new MouseEvent('mousemove',{bubbles:true,clientX:640,clientY:360,movementX:dx,movementY:dy})); console.log('[mv] '+dx+','+dy);}; for(const [t,dx,dy] of [$mv]){ setTimeout(()=>mv(dx,dy),t); }"

# Clicks: fixed positions only (no camera drift after the match, since every extra click stays at 640,500 = same position as the last match click).
$clicks = New-Object System.Collections.Generic.List[string]
@("44:640:482","54:640:600","64:1168:685","86:640:432","97:640:568","105:1080:585","108:1080:585","111:1080:585","114:1080:585","131:1080:700","137:990:670","145:1095:780","191:640:470","196:640:633","206:640:470","216:1146:670","224:1146:670","232:1146:670","240:1146:670","248:1146:670") | ForEach-Object { $clicks.Add($_) }
# match 1: Lock In / glass alternating every 3 s; the pair at 348/351 wins (as in play-2/3/4)
for($t=270; $t -le 348; $t+=6){ $clicks.Add("${t}:1110:560"); $clicks.Add("$($t+3):640:500") }
# popup dismiss clicks, all at 640,500 (no cursor delta -> no camera rotation), used only if Space/Enter did not close the popup
foreach($t in 360,364,368,372){ $clicks.Add("${t}:640:500") }
# match 2 onwards
for($t=402; $t -le ($Seconds-4); $t+=6){ $clicks.Add("${t}:1110:560"); $clicks.Add("$($t+3):640:500") }
$clickStr = $clicks -join ","

$press = New-Object System.Collections.Generic.List[string]
@("100:Enter","106:Enter","110:Enter","114:Enter","126:w","128:w","133:w","141:w","153:w","155:w","159:w","161:w","163:w","165:e","172:space","175:space","178:space","181:space","184:space","187:space","194:Enter","199:Enter","204:space","214:Enter","226:Enter") | ForEach-Object { $press.Add($_) }
# dismiss LEVEL/autosave popups with Enter/Space only
foreach($t in 354,357,360,363,366,369){ $press.Add("${t}:Enter") }
foreach($t in 365,368,371,374,377,380,383,386,389,392,395,398,401){ $press.Add("${t}:space") }
# walk from the reset stand point back to the bar/stool
for($t=373; $t -le 388; $t++){ $press.Add("${t}:w") }
# interact with the stool
for($t=380; $t -le 400; $t+=2){ $press.Add("${t}:e") }
# match-1 dialogue/UI spaces (proven in play-2)
foreach($t in 228..266){ if($t % 2 -eq 0){ $press.Add("${t}:space") } }
foreach($t in 272..362){ if($t % 3 -eq 2){ $press.Add("${t}:space") } }
# match 2 UI spaces
for($t=403; $t -le ($Seconds-3); $t++){ if($t % 3 -eq 1){ $press.Add("${t}:space") } }
$pressStr = $press -join ","

& $cli test $web --seconds $Seconds --query $Query --click $clickStr --press $pressStr --init $js --report $report 2>&1 | Select-Object -Last 7

$rj = Get-Content (Join-Path $report "report.json") -Raw | ConvertFrom-Json
"passed=$($rj.passed) fatal=$($rj.fatal) fps=$($rj.game_fps) mem_peak=$($rj.mem_peak_mb) wasm=$($rj.wasm_mb) page_errors=$($rj.page_errors.Count)"
$c = Get-Content (Join-Path $report "console.txt")
"traps=$(($c | Select-String '\[trap\]').Count) watchdog=$(($c | Select-String 'watchdog').Count) lines=$($c.Count)"
