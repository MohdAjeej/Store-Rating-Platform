$ports = @(5000, 5173, 5174, 5175, 5176)
$connections = Get-NetTCPConnection -LocalPort $ports -State Listen -ErrorAction SilentlyContinue

if (-not $connections) {
  Write-Host "No dev servers found on ports $($ports -join ', ')."
  exit 0
}

$processIds = $connections | Select-Object -ExpandProperty OwningProcess -Unique

foreach ($processId in $processIds) {
  $process = Get-Process -Id $processId -ErrorAction SilentlyContinue
  if ($process -and $process.ProcessName -eq 'node') {
    Stop-Process -Id $processId -Force
    Write-Host "Stopped node process $processId."
  } elseif ($process) {
    Write-Host "Skipped $($process.ProcessName) process $processId."
  }
}
