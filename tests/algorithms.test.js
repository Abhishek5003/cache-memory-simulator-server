const test = require('node:test');
const assert = require('node:assert/strict');
const { runFifoSimulation } = require('../utils/fifo');
const { runLruSimulation } = require('../utils/lru');
const { validateSimulationInput } = require('../utils/validator');

test('FIFO simulation produces expected hits and faults on textbook input', () => {
  const pages = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1];
  const res = runFifoSimulation(3, pages);
  assert.equal(res.statistics.totalRequests, 20);
  assert.equal(res.statistics.faults, 15);
  assert.equal(res.statistics.hits, 5);
  assert.equal(res.steps.length, 20);
});

test('LRU simulation produces expected hits and faults on textbook input', () => {
  const pages = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1];
  const res = runLruSimulation(3, pages);
  assert.equal(res.statistics.totalRequests, 20);
  assert.equal(res.statistics.faults, 12);
  assert.equal(res.statistics.hits, 8);
  assert.equal(res.steps.length, 20);
});

test('Validator handles duplicate spaces, empty inputs, negative cache sizes, and invalid numbers', () => {
  const valid = validateSimulationInput({ cacheSize: 3, referenceString: '  1   2,  3   4  ' });
  assert.equal(valid.isValid, true);
  assert.deepEqual(valid.pages, [1, 2, 3, 4]);
  assert.equal(valid.normalizedReferenceString, '1 2 3 4');

  const empty = validateSimulationInput({ cacheSize: 3, referenceString: '   ' });
  assert.equal(empty.isValid, false);

  const negative = validateSimulationInput({ cacheSize: -2, referenceString: '1 2 3' });
  assert.equal(negative.isValid, false);

  const invalidNum = validateSimulationInput({ cacheSize: 3, referenceString: '1 abc 3' });
  assert.equal(invalidNum.isValid, false);

  const tooLargeCache = validateSimulationInput({ cacheSize: 100, referenceString: '1 2 3' });
  assert.equal(tooLargeCache.isValid, false);
});
