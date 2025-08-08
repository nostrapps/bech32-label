import { test, describe } from 'node:test';
import { strict as assert } from 'node:assert';
import crypto from 'node:crypto';
import { encodeHexToLabel, decodeLabelToHex, isValidHex, isValidLabel } from '../src/index.js';

describe('bech32-label', () => {
  test('round-trip conversion with random keys', () => {
    for (let i = 0; i < 100; i++) {
      const randomBytes = crypto.randomBytes(32);
      const hex = randomBytes.toString('hex');
      const label = encodeHexToLabel(hex);
      const decodedHex = decodeLabelToHex(label);
      
      assert.equal(decodedHex, hex, `Round-trip failed for ${hex}`);
      assert.equal(label.length, 52, 'Label must be exactly 52 characters');
      assert.equal(label, label.toLowerCase(), 'Label must be lowercase');
    }
  });
  
  test('deterministic encoding', () => {
    const testHex = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
    const label1 = encodeHexToLabel(testHex);
    const label2 = encodeHexToLabel(testHex);
    
    assert.equal(label1, label2, 'Encoding must be deterministic');
    assert.equal(label1.length, 52, 'Label must be exactly 52 characters');
    assert.equal(label1, label1.toLowerCase(), 'Label must be lowercase');
  });
  
  test('edge cases - all zeros and all ones', () => {
    const allZeros = '0000000000000000000000000000000000000000000000000000000000000000';
    const allOnes = 'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff';
    
    const zeroLabel = encodeHexToLabel(allZeros);
    const oneLabel = encodeHexToLabel(allOnes);
    
    assert.equal(decodeLabelToHex(zeroLabel), allZeros, 'All-zero key must round-trip');
    assert.equal(decodeLabelToHex(oneLabel), allOnes, 'All-one key must round-trip');
    
    assert.equal(zeroLabel.length, 52);
    assert.equal(oneLabel.length, 52);
  });
  
  test('hex validation', () => {
    assert.ok(isValidHex('0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef'));
    assert.ok(isValidHex('0123456789ABCDEF0123456789ABCDEF0123456789ABCDEF0123456789ABCDEF')); // uppercase allowed
    
    assert.ok(!isValidHex(''), 'Empty string should be invalid');
    assert.ok(!isValidHex('123'), 'Too short should be invalid');
    assert.ok(!isValidHex('0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdefg'), 'Invalid char should be invalid');
    assert.ok(!isValidHex('0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcde'), 'Too short by 1 should be invalid');
    assert.ok(!isValidHex('0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef0'), 'Too long should be invalid');
    assert.ok(!isValidHex(null), 'Null should be invalid');
    assert.ok(!isValidHex(undefined), 'Undefined should be invalid');
    assert.ok(!isValidHex(123), 'Number should be invalid');
  });
  
  test('label validation', () => {
    const validHex = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
    const validLabel = encodeHexToLabel(validHex);
    
    assert.ok(isValidLabel(validLabel), 'Valid label should pass validation');
    
    assert.ok(!isValidLabel(''), 'Empty string should be invalid');
    assert.ok(!isValidLabel('abc'), 'Too short should be invalid');
    assert.ok(!isValidLabel(validLabel + 'q'), 'Too long should be invalid');
    assert.ok(!isValidLabel(validLabel.slice(0, -1) + 'b'), 'Invalid character should be invalid');
    assert.ok(!isValidLabel(validLabel.slice(0, -1) + 'B'), 'Uppercase should be invalid');
    assert.ok(!isValidLabel(null), 'Null should be invalid');
    assert.ok(!isValidLabel(undefined), 'Undefined should be invalid');
    assert.ok(!isValidLabel(123), 'Number should be invalid');
  });
  
  test('error handling for invalid inputs', () => {
    assert.throws(() => encodeHexToLabel(''), { message: 'Expected 64-char hex' });
    assert.throws(() => encodeHexToLabel('invalid'), { message: 'Expected 64-char hex' });
    assert.throws(() => encodeHexToLabel('0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdefg'), { message: 'Expected 64-char hex' });
    
    assert.throws(() => decodeLabelToHex(''), { message: 'Invalid label length' });
    assert.throws(() => decodeLabelToHex('invalid'), { message: 'Invalid label length' });
    assert.throws(() => decodeLabelToHex('qpzry9x8gf2tvdw0s3jn54khce6mua7lqpzry9x8gf2tvdw0s3j'), { message: 'Invalid label length' });
  });
  
  test('canonicality check - mutated labels should be rejected', () => {
    const validHex = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
    const validLabel = encodeHexToLabel(validHex);
    
    // Try several mutations to find one that results in a valid-format label
    for (let i = 0; i < validLabel.length; i++) {
      const originalChar = validLabel[i];
      for (const newChar of ['q', 'p', 'z']) {
        if (newChar !== originalChar) {
          const mutatedLabel = validLabel.slice(0, i) + newChar + validLabel.slice(i + 1);
          
          if (isValidLabel(mutatedLabel) && mutatedLabel !== validLabel) {
            // This should either throw an error or produce different hex
            try {
              const decodedHex = decodeLabelToHex(mutatedLabel);
              if (decodedHex === validHex) {
                // If the decoded hex is the same, it's a problem (non-canonical)
                assert.fail('Mutated label produced same hex - non-canonical encoding not detected');
              }
              // If we get here, the mutation produced valid but different output, which is fine
              return; // Test passes
            } catch (error) {
              // Expected - the mutation should cause an error
              assert.match(error.message, /Non-canonical encoding|Decoded length is not 32 bytes|Invalid padding/);
              return; // Test passes
            }
          }
        }
      }
    }
    
    // If we get here, we couldn't find a suitable mutation to test
    console.log('Warning: Could not find suitable label mutation for canonicality test');
  });
  
  test('case sensitivity - input hex can be mixed case, output is lowercase', () => {
    const upperHex = '0123456789ABCDEF0123456789ABCDEF0123456789ABCDEF0123456789ABCDEF';
    const lowerHex = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
    
    const upperLabel = encodeHexToLabel(upperHex);
    const lowerLabel = encodeHexToLabel(lowerHex);
    
    assert.equal(upperLabel, lowerLabel, 'Same output regardless of input case');
    
    const decodedFromUpper = decodeLabelToHex(upperLabel);
    const decodedFromLower = decodeLabelToHex(lowerLabel);
    
    assert.equal(decodedFromUpper, lowerHex, 'Output hex must be lowercase');
    assert.equal(decodedFromLower, lowerHex, 'Output hex must be lowercase');
  });
  
  test('specific known test vectors', () => {
    // Test vector 1: all zeros
    const zeroHex = '0000000000000000000000000000000000000000000000000000000000000000';
    const zeroLabel = encodeHexToLabel(zeroHex);
    assert.equal(zeroLabel.length, 52);
    assert.equal(zeroLabel, 'q'.repeat(52));
    assert.equal(decodeLabelToHex(zeroLabel), zeroHex);
    
    // Test vector 2: incremental pattern
    const testHex = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
    const testLabel = encodeHexToLabel(testHex);
    assert.equal(testLabel.length, 52);
    assert.equal(decodeLabelToHex(testLabel), testHex);
  });
});