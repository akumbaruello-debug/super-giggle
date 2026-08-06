$ErrorActionPreference = 'Continue'
Set-Location 'c:\Users\ratus\Desktop\ello\ticketing-system'
npm run build 2>&1 | Out-File -FilePath 'build-output.log' -Encoding utf8
Write-Host "EXIT_CODE: $LASTEXITCODE"