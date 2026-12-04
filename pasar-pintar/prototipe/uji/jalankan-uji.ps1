# Menjalankan uji otomatis aplikasi Pasar Pintar di Microsoft Edge (tanpa jendela).
# Cara pakai (dari folder prototipe):  powershell -ExecutionPolicy Bypass -File uji\jalankan-uji.ps1
# Uji memakai web\index.html. Jalankan build-web.ps1 lebih dulu jika pasar-pintar.html diubah.
# AI tidak benar-benar dihubungi: jawaban Pinta ditiru oleh skrip uji.
$ErrorActionPreference = 'Stop'
$enc = New-Object System.Text.UTF8Encoding($false)
$akar = Split-Path -Parent $PSScriptRoot
$kerja = Join-Path $env:TEMP 'pasar-pintar-uji'
New-Item -ItemType Directory -Force $kerja | Out-Null
$edge = "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
if (-not (Test-Path $edge)) { $edge = "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe" }

function Set-Sekali([string]$s, [string]$a, [string]$b) { $i = $s.IndexOf($a); if ($i -lt 0) { throw "Penanda tidak ditemukan: $a" }; return $s.Substring(0, $i) + $b + $s.Substring($i + $a.Length) }

function Invoke-Uji($berkas, $nama) {
  $h = [IO.File]::ReadAllText("$akar\web\index.html", $enc)
  # Data awal: nama siswa tiruan, lalu variabel penting dibuka agar bisa diperiksa skrip uji
  $h = Set-Sekali $h '<head>' "<head>`n<script>try{localStorage.clear();localStorage.setItem('pp_nama',JSON.stringify('Penguji'))}catch(e){}</script>"
  foreach ($v in 'MODUL = {};', 'MISI = [', 'LIT = [', 'S = {') { $n = $v.Split(' ')[0]; $h = Set-Sekali $h "var $v" ("var $n = window.__$n = " + $v.Substring($n.Length + 3)) }
  $h = Set-Sekali $h 'function fmtAI(t){' 'window.__fmtAI = fmtAI; function fmtAI(t){'
  $i = $h.LastIndexOf('</body>'); $h = $h.Substring(0, $i) + '<script>' + [IO.File]::ReadAllText("$PSScriptRoot\$berkas", $enc) + '</script>' + $h.Substring($i)
  New-Item -ItemType Directory -Force "$kerja\$nama" | Out-Null
  [IO.File]::WriteAllText("$kerja\$nama\index.html", $h, $enc)
  $profil = "$kerja\profil-$nama"; Remove-Item $profil -Recurse -Force -ErrorAction SilentlyContinue
  Start-Process -FilePath $edge -ArgumentList '--headless=new', '--disable-gpu', '--no-first-run', "--user-data-dir=$profil", '--virtual-time-budget=200000', '--window-size=360,800', '--dump-dom', ("file:///" + ("$kerja\$nama\index.html" -replace '\\', '/')) -RedirectStandardOutput "$kerja\$nama.html" -RedirectStandardError "$kerja\$nama.err" -Wait -NoNewWindow
  $o = [IO.File]::ReadAllText("$kerja\$nama.html", $enc)
  $m = [regex]::Match($o, '(?s)<pre id="hasil-uji"[^>]*>(.*?)</pre>')
  if ($m.Success) { return [Net.WebUtility]::HtmlDecode($m.Groups[1].Value) -split "`n" }
  $m = [regex]::Match($o, '<title>(HASIL[^<]*)</title>')
  if ($m.Success) { return [Net.WebUtility]::HtmlDecode($m.Groups[1].Value) -split ' \|\| ' }
  return @('HASIL: TIDAK ADA HASIL (uji tidak selesai)')
}

$semuaLulus = $true
foreach ($u in @(@('uji-aplikasi.js', 'aplikasi', 'Seluruh aplikasi'), @('uji-ai-latihan.js', 'ai-latihan', 'Pinta AI di soal latihan'), @('uji-ai-beranda.js', 'ai-beranda', 'Pinta AI di beranda'), @('uji-keluar.js', 'keluar', 'Keluar / ganti nama'))) {
  $hasil = Invoke-Uji $u[0] $u[1]
  Write-Output ("=== " + $u[2] + ": " + $hasil[0] + " (" + ($hasil.Count - 1) + " baris)")
  $hasil | Select-Object -Skip 1 | Where-Object { $_ -match 'GAGAL' } | ForEach-Object { Write-Output "    $_" }
  if ($hasil[0] -notmatch 'SEMUA LULUS') { $semuaLulus = $false }
}
if (-not $semuaLulus) { exit 1 }