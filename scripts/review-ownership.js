#!/usr/bin/env node
"use strict";

// Reviews Solidity contracts for ownership and prints actions for transfer if needed
// Usage: node scripts/review-ownership.js

const fs = require('fs');
const path = require('path');

function listSolidityFiles(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) files.push(...listSolidityFiles(p));
    else if (e.isFile() && p.endsWith('.sol')) files.push(p);
  }
  return files;
}

function analyze(file) {
  const src = fs.readFileSync(file, 'utf8');
  const hasOwner = /address\s+public\s+owner\s*;/.test(src);
  const hasTransferFn = /function\s+transferOwnership\s*\(\s*address\s+_newOwner\s*\)/.test(src);
  const result = { file, hasOwner, hasTransferFn, actions: [] };

  if (hasOwner && !hasTransferFn) {
    result.actions.push('Consider adding transferOwnership(address) to enable ownership transfer');
  }
  if (hasOwner && hasTransferFn) {
    result.actions.push('Ownership transferable via transferOwnership(address)');
  }
  return result;
}

function main() {
  const root = path.resolve(__dirname, '..', 'contracts');
  const contractsDir = path.resolve(process.cwd(), 'contracts');
  const dir = fs.existsSync(contractsDir) ? contractsDir : root;
  const files = listSolidityFiles(dir);
  const report = files.map(analyze);
  console.log(JSON.stringify(report, null, 2));
}

if (require.main === module) main();
