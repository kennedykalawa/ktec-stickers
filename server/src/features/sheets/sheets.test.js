import test from 'node:test';
import assert from 'node:assert/strict';
import { A4_MM, validateSheetLayout } from './sheets.service.js';

test('validateSheetLayout accepts valid A4 items and clamps coordinates', () => {
  const layout = validateSheetLayout([
    { shortCode: 'STK-11111', xMm: -5, yMm: 10, widthMm: 50, heightMm: 50, rotationDeg: 90 },
  ]);
  assert.equal(layout.length, 1);
  assert.equal(layout[0].xMm, 0);
  assert.equal(layout[0].yMm, 10);
  assert.equal(A4_MM.width, 210);
  assert.equal(A4_MM.height, 297);
});

test('validateSheetLayout rejects empty layout or missing shortCode', () => {
  assert.throws(() => validateSheetLayout([]), /at least one sticker/);
  assert.throws(() => validateSheetLayout([{ widthMm: 50, heightMm: 50 }]), /missing shortCode/);
});
