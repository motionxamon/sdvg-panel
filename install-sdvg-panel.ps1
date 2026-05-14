$ErrorActionPreference = "Stop"

$source = Join-Path $PSScriptRoot "SDVG Panel"
$cepRoot = Join-Path $env:APPDATA "Adobe\CEP\extensions"
$target = Join-Path $cepRoot "SDVG Panel"

if (-not (Test-Path -LiteralPath $source)) {
  throw "Source folder not found: $source"
}

New-Item -ItemType Directory -Force -Path $cepRoot | Out-Null

if (Test-Path -LiteralPath $target) {
  Remove-Item -LiteralPath $target -Recurse -Force
}

Copy-Item -LiteralPath $source -Destination $target -Recurse -Force

$csxsVersions = "CSXS.9", "CSXS.10", "CSXS.11", "CSXS.12", "CSXS.13"
foreach ($version in $csxsVersions) {
  $path = "HKCU:\Software\Adobe\$version"
  New-Item -Path $path -Force | Out-Null
  New-ItemProperty -Path $path -Name "PlayerDebugMode" -Value "1" -PropertyType String -Force | Out-Null
}

Write-Host "Installed to: $target"
Write-Host "Restart After Effects, then open Window > Extensions > SDVG Panel"
