import test from 'node:test';
import assert from 'node:assert/strict';
import { generateShortCode } from '../../shared/utils/code-generator.js';
import { formatKes } from '../../shared/utils/currency.js';

test('generateShortCode creates STK-XXXXX format', () => {
  const code = generateShortCode();
  assert.match(code, /^STK-[A-Z0-9]{5}$/);
});

test('formatKes formats Kenyan Shillings cleanly', () => {
  assert.equal(formatKes(20), 'KES 20');
  assert.equal(formatKes(1500), 'KES 1,500');
});
