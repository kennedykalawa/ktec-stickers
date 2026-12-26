import test from 'node:test';
import assert from 'node:assert/strict';

test('audit CSV escaping handles commas and quotes cleanly', () => {
  const escape = (val) => {
    const s = String(val ?? '');
    return s.includes(',') || s.includes('"') || s.includes('\n')
      ? `"${s.replace(/"/g, '""')}"`
      : s;
  };
  assert.equal(escape('STK-123'), 'STK-123');
  assert.equal(escape('a, "b"'), '"a, ""b"""');
});
