$ErrorActionPreference = "Stop"

$source = $PSScriptRoot
$cepRoot = Join-Path $env:APPDATA "Adobe\CEP\extensions"
$target = Join-Path $cepRoot "SDVG Panel"

New-Item -ItemType Directory -Force -Path $cepRoot | Out-Null

if ((Test-Path -LiteralPath $target) -and ((Resolve-Path -LiteralPath $target).Path -ne (Resolve-Path -LiteralPath $source).Path)) {
  Remove-Item -LiteralPath $target -Recurse -Force
}

if ((Resolve-Path -LiteralPath $target -ErrorAction SilentlyContinue).Path -ne (Resolve-Path -LiteralPath $source).Path) {
  Copy-Item -LiteralPath $source -Destination $target -Recurse -Force
}

$csxsVersions = "CSXS.9", "CSXS.10", "CSXS.11", "CSXS.12", "CSXS.13"
foreach ($version in $csxsVersions) {
  $path = "HKCU:\Software\Adobe\$version"
  New-Item -Path $path -Force | Out-Null
  New-ItemProperty -Path $path -Name "PlayerDebugMode" -Value "1" -PropertyType String -Force | Out-Null
}

Write-Host "Installed to: $target"
Write-Host "Restart After Effects, then open Window > Extensions > SDVG Panel"
