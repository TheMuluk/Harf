const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.join(__dirname, '..');
const context = vm.createContext({ console });
for (const file of ['src/content.js', 'src/content2.js', 'src/exercise-logic.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context, { filename: file });
}
vm.runInContext('globalThis.api = { LETTERS, LEVELS, formGlyph, validFormPositions, formNameOptions };', context);
const { LETTERS, LEVELS, formGlyph, validFormPositions, formNameOptions } = context.api;
const deterministicShuffle = list => [...list];

test('all 28 letters have unique IDs and names', () => {
  assert.equal(LETTERS.length, 28);
  assert.equal(new Set(LETTERS.map(x => x.id)).size, 28);
  assert.ok(LETTERS.every(x => x.name && x.ch));
});

test('the form exercise displays Arabic shapes and uses letter names as answers', () => {
  assert.deepEqual(Array.from(LEVELS.find(x => x.id === 'l2').exercises), ['formToName', 'wordToName']);
});

test('letters that join on both sides have four contextual forms', () => {
  const ba = LETTERS.find(x => x.id === 'ba');
  assert.deepEqual(Array.from(validFormPositions(ba)), ['iso', 'ini', 'med', 'fin']);
  for (const pos of validFormPositions(ba)) assert.ok(formGlyph(ba, pos));
});

test('right-joining letters do not have invented initial or medial forms', () => {
  const dal = LETTERS.find(x => x.id === 'dal');
  assert.deepEqual(Array.from(validFormPositions(dal)), ['iso', 'fin']);
});

test('alif has no initial or medial form', () => {
  const alif = LETTERS.find(x => x.id === 'alif');
  assert.deepEqual(Array.from(validFormPositions(alif)), ['iso', 'fin']);
});

test('form questions return exactly four distinct German letter names', () => {
  const kaf = LETTERS.find(x => x.id === 'kaf');
  const options = formNameOptions(kaf, LETTERS, deterministicShuffle);
  assert.equal(options.length, 4);
  assert.equal(new Set(options.map(x => x.id)).size, 4);
  assert.ok(options.some(x => x.id === kaf.id));
  assert.ok(options.every(x => typeof x.label === 'string' && x.label.length > 0));
  assert.ok(options.every(x => !/[\u0600-\u06FF]/u.test(x.label)));
});
