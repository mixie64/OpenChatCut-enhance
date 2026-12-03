# Keeps the OpenChatCut fast-export service (port 5198) alive.
# Launched at logon by a Windows scheduled task, so it is not tied to any
# WorkBuddy tool process and its child pythonw process survives shell exits.
$pyw = "<PYTHONW>"
$script = "<APP_DIR>\occ_fast_export_server.py"

while ($true) {
    $listen = Get-NetTCPConnection -LocalPort 5198 -State Listen -ErrorAction SilentlyContinue
    if (-not $listen) {
        if (Test-Path -LiteralPath $pyw) {
            Start-Process -FilePath $pyw -ArgumentList $script -WindowStyle Hidden -ErrorAction SilentlyContinue
        }
    }
    Start-Sleep -Seconds 2
}
