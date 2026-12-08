# Membangun versi web mandiri (PWA) dari prototipe/pasar-pintar.html
# Jalankan di PowerShell:  powershell -ExecutionPolicy Bypass -File .\build-web.ps1
# Hasil: web/index.html. Ikon dibuat terpisah dengan buat-ikon.ps1. manifest.webmanifest dan sw.js sudah ada di folder web/.

$ErrorActionPreference = 'Stop'
$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
$src = Join-Path $dir 'pasar-pintar.html'
$out = Join-Path $dir 'web'
New-Item -ItemType Directory -Force $out | Out-Null

# 1. index.html: bagian sebelum <div id="app"> masuk ke <head>, sisanya ke <body>
$isi = [System.IO.File]::ReadAllText($src, [System.Text.Encoding]::UTF8)
$penanda = '<div id="app"></div>'
$pos = $isi.IndexOf($penanda)
if ($pos -lt 0) { throw "Penanda '$penanda' tidak ditemukan di pasar-pintar.html" }
$kepala = $isi.Substring(0, $pos)
$badan = $isi.Substring($pos)

$headExtra = @'
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="description" content="Belajar Aritmetika Sosial sambil belanja dan berjualan.">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="ikon-troli-192.png" type="image/png">
<link rel="apple-touch-icon" href="ikon-troli-192.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Math Market">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<style>
:root{color-scheme:light;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}
body{margin:0}
img{max-width:100%}
[hidden]{display:none!important}
</style>
<script>window.PP_WEB = true;</script>
'@

$bodyExtra = @'
<script>
if ('serviceWorker' in navigator) {
  window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
}
</script>
'@

$html = "<!doctype html>`n<html lang=`"id`">`n<head>`n$headExtra$kepala</head>`n<body>`n$badan`n$bodyExtra</body>`n</html>`n"
[System.IO.File]::WriteAllText((Join-Path $out 'index.html'), $html, (New-Object System.Text.UTF8Encoding($false)))

Write-Output "Selesai. Folder siap diunggah: $out"
Get-ChildItem $out | Select-Object Name, Length | Format-Table -AutoSize
