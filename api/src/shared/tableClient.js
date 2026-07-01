// ============================================================
// Azure Table Storage client helpers
// ============================================================

const { TableClient, TableServiceClient } = require('@azure/data-tables');

const connectionString = process.env.STORAGE_CONNECTION_STRING;
const IDEAS_TABLE = process.env.IDEAS_TABLE_NAME || 'ideas';
const VOTES_TABLE = process.env.VOTES_TABLE_NAME || 'votes';

if (!connectionString) {
  console.warn('⚠️  STORAGE_CONNECTION_STRING not set — API will fail on first call.');
}

let tablesEnsured = false;

async function ensureTables() {
  if (tablesEnsured) return;
  const serviceClient = TableServiceClient.fromConnectionString(connectionString);
  try {
    await serviceClient.createTable(IDEAS_TABLE);
  } catch (e) {
    if (e.statusCode !== 409) throw e; // 409 = already exists
  }
  try {
    await serviceClient.createTable(VOTES_TABLE);
  } catch (e) {
    if (e.statusCode !== 409) throw e;
  }
  tablesEnsured = true;
}

function getIdeasClient() {
  return TableClient.fromConnectionString(connectionString, IDEAS_TABLE);
}

function getVotesClient() {
  return TableClient.fromConnectionString(connectionString, VOTES_TABLE);
}

module.exports = { ensureTables, getIdeasClient, getVotesClient };