// ============================================================
// Dev Club Idea Box — Azure Infrastructure
// ============================================================
// Provisions:
//   - Storage Account (hosts static site + Table Storage)
//   - Function App (Node 20, consumption plan)
//   - Application Insights (monitoring)
// ============================================================

@description('Base name — used to generate resource names. Keep short (3-15 chars, lowercase alphanumeric).')
@minLength(3)
@maxLength(15)
param baseName string = 'devclubidea'

@description('Azure region.')
param location string = resourceGroup().location

@description('Admin password for the Idea Box admin panel. CHANGE THIS.')
@secure()
param adminPassword string

@description('Random secret for signing admin tokens (32+ chars). CHANGE THIS.')
@secure()
param adminTokenSecret string

@description('Comma-separated list of allowed CORS origins, or * for any.')
param corsAllowedOrigins string = '*'

// Derived names
var uniqueSuffix = toLower(uniqueString(resourceGroup().id, baseName))
var storageAccountName = toLower('${baseName}${take(uniqueSuffix, 6)}')
var functionAppName = '${baseName}-fn-${take(uniqueSuffix, 6)}'
var appServicePlanName = '${baseName}-plan-${take(uniqueSuffix, 6)}'
var appInsightsName = '${baseName}-ai-${take(uniqueSuffix, 6)}'

// ============================================================
// Storage Account (Tables + Static Site)
// ============================================================
resource storage 'Microsoft.Storage/storageAccounts@2023-05-01' = {
  name: storageAccountName
  location: location
  sku: {
    name: 'Standard_LRS'
  }
  kind: 'StorageV2'
  properties: {
    accessTier: 'Hot'
    supportsHttpsTrafficOnly: true
    minimumTlsVersion: 'TLS1_2'
    allowBlobPublicAccess: true
  }
}

// Enable static website hosting on the storage account.
// (Bicep can't enable this natively — you'll run one CLI command post-deploy — see README.)

// ============================================================
// Application Insights
// ============================================================
resource appInsights 'Microsoft.Insights/components@2020-02-02' = {
  name: appInsightsName
  location: location
  kind: 'web'
  properties: {
    Application_Type: 'web'
    Request_Source: 'rest'
  }
}

// ============================================================
// App Service Plan (Consumption — Y1)
// ============================================================
resource plan 'Microsoft.Web/serverfarms@2023-01-01' = {
  name: appServicePlanName
  location: location
  sku: {
    name: 'Y1'
    tier: 'Dynamic'
  }
  properties: {
    reserved: true // Linux
  }
}

// ============================================================
// Function App
// ============================================================
resource functionApp 'Microsoft.Web/sites@2023-01-01' = {
  name: functionAppName
  location: location
  kind: 'functionapp,linux'
  properties: {
    serverFarmId: plan.id
    httpsOnly: true
    siteConfig: {
      linuxFxVersion: 'Node|20'
      cors: {
        allowedOrigins: corsAllowedOrigins == '*' ? [ '*' ] : split(corsAllowedOrigins, ',')
        supportCredentials: false
      }
      appSettings: [
        {
          name: 'AzureWebJobsStorage'
          value: 'DefaultEndpointsProtocol=https;AccountName=${storage.name};AccountKey=${storage.listKeys().keys[0].value};EndpointSuffix=${environment().suffixes.storage}'
        }
        {
          name: 'FUNCTIONS_EXTENSION_VERSION'
          value: '~4'
        }
        {
          name: 'FUNCTIONS_WORKER_RUNTIME'
          value: 'node'
        }
        {
          name: 'WEBSITE_NODE_DEFAULT_VERSION'
          value: '~20'
        }
        {
          name: 'AzureWebJobsFeatureFlags'
          value: 'EnableWorkerIndexing'
        }
        {
          name: 'APPLICATIONINSIGHTS_CONNECTION_STRING'
          value: appInsights.properties.ConnectionString
        }
        {
          name: 'STORAGE_CONNECTION_STRING'
          value: 'DefaultEndpointsProtocol=https;AccountName=${storage.name};AccountKey=${storage.listKeys().keys[0].value};EndpointSuffix=${environment().suffixes.storage}'
        }
        {
          name: 'IDEAS_TABLE_NAME'
          value: 'ideas'
        }
        {
          name: 'VOTES_TABLE_NAME'
          value: 'votes'
        }
        {
          name: 'ADMIN_PASSWORD'
          value: adminPassword
        }
        {
          name: 'ADMIN_TOKEN_SECRET'
          value: adminTokenSecret
        }
        {
          name: 'CORS_ALLOWED_ORIGINS'
          value: corsAllowedOrigins
        }
      ]
    }
  }
}

// ============================================================
// Outputs
// ============================================================
output storageAccountName string = storage.name
output functionAppName string = functionApp.name
output functionAppUrl string = 'https://${functionApp.properties.defaultHostName}'
output apiBaseUrl string = 'https://${functionApp.properties.defaultHostName}/api'