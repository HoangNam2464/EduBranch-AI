$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (Test-Path -LiteralPath .env) { throw 'Existing .env preserved. Use docker compose up -d --build --wait.' }
$random = [Security.Cryptography.RandomNumberGenerator]::Create()
function New-LocalSecret {
    $bytes = New-Object byte[] 32
    $random.GetBytes($bytes)
    return [BitConverter]::ToString($bytes).Replace('-', '').ToLowerInvariant()
}
$config = [IO.File]::ReadAllText((Join-Path $PSScriptRoot '.env.example'))
$storageKey = New-LocalSecret
$values = @{
    POSTGRES_PASSWORD = New-LocalSecret
    REDIS_PASSWORD = New-LocalSecret
    JWT_SECRET = New-LocalSecret
    AI_SERVICE_API_KEY = New-LocalSecret
    MINIO_ROOT_PASSWORD = $storageKey
    MINIO_SECRET_KEY = $storageKey
    POSTGRES_VOLUME_NAME = 'edubranch_capstone_pg'
    EDUBRANCH_NETWORK_NAME = 'edubranch_capstone_net'
    SWAGGER_ENABLED = 'true'
}
foreach ($entry in $values.GetEnumerator()) {
    $pattern = '(?m)^' + $entry.Key + '=[^\r\n]*'
    if ($config -notmatch $pattern) { throw "Missing setting $($entry.Key)" }
    $config = $config -replace $pattern, ($entry.Key + '=' + $entry.Value)
}
$random.Dispose()
$config = $config -replace '(?m)^([A-Z_]+_CONTAINER_NAME)=edubranch_', '$1=edubranch_capstone_'
$config += "`nCOMPOSE_PROJECT_NAME=edubranch-capstone`nCOMPOSE_FILE=docker-compose.yml;docker-compose.dev.yml`n"
[IO.File]::WriteAllText((Join-Path $PSScriptRoot '.env'), $config, [Text.UTF8Encoding]::new($false))
Write-Output 'Local .env ready.'
