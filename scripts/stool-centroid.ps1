Add-Type -AssemblyName System.Drawing
function Centroid($path) {
  $bmp = [System.Drawing.Bitmap]::FromFile($path)
  $sx=0.0; $sy=0.0; $n=0
  for ($y=0; $y -lt $bmp.Height; $y+=2) {
    for ($x=0; $x -lt $bmp.Width; $x+=2) {
      $c = $bmp.GetPixel($x,$y)
      if ($c.R -gt 180 -and $c.G -gt 90 -and $c.G -lt 200 -and $c.B -gt 60 -and $c.B -lt 170 -and ($c.R-$c.B) -gt 50) { $sx+=$x; $sy+=$y; $n++ }
    }
  }
  $bmp.Dispose()
  if ($n -eq 0) { return "none" }
  return ("n=$n cx={0:N1} cy={1:N1}" -f ($sx/$n), ($sy/$n))
}
foreach ($p in $args) { Write-Output ("{0}: {1}" -f (Split-Path $p -Leaf), (Centroid $p)) }
