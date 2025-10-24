#!/usr/bin/env node
"use strict";

// Solana wallet connector & portfolio fetcher
// Usage:
//  node scripts/solana/wallet-connector.js <publicKey> [rpcUrl]
// If no args, reads SOLANA_PUBLIC_KEY and SOLANA_RPC_URL from .env

const { Connection, PublicKey } = require('@solana/web3.js');
const { getAssociatedTokenAddressSync, TOKEN_2022_PROGRAM_ID, TOKEN_PROGRAM_ID } = require('@solana/spl-token');
const bs58 = require('bs58');
require('dotenv').config();

function getEnvOrDefault(name, fallback) {
  return process.env[name] && process.env[name].length > 0 ? process.env[name] : fallback;
}

function parseArgs() {
  const [,, argPubkey, argRpc] = process.argv;
  const pubkeyStr = argPubkey || getEnvOrDefault('SOLANA_PUBLIC_KEY', '');
  const rpcUrl = argRpc || getEnvOrDefault('SOLANA_RPC_URL', 'https://api.mainnet-beta.solana.com');
  if (!pubkeyStr) {
    console.error('Missing public key. Pass as arg or set SOLANA_PUBLIC_KEY in .env');
    process.exit(1);
  }
  try {
    // Accept base58 or base64
    let pubkey;
    if (/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(pubkeyStr)) {
      pubkey = new PublicKey(pubkeyStr);
    } else {
      pubkey = new PublicKey(bs58.encode(Buffer.from(pubkeyStr, 'base64')));
    }
    return { pubkey, rpcUrl };
  } catch (e) {
    console.error('Invalid public key:', e.message);
    process.exit(1);
  }
}

async function getPortfolio(connection, owner) {
  const result = {
    owner: owner.toBase58(),
    sol: 0,
    tokenAccounts: [],
    nfts: [],
    programs: [],
  };

  // SOL balance
  const lamports = await connection.getBalance(owner, { commitment: 'confirmed' });
  result.sol = lamports / 1_000_000_000;

  // SPL Token accounts (Token-2022 + legacy)
  const tokenPrograms = [TOKEN_PROGRAM_ID, TOKEN_2022_PROGRAM_ID].map((p) => p.toBase58());
  const tokenAccounts = await connection.getTokenAccountsByOwner(owner, { programId: TOKEN_PROGRAM_ID });
  const token2022Accounts = await connection.getTokenAccountsByOwner(owner, { programId: TOKEN_2022_PROGRAM_ID });

  const parseTokenAccount = (acc) => {
    const info = acc.account.data;
    return {
      pubkey: acc.pubkey.toBase58(),
      programId: acc.account.owner.toBase58(),
      // raw data left as base64 for downstream decoders; parse with spl-token if needed
      dataLen: info.length,
    };
  };

  result.tokenAccounts = [
    ...tokenAccounts.value.map(parseTokenAccount),
    ...token2022Accounts.value.map(parseTokenAccount),
  ];

  // Basic NFT discovery via token accounts with amount==1 and decimals==0 (shallow)
  // For detailed metadata, users should integrate with Metaplex JS (omitted to keep deps minimal)
  try {
    const parsed = await connection.getParsedTokenAccountsByOwner(owner, { programId: TOKEN_PROGRAM_ID });
    for (const { account, pubkey } of parsed.value) {
      const data = account.data.parsed?.info;
      if (!data) continue;
      if (Number(data.tokenAmount?.amount) === 1 && Number(data.tokenAmount?.decimals) === 0) {
        result.nfts.push({
          ata: pubkey.toBase58(),
          mint: data.mint,
          owner: data.owner,
        });
      }
    }
  } catch (e) {
    // Ignore if parsing unavailable on certain clusters
  }

  return result;
}

async function main() {
  const { pubkey, rpcUrl } = parseArgs();
  const connection = new Connection(rpcUrl, 'confirmed');

  const portfolio = await getPortfolio(connection, pubkey);
  console.log(JSON.stringify(portfolio, null, 2));
}

if (require.main === module) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
