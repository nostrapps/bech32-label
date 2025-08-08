#!/usr/bin/env node

import { encodeHexToLabel, decodeLabelToHex, isValidHex, isValidLabel } from '../src/index.js';

function printUsage() {
  console.log('Usage:');
  console.log('  bech32-label encode <64-hex>   Convert 64-char hex to 52-char bech32 label');
  console.log('  bech32-label decode <52-label> Convert 52-char bech32 label to 64-char hex');
  console.log('');
  console.log('Examples:');
  console.log('  bech32-label encode 0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef');
  console.log('  bech32-label decode qpzry9x8gf2tvdw0s3jn54khce6mua7lqpzry9x8gf2tvdw0s3jn');
}

function main() {
  const args = process.argv.slice(2);
  
  if (args.length !== 2) {
    printUsage();
    process.exit(1);
  }
  
  const [command, input] = args;
  
  try {
    switch (command) {
      case 'encode':
        if (!isValidHex(input)) {
          console.error('Error: Expected 64-char hex');
          process.exit(1);
        }
        console.log(encodeHexToLabel(input));
        break;
        
      case 'decode':
        if (!isValidLabel(input)) {
          console.error('Error: Expected 52-char bech32 label');
          process.exit(1);
        }
        console.log(decodeLabelToHex(input));
        break;
        
      default:
        console.error('Error: Unknown command:', command);
        printUsage();
        process.exit(1);
    }
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

main();