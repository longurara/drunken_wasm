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
C 'reports/stool-4/before-149s-e.png' 420 680 100 320
C 'reports/stool-6/before-153s-e.png' 540 760 240 460
C 'reports/stool-7/before-157s-e.png' 540 820 340 560
C 'reports/stool-2/before-136s-e.png' 420 660 260 480
