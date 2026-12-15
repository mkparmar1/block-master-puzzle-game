# Builds the 8 Google Play screenshots (1080x1920) from in-game captures.
# Each image: temple-purple background with an accent glow, a two-line benefit headline
# (key word in gold), a short sub line, and the capture inside a gold-rimmed phone frame.
# Play policy: no "Best", "#1", "Top", "Free", prices, awards or "Play now" in the text.
#
# Usage: powershell -ExecutionPolicy Bypass -File scripts/make-store-screenshots.ps1
param(
  [string]$Staged = 'images\2026-12-13\staged',
  [string]$Shots = 'images\2026-12-13',
  [string]$Out = 'images\play-store\2026-12-13'
)
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)
Add-Type -AssemblyName System.Drawing
New-Item -ItemType Directory -Force $Out | Out-Null

$W = 1080; $H = 1920
function C([string]$h, [int]$a = 255) { $c = [System.Drawing.ColorTranslator]::FromHtml($h); [System.Drawing.Color]::FromArgb($a, $c.R, $c.G, $c.B) }
function RoundRect([float]$x, [float]$y, [float]$w, [float]$h, [float]$r) {
  $p = New-Object System.Drawing.Drawing2D.GraphicsPath
  $p.AddArc($x, $y, $r * 2, $r * 2, 180, 90); $p.AddArc($x + $w - $r * 2, $y, $r * 2, $r * 2, 270, 90)
  $p.AddArc($x + $w - $r * 2, $y + $h - $r * 2, $r * 2, $r * 2, 0, 90); $p.AddArc($x, $y + $h - $r * 2, $r * 2, $r * 2, 90, 90)
  $p.CloseFigure(); return $p
}

# One centred headline line made of segments @(@('text', isGold), ...)
function DrawLine($g, $segments, [float]$y, [float]$size) {
  $ff = New-Object System.Drawing.FontFamily 'Segoe UI Black'
  $fmt = [System.Drawing.StringFormat]::GenericTypographic
  $space = $size * 0.26
  $widths = @(); $total = 0
  foreach ($s in $segments) {
    $p = New-Object System.Drawing.Drawing2D.GraphicsPath
    $p.AddString($s[0].TrimEnd(), $ff, 0, $size, (New-Object System.Drawing.PointF 0, 0), $fmt)
    $wd = if ($s[0].Trim().Length -eq 0) { 0 } else { $p.GetBounds().Right }
    if ($s[0].EndsWith(' ')) { $wd += $space }   # keep the space between segments
    $widths += $wd; $total += $wd; $p.Dispose()
  }
  $x = ($W - $total) / 2
  for ($i = 0; $i -lt $segments.Count; $i++) {
    $s = $segments[$i]
    $p = New-Object System.Drawing.Drawing2D.GraphicsPath
    $p.AddString($s[0].TrimEnd(), $ff, 0, $size, (New-Object System.Drawing.PointF $x, $y), $fmt)
    $m = New-Object System.Drawing.Drawing2D.Matrix; $m.Translate(0, 6)
    $sh = $p.Clone(); $sh.Transform($m)
    $g.FillPath((New-Object System.Drawing.SolidBrush (C '#000000' 150)), $sh)
    $pen = New-Object System.Drawing.Pen (C '#1A0B2E'), 10; $pen.LineJoin = 'Round'
    $g.DrawPath($pen, $p)
    if ($s[1]) {
      $r = $p.GetBounds()
      $br = New-Object System.Drawing.Drawing2D.LinearGradientBrush ((New-Object System.Drawing.PointF 0, $r.Top), (New-Object System.Drawing.PointF 0, ($r.Bottom + 1)), (C '#FEF3C7'), (C '#F59E0B'))
      $g.FillPath($br, $p)
    } else { $g.FillPath([System.Drawing.Brushes]::White, $p) }
    $x += $widths[$i]; $p.Dispose()
  }
}

function DrawSub($g, [string]$text, [float]$y) {
  $f = New-Object System.Drawing.Font 'Segoe UI Semibold', 40, ([System.Drawing.FontStyle]::Regular), ([System.Drawing.GraphicsUnit]::Pixel)
  $fmt = New-Object System.Drawing.StringFormat; $fmt.Alignment = 'Center'
  $g.DrawString($text, $f, (New-Object System.Drawing.SolidBrush (C '#000000' 140)), (New-Object System.Drawing.RectangleF 60, ($y + 3), ($W - 120), 120), $fmt)
  $g.DrawString($text, $f, (New-Object System.Drawing.SolidBrush (C '#E9D5FF')), (New-Object System.Drawing.RectangleF 60, $y, ($W - 120), 120), $fmt)
}

function Sparkle($g, [float]$cx, [float]$cy, [float]$r, [int]$a) {
  $p = New-Object System.Drawing.Drawing2D.GraphicsPath
  $pts = @(); for ($k = 0; $k -lt 8; $k++) { $ang = [Math]::PI / 4 * $k - [Math]::PI / 2; $rr = if ($k % 2 -eq 0) { $r } else { $r * 0.22 }; $pts += New-Object System.Drawing.PointF ($cx + [Math]::Cos($ang) * $rr), ($cy + [Math]::Sin($ang) * $rr) }
  $p.AddPolygon($pts); $g.FillPath((New-Object System.Drawing.SolidBrush (C '#FDE68A' $a)), $p); $p.Dispose()
}

