#!/usr/bin/env node
"use strict";

// PDA helper: derive PDAs for a program using seeds
// Usage:
//  node scripts/solana/pda-tool.js <programId> <seed1> [seed2 ...]
//  Seeds can be prefixed:
//    utf8:Hello   hex:0a0b0c   base58:AbC...   pubkey:AbC...   u8:42

const { PublicKey } = require('@solana/web3.js');
const bs58 = require('bs58');

function parseSeed(seed) {
  const [prefix, rest] = seed.includes(':') ? seed.split(':', 2) : ['utf8', seed];
  switch (prefix) {
    case 'utf8': return Buffer.from(rest, 'utf8');
    case 'hex': return Buffer.from(rest.replace(/^0x/, ''), 'hex');
    case 'base58': return Buffer.from(bs58.decode(rest));
    case 'pubkey': return new PublicKey(rest).toBuffer();
    case 'u8': {
      const n = Number(rest);
      if (!Number.isInteger(n) || n < 0 || n > 255) throw new Error(`Invalid u8: ${rest}`);
      return Buffer.from([n]);
    }
    default: return Buffer.from(seed, 'utf8');
  }
}

function usage() {
  console.error('Usage: node scripts/solana/pda-tool.js <programId> <seed1> [seed2 ...]');
  process.exit(1);
}

function main() {
  const [, , programId, ...seedArgs] = process.argv;
  if (!programId || seedArgs.length === 0) usage();
  const program = new PublicKey(programId);
  const seeds = seedArgs.map(parseSeed);
  const [pda, bump] = PublicKey.findProgramAddressSync(seeds, program);
  console.log(JSON.stringify({ programId, seeds: seedArgs, pda: pda.toBase58(), bump }, null, 2));
}

if (require.main === module) {
  try { main(); } catch (e) { console.error(e.message); process.exit(1); }
}
