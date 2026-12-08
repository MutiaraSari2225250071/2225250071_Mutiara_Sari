# Membuat ikon PNG aplikasi (192 dan 512) dari ikon.svg memakai Microsoft Edge.
# Cukup dijalankan jika ikon.svg diubah:  powershell -ExecutionPolicy Bypass -File .\buat-ikon.ps1
$ErrorActionPreference = 'Stop'
$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
$kerja = Join-Path $env:TEMP 'math-market-ikon'
New-Item -ItemType Directory -Force $kerja | Out-Null
$edge = "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
if (-not (Test-Path $edge)) { $edge = "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe" }

# 1. Edge memotret ikon.svg yang ditaruh di pojok kiri atas halaman
$svg = [IO.File]::ReadAllText((Join-Path $dir 'ikon.svg'))
[IO.File]::WriteAllText("$kerja\ikon.html", "<!doctype html><meta charset='utf-8'><style>body{margin:0}svg{display:block}</style>$svg")
$foto = "$kerja\foto.png"
if (Test-Path $foto) { Remove-Item $foto }
Start-Process $edge -ArgumentList '--headless=new', '--disable-gpu', '--no-first-run', '--force-device-scale-factor=1', '--hide-scrollbars', "--user-data-dir=`"$kerja\profil`"", '--window-size=700,800', "--screenshot=`"$foto`"", ('"file:///' + ("$kerja\ikon.html" -replace '\\', '/') + '"') -Wait

# 2. Potong 512 x 512, lalu simpan dalam dua ukuran
Add-Type -AssemblyName System.Drawing
$asal = New-Object System.Drawing.Bitmap $foto
foreach ($ukuran in 192, 512) {
  $bmp = New-Object System.Drawing.Bitmap $ukuran, $ukuran, ([System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = 'HighQualityBicubic'
  $g.PixelOffsetMode = 'HighQuality'
  $g.Clear([System.Drawing.ColorTranslator]::FromHtml('#0F766E'))
  $g.DrawImage($asal, (New-Object System.Drawing.Rectangle 0, 0, $ukuran, $ukuran), 0, 0, 512, 512, [System.Drawing.GraphicsUnit]::Pixel)
  $bmp.Save((Join-Path $dir "web\ikon-troli-$ukuran.png"), [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose()
}
$asal.Dispose()
Write-Output 'Selesai: web\ikon-troli-192.png dan web\ikon-troli-512.png'
