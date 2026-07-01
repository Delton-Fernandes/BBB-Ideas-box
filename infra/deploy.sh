#!/usr/bin/env bash
# ============================================================
# Dev Club Idea Box — One-shot deploy script (Mac/Linux)
# ============================================================
# Prerequisites:
#   - Azure CLI installed (az)
#   - Azure Functions Core Tools (func)
#   - Logged in: az login
# ============================================================

set -e

# ---- Configure these ----
RESOURCE_GROUP="dev-club-idea-box-rg"
LOCATION="uksouth"
BASE_NAME="devclubidea"
ADMIN_PASSWORD="${ADMIN_PASSWORD:-CHANGE_ME_ADMIN_PASSWORD}"
ADMIN_TOKEN_SECRET="${ADMIN_TOKEN_SECRET:-$(openssl rand -base64 32)}"
CORS_ORIGINS="${CORS_ORIGINS:-*}"

echo "🎯 Deploying Dev Club Idea Box to Azure..."
echo "   Resource Group: $RESOURCE_GROUP"
echo "   Location:       $LOCATION"
echo ""

# ---- Create Resource Group ----
echo "📦 Creating resource group..."
az group create --name "$RESOURCE_GROUP" --location "$LOCATION" --output none

# ---- Deploy Bicep ----
echo "🏗️  Deploying infrastructure (Bicep)..."
DEPLOYMENT_OUTPUT=$(az deployment group create \
  --resource-group "$RESOURCE_GROUP" \
  --template-file main.bicep \
  --parameters \
    baseName="$BASE_NAME" \
    adminPassword="$ADMIN_PASSWORD" \
    adminTokenSecret="$ADMIN_TOKEN_SECRET" \
    corsAllowedOrigins="$CORS_ORIGINS" \
  --output json)

STORAGE_NAME=$(echo "$DEPLOYMENT_OUTPUT" | jq -r '.properties.outputs.storageAccountName.value')
FUNCTION_APP_NAME=$(echo "$DEPLOYMENT_OUTPUT" | jq -r '.properties.outputs.functionAppName.value')
API_BASE_URL=$(echo "$DEPLOYMENT_OUTPUT" | jq -r '.properties.outputs.apiBaseUrl.value')

echo ""
echo "✅ Infrastructure deployed"
echo "   Storage: $STORAGE_NAME"
echo "   Function App: $FUNCTION_APP_NAME"
echo "   API URL: $API_BASE_URL"
echo ""

# ---- Enable static website hosting ----
echo "🌐 Enabling static website hosting..."
az storage blob service-properties update \
  --account-name "$STORAGE_NAME" \
  --static-website \
  --index-document "index.html" \
  --404-document "index.html" \
  --auth-mode login \
  --output none

STATIC_URL=$(az storage account show \
  --name "$STORAGE_NAME" \
  --query "primaryEndpoints.web" \
  --output tsv)

echo "   Static site URL: $STATIC_URL"
echo ""

# ---- Deploy Functions ----
echo "⚙️  Deploying Azure Functions..."
pushd ../api > /dev/null
npm install --production
func azure functionapp publish "$FUNCTION_APP_NAME" --javascript
popd > /dev/null

echo ""
echo "🎨 Configuring frontend with API URL..."

# Inject API URL into a config script the frontend loads
CONFIG_JS="window.API_BASE_URL_OVERRIDE = '$API_BASE_URL';"
echo "$CONFIG_JS" > ../frontend/js/config.js

# ---- Upload frontend to static website ----
echo "📤 Uploading frontend to \$web container..."
az storage blob upload-batch \
  --account-name "$STORAGE_NAME" \
  --destination '$web' \
  --source ../frontend \
  --overwrite \
  --auth-mode login \
  --output none

echo ""
echo "🎉 Deployment complete!"
echo ""
echo "   🌐 Frontend URL: $STATIC_URL"
echo "   ⚙️  API URL:      $API_BASE_URL"
echo "   🔑 Admin login:  $STATIC_URL/admin.html"
echo ""
echo "⚠️  IMPORTANT:"
echo "   Admin password:  $ADMIN_PASSWORD"
echo "   Save it somewhere safe (or set ADMIN_PASSWORD env var before deploying)."