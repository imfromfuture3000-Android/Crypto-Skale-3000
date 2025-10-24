#!/usr/bin/env node
"use strict";

// Minimal AWS DynamoDB claim helper for create/get operations
// Usage:
//  node scripts/aws-claim.js create <tableName> <pk> <payloadJson>
//  node scripts/aws-claim.js get <tableName> <pk>
// Env:
//  AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY must be set or provided via instance profile

const { DynamoDBClient, PutItemCommand, GetItemCommand } = require('@aws-sdk/client-dynamodb');

function usageAndExit() {
  console.error('Usage:');
  console.error('  node scripts/aws-claim.js create <tableName> <pk> <payloadJson>');
  console.error('  node scripts/aws-claim.js get <tableName> <pk>');
  process.exit(1);
}

function parseArgs() {
  const [,, cmd, tableName, pk, payloadJson] = process.argv;
  if (!cmd || !tableName || !pk || (cmd === 'create' && !payloadJson)) usageAndExit();
  if (!['create', 'get'].includes(cmd)) usageAndExit();
  return { cmd, tableName, pk, payloadJson };
}

function getClient() {
  const region = process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION || 'us-east-1';
  return new DynamoDBClient({ region });
}

function toAttr(value) {
  if (typeof value === 'string') return { S: value };
  if (typeof value === 'number') return { N: String(value) };
  return { S: JSON.stringify(value) };
}

async function createClaim(ddb, tableName, pk, payloadJson) {
  let payload;
  try { payload = JSON.parse(payloadJson); } catch (e) {
    console.error('Invalid JSON payload:', e.message);
    process.exit(1);
  }
  const item = { id: { S: pk }, createdAt: { N: String(Date.now()) } };
  for (const [k, v] of Object.entries(payload)) {
    item[k] = toAttr(v);
  }
  await ddb.send(new PutItemCommand({ TableName: tableName, Item: item, ConditionExpression: 'attribute_not_exists(id)' }));
  return { ok: true, id: pk };
}

async function getClaim(ddb, tableName, pk) {
  const res = await ddb.send(new GetItemCommand({ TableName: tableName, Key: { id: { S: pk } } }));
  return res.Item || null;
}

async function main() {
  const { cmd, tableName, pk, payloadJson } = parseArgs();
  const ddb = getClient();

  if (cmd === 'create') {
    const out = await createClaim(ddb, tableName, pk, payloadJson);
    console.log(JSON.stringify(out));
  } else if (cmd === 'get') {
    const out = await getClaim(ddb, tableName, pk);
    console.log(JSON.stringify(out));
  }
}

if (require.main === module) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
