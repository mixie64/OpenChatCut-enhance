# Start OpenChatCut with a clean but COMPLETE environment.
# Full agent shell env has variable(s) that hang Electron at ~38MB, so use an allow-list.
# IMPORTANT: include Windows system vars, especially ProgramData. In Git Bash
# PROGRAMDATA is empty while ProgramData has a value; a missing ProgramData makes
# the Remotion renderer fail with "%SystemDrive%/ProgramData" paths and
# "browser signal does not support clock thread frames" during export.
$vars = @('PATH','SYSTEMROOT','USERPROFILE','APPDATA','LOCALAPPDATA','TEMP','TMP','COMSPEC','PATHEXT','NUMBER_OF_PROCESSORS','PROCESSOR_ARCHITECTURE','OS','SYSTEMDRIVE','WINDIR','ProgramData')
$envBlock = @{}
foreach ($v in $vars) { $val = [Environment]::GetEnvironmentVariable($v); if ($null -ne $val -and $val -ne '') { $envBlock[$v] = $val } }
if (-not $envBlock.ContainsKey('ProgramData') -or [string]::IsNullOrEmpty($envBlock['ProgramData'])) { $envBlock['ProgramData'] = 'C:\ProgramData' }
# Start the fast-export service together with OpenChatCut. Launch through
# explorer.exe + a VBS starter so pythonw is reparented to the desktop shell
# and is not reaped when this helper script exits.
if (-not (Get-NetTCPConnection -LocalPort 5198 -State Listen -ErrorAction SilentlyContinue)) {
  & explorer.exe "<APP_DIR>\start_fast_export.vbs"
  Write-Host "Fast-export service started on port 5198"
}

$appListening = Get-NetTCPConnection -LocalPort 5199 -State Listen -ErrorAction SilentlyContinue
if (-not $appListening) {
  $exe = "<APP_DIR>\OpenChatCut.exe"
  $wd  = "<APP_DIR>"
  if ($PSVersionTable.PSVersion.Major -ge 7) {
    $p = Start-Process -FilePath $exe -WorkingDirectory $wd -Environment $envBlock -PassThru
  } else {
    # Windows PowerShell 5.1 has no -Environment, and ProcessStartInfo.EnvironmentVariables
    # is unusable here. A full allow-list also drops vars Electron needs (HOMEDRIVE,
    # COMPUTERNAME, ProgramFiles...), so remove only the agent-injected ones that
    # actually break it. ELECTRON_RUN_AS_NODE is the fatal one: it makes the GUI
    # binary run as plain Node and exit silently.
    $bad = @('ELECTRON_RUN_AS_NODE','NODE_OPTIONS','HTTP_PROXY','http_proxy','HTTPS_PROXY','https_proxy','ALL_PROXY','all_proxy','NO_PROXY','no_proxy')
    foreach ($k in $bad) { [Environment]::SetEnvironmentVariable($k, $null, 'Process') }
    if ([string]::IsNullOrEmpty([Environment]::GetEnvironmentVariable('ProgramData'))) {
      [Environment]::SetEnvironmentVariable('ProgramData', 'C:\ProgramData', 'Process')
    }
    # Launch through explorer.exe so the GUI is reparented to the desktop shell.
    # A direct Start-Process child is reaped when this helper exits, taking 5199 down.
    & explorer.exe $exe
    $p = $null
  }
}
Start-Sleep -Seconds 20
if (Get-NetTCPConnection -LocalPort 5199 -State Listen -ErrorAction SilentlyContinue) {
  Write-Host "OpenChatCut started. Editor: http://127.0.0.1:5199/"
} else {
  Write-Host "Started but port 5199 not listening yet; wait a few seconds."
}
