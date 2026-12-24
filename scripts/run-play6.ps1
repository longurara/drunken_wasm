param(
  [string]$Name = "play-6",
  [int]$Seconds = 1000,
  [string]$Query = "lowq=1"
)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$cli = Join-Path $root "UEWASM\rustlift\target\release\uewasm-cli.exe"
$web = Join-Path $root "builds\PUKEY_GODDESS_SHOT_TRICK\web"
$report = Join-Path $root "reports\$Name"

# Three bar interactions after matches 1, 2 and 3: pitch down ~53 deg to the stool/bar, then small yaw sweep.
$moves = @(
  @(147500,-50,-67), @(150500,3,-12), @(158500,0,62),
  @(374500,0,70), @(376500,0,70), @(378500,0,70), @(380500,0,50), @(382500,0,30), @(384500,0,30), @(386500,0,30), @(388500,0,30),
  @(391000,-60,0), @(394000,120,0), @(397000,-60,0),
  @(521500,0,70), @(523500,0,70), @(525500,0,70), @(527500,0,50), @(529500,0,30), @(531500,0,30), @(533500,0,30), @(535500,0,30),
  @(538000,-60,0), @(541000,120,0), @(544000,-60,0),
  @(681500,0,70), @(683500,0,70), @(685500,0,70), @(687500,0,50), @(689500,0,30), @(691500,0,30), @(693500,0,30), @(695500,0,30),
  @(698000,-60,0), @(701000,120,0), @(704000,-60,0)
)
$mv = ($moves | ForEach-Object { "[$($_[0]),$($_[1]),$($_[2])]" }) -join ","
$js = "const c=()=>document.getElementById('canvas'); const mv=(dx,dy)=>{c().dispatchEvent(new MouseEvent('mousemove',{bubbles:true,clientX:640,clientY:360,movementX:dx,movementY:dy})); console.log('[mv] '+dx+','+dy);}; for(const [t,dx,dy] of [$mv]){ setTimeout(()=>mv(dx,dy),t); }"

$clicks = New-Object System.Collections.Generic.List[string]
@("44:640:482","54:640:600","64:1168:685","86:640:432","97:640:568","105:1080:585","108:1080:585","111:1080:585","114:1080:585","131:1080:700","137:990:670","145:1095:780","191:640:470","196:640:633","206:640:470","216:1146:670","224:1146:670","232:1146:670","240:1146:670","248:1146:670") | ForEach-Object { $clicks.Add($_) }
# match 1 ends with the pair 348:1110 / 351:640
for($t=270; $t -le 348; $t+=6){ $clicks.Add("${t}:1110:560"); $clicks.Add("$($t+3):640:500") }
foreach($t in 360,364,368,372){ $clicks.Add("${t}:640:500") }
# match 2 ends with the pair 486:1110 / 489:640
for($t=402; $t -le 486; $t+=6){ $clicks.Add("${t}:1110:560"); $clicks.Add("$($t+3):640:500") }
foreach($t in 495,500,505,510,515,519){ $clicks.Add("${t}:640:500") }
# match 3 (Level 1 Round 3) ends with the pair 636:1110 / 639:640
for($t=552; $t -le 636; $t+=6){ $clicks.Add("${t}:1110:560"); $clicks.Add("$($t+3):640:500") }
foreach($t in 645,650,655,660,665,670,675){ $clicks.Add("${t}:640:500") }
# Level 2 onwards: alternating Lock In / glass
for($t=712; $t -le ($Seconds-4); $t+=6){ $clicks.Add("${t}:1110:560"); $clicks.Add("$($t+3):640:500") }
$clickStr = $clicks -join ","

$press = New-Object System.Collections.Generic.List[string]
@("100:Enter","106:Enter","110:Enter","114:Enter","126:w","128:w","133:w","141:w","153:w","155:w","159:w","161:w","163:w","165:e","172:space","175:space","178:space","181:space","184:space","187:space","194:Enter","199:Enter","204:space","214:Enter","226:Enter") | ForEach-Object { $press.Add($_) }
foreach($t in 354,357,360,363,366,369){ $press.Add("${t}:Enter") }
for($t=365; $t -le 401; $t+=3){ $press.Add("${t}:space") }
# bar routine 1 (walk, E talk, spaces)
for($t=373; $t -le 388; $t++){ $press.Add("${t}:w") }
for($t=380; $t -le 400; $t+=2){ $press.Add("${t}:e") }
# match 1 dialogue/UI spaces
foreach($t in 228..266){ if($t % 2 -eq 0){ $press.Add("${t}:space") } }
foreach($t in 272..362){ if($t % 3 -eq 2){ $press.Add("${t}:space") } }
# match 2 UI spaces
for($t=403; $t -le 490; $t++){ if($t % 3 -eq 1){ $press.Add("${t}:space") } }
# match 2 end: popups/dialogues spaces
for($t=492; $t -le 518; $t+=2){ $press.Add("${t}:space") }
# bar routine 2
for($t=523; $t -le 538; $t++){ $press.Add("${t}:w") }
for($t=530; $t -le 550; $t+=2){ $press.Add("${t}:e") }
for($t=521; $t -le 551; $t+=2){ $press.Add("${t}:space") }
# match 3 UI spaces
for($t=553; $t -le 646; $t++){ if($t % 3 -eq 1){ $press.Add("${t}:space") } }
# match 3 end
for($t=648; $t -le 678; $t+=2){ $press.Add("${t}:space") }
# bar routine 3 (after 3 Level-1 wins)
for($t=680; $t -le 695; $t++){ $press.Add("${t}:w") }
for($t=686; $t -le 706; $t+=2){ $press.Add("${t}:e") }
for($t=680; $t -le 710; $t+=2){ $press.Add("${t}:space") }
# Level 2 UI spaces
for($t=713; $t -le ($Seconds-3); $t++){ if($t % 3 -eq 1){ $press.Add("${t}:space") } }
$pressStr = $press -join ","

& $cli test $web --seconds $Seconds --query $Query --click $clickStr --press $pressStr --init $js --report $report 2>&1 | Select-Object -Last 7

$rj = Get-Content (Join-Path $report "report.json") -Raw | ConvertFrom-Json
"passed=$($rj.passed) fatal=$($rj.fatal) fps=$($rj.game_fps) mem_peak=$($rj.mem_peak_mb) wasm=$($rj.wasm_mb) page_errors=$($rj.page_errors.Count)"
$c = Get-Content (Join-Path $report "console.txt")
"traps=$(($c | Select-String '\[trap\]').Count) watchdog=$(($c | Select-String 'watchdog').Count) lines=$($c.Count)"
