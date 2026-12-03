# OpenChatCut high-performance launch presets
# Run with:  .\start_fast.ps1 fast     (or balanced / safe)
# Then export and compare speed.

param([string]$Preset = "fast")

$envBlock = @{}
$vars = @('PATH','SYSTEMROOT','USERPROFILE','APPDATA','LOCALAPPDATA','TEMP','TMP','COMSPEC','PATHEXT','NUMBER_OF_PROCESSORS','PROCESSOR_ARCHITECTURE','OS','SYSTEMDRIVE','WINDIR','ProgramData')
foreach ($v in $vars) {
  $val = [Environment]::GetEnvironmentVariable($v)
  if ($null -ne $val -and $val -ne '') { $envBlock[$v] = $val }
}
if (-not $envBlock.ContainsKey('ProgramData') -or [string]::IsNullOrEmpty($envBlock['ProgramData'])) {
  $envBlock['ProgramData'] = 'C:\ProgramData'
}

switch ($Preset.ToLower()) {
  "fast" {
    # WebCodecs decoding is much faster than the Windows default "offthread".
    $envBlock['OPENCHATCUT_RENDER_CONCURRENCY'] = '8'
    $envBlock['CC_RENDER_VIDEO_DECODER'] = 'webcodecs'
    $envBlock['CC_RENDER_GL'] = 'angle'
    Write-Host "PRESET: fast - concurrency 8, WebCodecs decoder, GL angle"
  }
  "balanced" {
    $envBlock['OPENCHATCUT_RENDER_CONCURRENCY'] = '6'
    $envBlock['CC_RENDER_VIDEO_DECODER'] = 'webcodecs'
    $envBlock['CC_RENDER_GL'] = 'angle'
    Write-Host "PRESET: balanced - concurrency 6, WebCodecs decoder"
  }
  "safe" {
    $envBlock['OPENCHATCUT_RENDER_CONCURRENCY'] = '4'
    $envBlock['CC_RENDER_VIDEO_DECODER'] = 'webcodecs'
    $envBlock['CC_RENDER_GL'] = 'angle'
    Write-Host "PRESET: safe - concurrency 4, WebCodecs decoder, low RAM"
  }
  default {
    Write-Host "Unknown preset. Use: fast | balanced | safe"
    exit 1
  }
}

if (-not (Get-NetTCPConnection -LocalPort 5198 -State Listen -ErrorAction SilentlyContinue)) {
  $py = "<PYTHON>"
  if (-not (Test-Path $py)) { $py = "python" }
  Start-Process -FilePath $py -ArgumentList "<APP_DIR>\occ_fast_export_server.py" -WindowStyle Hidden
  Write-Host "Fast-export service started on port 5198"
}

$p = Start-Process -FilePath "<APP_DIR>\OpenChatCut.exe" -WorkingDirectory "<APP_DIR>" -Environment $envBlock -PassThru
Start-Sleep -Seconds 20
if (Get-NetTCPConnection -LocalPort 5199 -State Listen -ErrorAction SilentlyContinue) {
  Write-Host "Started. http://127.0.0.1:5199/"
} else {
  Write-Host "Started but port not listening yet."
}
