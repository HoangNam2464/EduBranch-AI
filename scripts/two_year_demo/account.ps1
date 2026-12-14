param(
    [Parameter(Mandatory)][string]$Directory,
    [Parameter(Mandatory)][ValidatePattern('^(student(0[1-9]|[1-4][0-9]|50)|lecturer0[1-5])$')][string]$Account
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Security
Add-Type -AssemblyName System.Windows.Forms
$path = Join-Path $Directory 'accounts.dpapi'
$encrypted = [IO.File]::ReadAllBytes($path)
$bytes = [Security.Cryptography.ProtectedData]::Unprotect($encrypted,$null,'CurrentUser')
try {
    $email = $Account.ToLowerInvariant() + '@example.test'
    $entry = ([Text.Encoding]::UTF8.GetString($bytes) | ConvertFrom-Json).$email
    if (!$entry) { throw 'Missing demo account' }
    [void][Windows.Forms.MessageBox]::Show($entry, $email)
} finally {
    [Array]::Clear($bytes,0,$bytes.Length)
    $entry = $null
}
