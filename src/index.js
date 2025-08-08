const CHARSET = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
const CHARSET_MAP = new Map();
for (let i = 0; i < CHARSET.length; i++) {
  CHARSET_MAP.set(CHARSET[i], i);
}

function toWords(bytes, pad = true) {
  const words = [];
  let acc = 0;
  let bits = 0;
  
  for (const byte of bytes) {
    acc = (acc << 8) | byte;
    bits += 8;
    
    while (bits >= 5) {
      words.push((acc >>> (bits - 5)) & 31);
      bits -= 5;
    }
  }
  
  if (pad && bits > 0) {
    words.push((acc << (5 - bits)) & 31);
  }
  
  return words;
}

function fromWords(words, pad = true) {
  const bytes = [];
  let acc = 0;
  let bits = 0;
  
  for (const word of words) {
    if (word < 0 || word > 31) {
      throw new Error('Invalid word value');
    }
    
    acc = (acc << 5) | word;
    bits += 5;
    
    while (bits >= 8) {
      bytes.push((acc >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  
  if (pad && bits >= 5) {
    throw new Error('Invalid padding bits');
  }
  
  if (pad && bits > 0 && ((acc << (8 - bits)) & 255) !== 0) {
    throw new Error('Invalid padding bits');
  }
  
  return new Uint8Array(bytes);
}

export function isValidHex(hex) {
  return typeof hex === 'string' && /^[0-9a-f]{64}$/i.test(hex);
}

export function isValidLabel(label) {
  return typeof label === 'string' && 
         label.length === 52 && 
         /^[qpzry9x8gf2tvdw0s3jn54khce6mua7l]{52}$/.test(label);
}

export function encodeHexToLabel(hex) {
  if (!isValidHex(hex)) {
    throw new Error('Expected 64-char hex');
  }
  
  const normalized = hex.toLowerCase();
  const bytes = new Uint8Array(32);
  
  for (let i = 0; i < 32; i++) {
    bytes[i] = parseInt(normalized.slice(i * 2, i * 2 + 2), 16);
  }
  
  const words = toWords(bytes, true);
  
  if (words.length !== 52) {
    throw new Error(`Unexpected word length: got ${words.length}, expected 52`);
  }
  
  return words.map(w => CHARSET[w]).join('');
}

export function decodeLabelToHex(label) {
  if (!isValidLabel(label)) {
    if (typeof label !== 'string') {
      throw new Error('Expected string');
    }
    if (label.length !== 52) {
      throw new Error('Invalid label length');
    }
    
    for (const char of label) {
      if (!CHARSET_MAP.has(char)) {
        throw new Error('Invalid bech32 character');
      }
    }
  }
  
  const words = [];
  for (const char of label) {
    words.push(CHARSET_MAP.get(char));
  }
  
  const bytes = fromWords(words, true);
  
  if (bytes.length !== 32) {
    throw new Error('Decoded length is not 32 bytes');
  }
  
  const hex = Array.from(bytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
  
  const reencoded = encodeHexToLabel(hex);
  if (reencoded !== label) {
    throw new Error('Non-canonical encoding');
  }
  
  return hex;
}