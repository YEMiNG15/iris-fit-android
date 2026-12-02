const assert = require('node:assert/strict');
const { test } = require('node:test');
const {
  getComparisonProductIds, getRenderedComparisonProduct, toggleComparisonProduct,
} = require('../src/tryOn/photoComparison.ts');

test('the comparison includes its original product and at most two distinct current choices', () => {
  const available = new Set(['a', 'b', 'c', 'd']);
  const ids = getComparisonProductIds('a', ['removed', 'b', 'a', 'b', 'c', 'd'], id => available.has(id));
  assert.deepEqual(ids, ['a', 'b', 'c']);
  assert.equal(toggleComparisonProduct(ids, 'a'), ids);
  assert.equal(toggleComparisonProduct(ids, 'd'), ids);
  assert.deepEqual(toggleComparisonProduct(toggleComparisonProduct(ids, 'b'), 'd'), ['a', 'c', 'd']);
  available.delete('b');
  assert.deepEqual(getComparisonProductIds('a', ids, id => available.has(id)), ['a', 'c']);
});

test('only a current product with the rendered texture can identify a comparison preview', () => {
  const a = { id: 'a', lensId: 'shared' };
  const b = { id: 'b', lensId: 'shared' };
  const copy = { productId: 'b', uri: 'texture', cacheKey: 'original' };
  const currentLens = { id: 'shared', sha256: 'original' };
  assert.equal(getRenderedComparisonProduct(copy, { a, b }, { shared: currentLens }), b);
  assert.equal(getRenderedComparisonProduct(copy, { a }, { shared: currentLens }), undefined);
  assert.equal(getRenderedComparisonProduct(copy, { a, b }, {
    shared: { ...currentLens, sha256: 'updated' },
  }), undefined);
});
