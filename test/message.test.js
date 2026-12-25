import test from 'node:test';
import assert from 'node:assert/strict';
import { breaks, fromHash, LONGEST, toHash } from '../src/message.js';

test('messages survive the trip through a link', () => {
  for (const m of ['Asha', 'Happy birthday Asha', 'x 41', 'नमस्ते', "it's you!", 'well-known', 'settings', '你好', '<b>hi</b>'])
    { assert.match(toHash(m), /^[A-Za-z0-9-]+$/); assert.equal(fromHash('#' + toHash(m)), m); }
});
test('plain messages stay readable in the link', () => assert.equal(toHash('  Happy   birthday '), 'Happy-birthday'));
test('long messages are cut and junk is ignored', () => {
  assert.equal([...fromHash('#' + 'a'.repeat(500))].length, LONGEST);
  assert.equal(fromHash('#/path?x=1'), ''); assert.equal(fromHash(''), ''); assert.equal(toHash('   '), '');
});
test('line breaks keep every word in order', () => {
  const all = breaks('a b c d'.split(' '), 3);
  assert.equal(all.length, 7); all.forEach(l => assert.equal(l.join(' '), 'a b c d'));
});
