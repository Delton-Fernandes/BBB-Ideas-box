# ============================================================
# Dev Club Idea Box — One-shot deploy script (Windows PowerShell)
# ============================================================
# Prerequisites:
#   - Azure CLI installed (az)
#   - Azure Functions Core Tools (func)
#   - Logged in: az login
# ============================================================

$ErrorActionPreference = "Stop"

# ---- Configure these ----
$ResourceGroup    = "dev-club-idea-box-rg"
$Location         = "uksouth"
$BaseName         = "devclubidea"
$AdminPassword    = if ($env:ADMIN_PASSWORD)     { $env:ADMIN_PASSWORD }     else { "CHANGE_ME_ADMIN_PASSWORD" }
$AdminTokenSecret = if ($env:ADMIN_TOKEN_SECRET) { $env:ADMIN_TOKEN_SECRET } else { [Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Max 256 })) }
$CorsOrigins      = if ($env:CORS_ORIGINS)       { $env:CORS_ORIGINS }       else { "*" }

Write-Host "🎯 Deploying Dev Club Idea Box to Azure..." -ForegroundColor Cyan
Write-Host "   Resource Group: $ResourceGroup"
Write-Host "   Location:       $Location`n"

# ---- Create Resource Group ----
Write-Host "📦 Creating resource group..." -ForegroundColor Cyan
az group create --name $ResourceGroup --location $Location --output none

# ---- Deploy Bicep ----
Write-Host "🏗️  Deploying infrastructure (Bicep)..." -ForegroundColor Cyan
$deployment = az deployment group create `
  --resource-group $ResourceGroup `
  --template-file main.bicep `
  --parameters baseName=$BaseName adminPassword=$AdminPassword adminTokenSecret=$AdminTokenSecret corsAllowedOrigins=$CorsOrigins `
  --output json | ConvertFrom-Json

$StorageName     = $deployment.properties.outputs.storageAccountName.value
$FunctionAppName = $deployment.properties.outputs.functionAppName.value
$ApiBaseUrl      = $deployment.properties.outputs.apiBaseUrl.value

Write-Host "`n✅ Infrastructure deployed" -ForegroundColor Green
Write-Host "   Storage:      $StorageName"
Write-Host "   Function App: $FunctionAppName"
Write-Host "   API URL:      $ApiBaseUrl`n"

# ---- Enable static website hosting ----
Write-Host "🌐 Enabling static website hosting..." -ForegroundColor Cyan
az storage blob service-properties update `
  --account-name $StorageName `
  --static-website `
  --index-document "index.html" `
  --404-document "index.html" `
  --auth-mode login `
  --output none

$StaticUrl = az storage account show `
  --name $StorageName `
  --query "primaryEndpoints.web" `
  --output tsv

Write-Host "   Static site URL: $StaticUrl`n"

# ---- Deploy Functions ----
Write-Host "⚙️  Deploying Azure Functions..." -ForegroundColor Cyan
Push-Location "..\api"
npm install --production
func azure functionapp publish $FunctionAppName --javascript
Pop-Location

# ---- Inject API URL into frontend ----
Write-Host "`n🎨 Configuring frontend with API URL..." -ForegroundColor Cyan
"window.API_BASE_URL_OVERRIDE = '$ApiBaseUrl';" | Out-File -Encoding utf8 "..\frontend\js\config.js"

# ---- Upload frontend to static website ----
Write-Host "📤 Uploading frontend to `$web container..." -ForegroundColor Cyan
az storage blob upload-batch `
  --account-name $StorageName `
  --destination '$web' `
  --source ..\frontend `
  --overwrite `
  --auth-mode login `
  --output none

Write-Host "`n🎉 Deployment complete!" -ForegroundColor Green
Write-Host ""
Write-Host "   🌐 Frontend URL: $StaticUrl" -ForegroundColor Yellow
Write-Host "   ⚙️  API URL:      $ApiBaseUrl" -ForegroundColor Yellow
Write-Host "   🔑 Admin login:  $($StaticUrl)admin.html" -ForegroundColor Yellow
Write-Host ""
Write-Host "⚠️  IMPORTANT:" -ForegroundColor Red
Write-Host "   Admin password:  $AdminPassword"
Write-Host "   Save it somewhere safe (or set `$env:ADMIN_PASSWORD before deploying)."