function New-StoreImage([string]$file, [string]$shot, $line1, $line2, [string]$sub, [string]$accent) {
  $bmp = New-Object System.Drawing.Bitmap $W, $H
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'; $g.InterpolationMode = 'HighQualityBicubic'; $g.PixelOffsetMode = 'HighQuality'; $g.TextRenderingHint = 'AntiAliasGridFit'
  $bg = New-Object System.Drawing.Drawing2D.LinearGradientBrush ((New-Object System.Drawing.Point 0, 0), (New-Object System.Drawing.Point 0, $H), (C '#2A1058'), (C '#0A0416'))
  $g.FillRectangle($bg, 0, 0, $W, $H)
  $gp = New-Object System.Drawing.Drawing2D.GraphicsPath; $gp.AddEllipse(-160, 520, $W + 320, 1300)
  $pg = New-Object System.Drawing.Drawing2D.PathGradientBrush $gp; $pg.CenterColor = (C $accent 150); $pg.SurroundColors = @((C $accent 0))
  $g.FillPath($pg, $gp)
  for ($k = -4; $k -le 4; $k++) {
    $ray = New-Object System.Drawing.Drawing2D.GraphicsPath
    $ray.AddPolygon(@((New-Object System.Drawing.PointF ($W / 2), -40), (New-Object System.Drawing.PointF ($W / 2 + $k * 260 - 50), 900), (New-Object System.Drawing.PointF ($W / 2 + $k * 260 + 50), 900)))
    $g.FillPath((New-Object System.Drawing.SolidBrush (C '#F5C443' 10)), $ray)
  }
  $rnd = New-Object System.Random 7
  for ($k = 0; $k -lt 26; $k++) { Sparkle $g ($rnd.Next(30, $W - 30)) ($rnd.Next(30, $H - 30)) ($rnd.Next(6, 18)) ($rnd.Next(60, 170)) }

  DrawLine $g $line1 70 104
  DrawLine $g $line2 190 104
  DrawSub $g $sub 322

  $img = [System.Drawing.Image]::FromFile((Resolve-Path $shot))
  $sw = 640; $sh = [int]($sw * $img.Height / $img.Width)
  $sx = ($W - $sw) / 2; $sy = $H - $sh - 36; $bz = 18
  $outer = RoundRect ($sx - $bz) ($sy - $bz) ($sw + 2 * $bz) ($sh + 2 * $bz) 74
  $g.FillPath((New-Object System.Drawing.SolidBrush (C '#000000' 120)), (RoundRect ($sx - $bz + 10) ($sy - $bz + 22) ($sw + 2 * $bz) ($sh + 2 * $bz) 74))
  $g.FillPath((New-Object System.Drawing.SolidBrush (C '#06030D')), $outer)
  $rim = New-Object System.Drawing.Drawing2D.LinearGradientBrush ((New-Object System.Drawing.Point 0, ($sy - $bz)), (New-Object System.Drawing.Point 0, ($sy + $sh + $bz)), (C '#FEF3C7'), (C '#B45309'))
  $g.DrawPath((New-Object System.Drawing.Pen $rim, 7), $outer)
  $screen = RoundRect $sx $sy $sw $sh 56
  $g.SetClip($screen); $g.DrawImage($img, $sx, $sy, $sw, $sh); $g.ResetClip()
  $img.Dispose(); $g.Dispose()
  $bmp.Save($file, [System.Drawing.Imaging.ImageFormat]::Png); $bmp.Dispose()
  "{0}  {1:N0} KB" -f (Split-Path $file -Leaf), ((Get-Item $file).Length / 1KB)
}

New-StoreImage "$Out\01-drag-drop-clear.png" "$Staged\stage-classic.png"      @(,@('Drag, Drop', $false)) @(@('& ', $false), @('Clear!', $true)) 'Fill rows and columns to clear the grid' '#F59E0B'
New-StoreImage "$Out\02-surprises.png"       "$Staged\stage-surprises.png"    @(@('A ', $false), @('Surprise', $true)) @(,@('Every 1,000 Points', $false)) 'Bombs, gold, chests and mystery boxes' '#EF4444'
New-StoreImage "$Out\03-rising-tide.png"     "$Staged\stage-rising-tide.png"  @(,@('Beat the', $false)) @(,@('Rising Tide', $true)) 'Clear the rows before they overflow' '#0EA5E9'
New-StoreImage "$Out\04-block-sudoku.png"    "$Staged\stage-block-sudoku.png" @(,@('Play', $false)) @(,@('Block Sudoku', $true)) 'Rows, columns and 3x3 squares all clear' '#8B5CF6'
New-StoreImage "$Out\05-game-modes.png"      "$Shots\16-more-modes.png"        @(@('7 ', $true), @('Ways', $false)) @(,@('to Play', $false)) 'Classic, Tide, Sudoku, Bomb Rush, Zen and more' '#10B981'
New-StoreImage "$Out\06-board-styles.png"    "$Shots\10-themes-board-styles.png" @(,@('Style Your', $false)) @(,@('Board', $true)) 'Unlock gem blocks, boards and themes' '#D946EF'
New-StoreImage "$Out\07-adventure.png"       "$Shots\15-adventure.png"         @(,@('Explore the', $false)) @(,@('Temple', $true)) 'Clear stage goals on the Adventure map' '#F59E0B'
New-StoreImage "$Out\08-daily-rewards.png"   "$Shots\07-rewards-sun-spin.png"  @(,@('Spin & Claim', $false)) @(,@('Daily Rewards', $true)) 'Daily gifts, Sun Spin and star rewards' '#22C55E'
