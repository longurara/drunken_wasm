Add-Type -AssemblyName System.Drawing
function C($p, $x0, $x1, $y0, $y1) {
  $b = [System.Drawing.Bitmap]::FromFile($p)
  $sx = 0.0; $sy = 0.0; $n = 0
  $minx = 9999; $maxx = 0; $miny = 9999; $maxy = 0
  for ($y = $y0; $y -lt $y1; $y++) {
    for ($x = $x0; $x -lt $x1; $x++) {
      $c = $b.GetPixel($x, $y)
      if ($c.R -gt 190 -and $c.G -gt 100 -and $c.G -lt 190 -and $c.B -gt 60 -and $c.B -lt 150 -and ($c.R - $c.B) -gt 60) {
        $sx += $x; $sy += $y; $n++
        if ($x -lt $minx) { $minx = $x }; if ($x -gt $maxx) { $maxx = $x }
        if ($y -lt $miny) { $miny = $y }; if ($y -gt $maxy) { $maxy = $y }
      }
    }
  }
  $b.Dispose()
  if ($n -eq 0) { Write-Output ("{0}: none" -f (Split-Path $p -Leaf)); return }
  Write-Output ("{0}: n=$n c=({1:N1},{2:N1}) bbox=({3},{4})-({5},{6})" -f (Split-Path $p -Leaf), ($sx/$n), ($sy/$n), $minx, $miny, $maxx, $maxy)
}
C 'reports/stool-11/before-162s-e.png' 560 760 300 420
C 'reports/stool-11/before-168s-Enter.png' 520 800 340 480
C 'reports/stool-11/before-165s- .png' 560 760 280 420

