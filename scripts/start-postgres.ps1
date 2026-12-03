$ErrorActionPreference = 'Stop'
$projectRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$dataPath = Join-Path $projectRoot '.local-pg'
$markerPath = Join-Path $dataPath 'HABITAT_ISOLATED_CLUSTER'
$pgBin = if ($env:HABITAT_PG_BIN) { $env:HABITAT_PG_BIN } else { 'C:\Program Files\PostgreSQL\18\bin' }
if (-not $dataPath.StartsWith($projectRoot + [System.IO.Path]::DirectorySeparatorChar)) { throw 'Unsafe cluster path' }
if (Test-Path (Join-Path $dataPath 'PG_VERSION')) {
 if (-not (Test-Path $markerPath)) { throw 'Refusing an existing cluster without Habitat ownership marker' }
} else {
 if ((Test-Path $dataPath) -and (Get-ChildItem -LiteralPath $dataPath -Force | Select-Object -First 1)) { throw 'Cluster target is not empty' }
 & (Join-Path $pgBin 'initdb.exe') -D $dataPath -U habitat_local --auth=trust --encoding=UTF8 --locale=C
 if ($LASTEXITCODE -ne 0) { throw 'initdb failed' }
 Set-Content -LiteralPath $markerPath -Value 'Habitat AI isolated local integration cluster; localhost only'
}
& (Join-Path $pgBin 'pg_ctl.exe') -D $dataPath status
if ($LASTEXITCODE -ne 0) {
 & (Join-Path $pgBin 'pg_ctl.exe') -D $dataPath -l (Join-Path $dataPath 'server.log') -o '-p 55441 -h 127.0.0.1' -w start
 if ($LASTEXITCODE -ne 0) { throw 'Could not start Habitat local database' }
}
Write-Output 'Habitat isolated PostgreSQL: 127.0.0.1:55441, user habitat_local, database habitat_integration'
