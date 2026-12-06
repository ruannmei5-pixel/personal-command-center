param([string]$Project = 'D:\Projects\Command Center\command-center')
$ErrorActionPreference = 'Stop'
Write-Host '=== CCFS Smart Retrieval HTTP Diagnostic ==='
$server = Join-Path $Project 'backend\src\server.js'
if (-not (Test-Path $server)) { throw "Missing $server" }
Write-Host ('Backend import: ' + [bool](Select-String -Quiet -Path $server -Pattern 'registerAiRetrievalRoutes.*from'))
Write-Host ('Backend call: ' + [bool](Select-String -Quiet -Path $server -Pattern 'registerAiRetrievalRoutes\(app'))
$ports = @(4320,5173)
foreach($port in $ports) {
  $listeners = @(Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue)
  if($listeners.Count -eq 0){ Write-Host "Port $port : no listener"; continue }
  foreach($l in $listeners){
    $proc = Get-CimInstance Win32_Process -Filter "ProcessId = $($l.OwningProcess)" -ErrorAction SilentlyContinue
    Write-Host ("Port {0}: PID {1}, process {2}" -f $port,$l.OwningProcess,$proc.Name)
    if($proc.CommandLine){Write-Host ('  Command: '+$proc.CommandLine)}
  }
}
$payload = '{"query":"OSPF","sources":["notes"]}'
foreach($base in @('http://127.0.0.1:4320','http://localhost:5173')){
  try {
    $res=Invoke-WebRequest -Uri "$base/api/sync/ai/context/search" -Method Post -ContentType 'application/json' -Headers @{'Origin'='http://localhost:5173';'X-CCFS-Client'='1'} -Body $payload -SkipHttpErrorCheck -TimeoutSec 8
    Write-Host ("POST {0}: HTTP {1}" -f $base,$res.StatusCode)
    if($res.StatusCode -eq 401){Write-Host '  Expected without session: endpoint is REGISTERED.'}
    elseif($res.StatusCode -eq 404){Write-Host '  Endpoint NOT FOUND: check server code registration and restart backend.'}
    elseif($res.StatusCode -eq 403){Write-Host '  Origin/CSRF rejected. Check CCFS_ALLOWED_ORIGIN.'}
    else{Write-Host ('  Response: '+ ($res.Content | Out-String).Trim().Substring(0,[math]::Min(300,($res.Content | Out-String).Trim().Length)))}
  } catch {Write-Host ("POST {0}: unreachable or request failed: {1}" -f $base,$_.Exception.Message)}
}
