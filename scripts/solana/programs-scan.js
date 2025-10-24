#!/usr/bin/env node
"use strict";

// Scan Solana for programs, PDAs, and upgrade authorities
// Usage:
//  node scripts/solana/programs-scan.js <authorityPubkey> [rpcUrl]
// If no args, reads SOLANA_AUTHORITY and SOLANA_RPC_URL from .env

const { Connection, PublicKey } = require('@solana/web3.js');
require('dotenv').config();

function getEnv(name, fallback = '') {
  return process.env[name] && process.env[name].length > 0 ? process.env[name] : fallback;
}

function parseArgs() {
  const [,, argAuthority, argRpc] = process.argv;
  const authorityStr = argAuthority || getEnv('SOLANA_AUTHORITY');
  const rpcUrl = argRpc || getEnv('SOLANA_RPC_URL', 'https://api.mainnet-beta.solana.com');
  if (!authorityStr) {
    console.error('Missing authority pubkey. Pass as arg or set SOLANA_AUTHORITY in .env');
    process.exit(1);
  }
  try {
    return { authority: new PublicKey(authorityStr), rpcUrl };
  } catch (e) {
    console.error('Invalid authority pubkey:', e.message);
    process.exit(1);
  }
}

async function listUpgradeableProgramsByAuthority(connection, authority) {
  // Heuristic: scan recent program deployment transactions is non-trivial without an indexer.
  // Instead, we query program upgradeable loader accounts and filter those with this authority.
  // Warning: getProgramAccounts on mainnet can be heavy; prefer RPCs with account indexing.
  const UPGRADEABLE_LOADER = new PublicKey('BPFLoaderUpgradeab1e11111111111111111111111');
  const accounts = await connection.getProgramAccounts(UPGRADEABLE_LOADER, {
    commitment: 'confirmed',
    filters: [
      // filter by data size of the program data account (36 + 1 + 4 + ...) is complex; we fetch all and filter client-side
    ],
  });

  const matches = [];
  for (const { pubkey, account } of accounts) {
    // Program data layout (anchor/spl): authority pubkey appears in data; naive search for base58 bytes
    const data = account.data;
    const authorityBytes = authority.toBytes();
    const found = searchBytes(data, authorityBytes);
    if (found) {
      matches.push(pubkey.toBase58());
    }
  }
  return matches;
}

function searchBytes(haystack, needle) {
  for (let i = 0; i <= haystack.length - needle.length; i++) {
    let ok = true;
    for (let j = 0; j < needle.length; j++) {
      if (haystack[i + j] !== needle[j]) { ok = false; break; }
    }
    if (ok) return true;
  }
  return false;
}

async function main() {
  const { authority, rpcUrl } = parseArgs();
  const connection = new Connection(rpcUrl, 'confirmed');

  const programs = await listUpgradeableProgramsByAuthority(connection, authority);

  const result = {
    authority: authority.toBase58(),
    upgradeablePrograms: programs,
    notes: 'Heuristic scan via upgradeable loader; for full accuracy, use an indexer.'
  };

  console.log(JSON.stringify(result, null, 2));
}

if (require.main === module) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
