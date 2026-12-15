# Local only. Requires JDK keytool and authenticated GitHub CLI.
$ErrorActionPreference = 'Stop'
$Repo = 'lvnl123/Leafora'
Get-Command keytool -ErrorAction Stop | Out-Null
Get-Command gh -ErrorAction Stop | Out-Null
gh auth status
if ($LASTEXITCODE -ne 0) { throw 'Run gh auth login first.' }
$Dir = Join-Path $HOME 'Leafora-private-signing'
New-Item -ItemType Directory -Force -Path $Dir | Out-Null
$Key = Join-Path $Dir 'leafora-release.p12'
$Existing = gh secret list --repo $Repo --json name
if ($LASTEXITCODE -ne 0) { throw 'Unable to check existing signing secrets.' }
if (!(Test-Path $Key) -and ($Existing -match 'LEAFORA_KEYSTORE_BASE64|LEAFORA_KEYSTORE_PASSWORD')) {
    throw 'Signing secrets already exist. Restore the original local key; do not generate another.'
}
function Set-LeaforaSecret([string]$Name,[string]$Value) {
    $Info = New-Object System.Diagnostics.ProcessStartInfo
    $Info.FileName = (Get-Command gh).Source
    $Info.Arguments = "secret set $Name --repo $Repo"
    $Info.UseShellExecute = $false
    $Info.RedirectStandardInput = $true
    $Process = [System.Diagnostics.Process]::Start($Info)
    try {
        $Process.StandardInput.Write($Value)
        $Process.StandardInput.Close()
        $Process.WaitForExit()
        if ($Process.ExitCode -ne 0) { throw "Could not set $Name." }
    } finally { $Process.Dispose() }
}
$Secure = Read-Host 'Enter a strong keystore password (at least 12 characters; remember it)' -AsSecureString
$Ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($Secure)
try {
    $env:LEAFORA_LOCAL_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($Ptr)
    if ($env:LEAFORA_LOCAL_PASSWORD.Length -lt 12 -or $env:LEAFORA_LOCAL_PASSWORD -notmatch '^[!-~]+
    if (!(Test-Path $Key)) {
        keytool -genkeypair -alias leafora -keyalg RSA -keysize 3072 -validity 10000 -storetype PKCS12 -keystore $Key -storepass:env LEAFORA_LOCAL_PASSWORD -keypass:env LEAFORA_LOCAL_PASSWORD -dname 'CN=Leafora'
        if ($LASTEXITCODE -ne 0) { throw 'Key generation failed.' }
    }
    keytool -list -alias leafora -storetype PKCS12 -keystore $Key -storepass:env LEAFORA_LOCAL_PASSWORD
    if ($LASTEXITCODE -ne 0) { throw 'Existing key or password invalid. Do not replace the key.' }
    Set-LeaforaSecret 'LEAFORA_KEYSTORE_BASE64' ([Convert]::ToBase64String([IO.File]::ReadAllBytes($Key)))
    Set-LeaforaSecret 'LEAFORA_KEYSTORE_PASSWORD' $env:LEAFORA_LOCAL_PASSWORD
    Write-Host "Signing configured. Keep an encrypted offline backup of $Key and your password."
    gh workflow run android.yml --repo $Repo --ref main
    if ($LASTEXITCODE -ne 0) { throw 'Secrets set. Start android.yml manually in GitHub Actions.' }
} finally {
    Remove-Item Env:LEAFORA_LOCAL_PASSWORD -ErrorAction SilentlyContinue
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($Ptr)
}
) { throw 'Use at least 12 printable ASCII characters without spaces.' }
    if (!(Test-Path $Key)) {
        keytool -genkeypair -alias leafora -keyalg RSA -keysize 3072 -validity 10000 -storetype PKCS12 -keystore $Key -storepass:env LEAFORA_LOCAL_PASSWORD -keypass:env LEAFORA_LOCAL_PASSWORD -dname 'CN=Leafora'
        if ($LASTEXITCODE -ne 0) { throw 'Key generation failed.' }
    }
    keytool -list -alias leafora -storetype PKCS12 -keystore $Key -storepass:env LEAFORA_LOCAL_PASSWORD
    if ($LASTEXITCODE -ne 0) { throw 'Existing key or password invalid. Do not replace the key.' }
    [Convert]::ToBase64String([IO.File]::ReadAllBytes($Key)) | gh secret set LEAFORA_KEYSTORE_BASE64 --repo $Repo
    if ($LASTEXITCODE -ne 0) { throw 'Could not set keystore secret.' }
    $env:LEAFORA_LOCAL_PASSWORD | gh secret set LEAFORA_KEYSTORE_PASSWORD --repo $Repo
    if ($LASTEXITCODE -ne 0) { throw 'Could not set password secret.' }
    Write-Host "Signing configured. Keep an encrypted offline backup of $Key and your password."
    gh workflow run android.yml --repo $Repo --ref main
    if ($LASTEXITCODE -ne 0) { throw 'Secrets set. Start android.yml manually in GitHub Actions.' }
} finally {
    Remove-Item Env:LEAFORA_LOCAL_PASSWORD -ErrorAction SilentlyContinue
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($Ptr)
}
