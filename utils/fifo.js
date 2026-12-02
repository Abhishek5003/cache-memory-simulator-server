/**
 * FIFO (First-In, First-Out) Cache / Page Replacement Algorithm
 * Implemented using a dedicated Queue data structure + Set for O(1) membership lookup.
 */

class Queue {
  constructor() {
    this.items = {};
    this.headIndex = 0;
    this.tailIndex = 0;
  }

  enqueue(element) {
    this.items[this.tailIndex] = element;
    this.tailIndex += 1;
  }

  dequeue() {
    if (this.isEmpty()) return undefined;
    const item = this.items[this.headIndex];
    delete this.items[this.headIndex];
    this.headIndex += 1;
    return item;
  }

  peek() {
    if (this.isEmpty()) return undefined;
    return this.items[this.headIndex];
  }

  size() {
    return this.tailIndex - this.headIndex;
  }

  isEmpty() {
    return this.size() === 0;
  }

  toArray() {
    const result = [];
    for (let i = this.headIndex; i < this.tailIndex; i += 1) {
      result.push(this.items[i]);
    }
    return result;
  }
}

/**
 * Runs the FIFO replacement simulation.
 * @param {number} cacheSize - Number of frames in cache
 * @param {number[]} pages - Sequence of requested page numbers
 * @returns {object} Simulation result with steps and statistics
 */
function runFifoSimulation(cacheSize, pages) {
  const startTime = process.hrtime.bigint();

  const queue = new Queue();
  const inCache = new Set();
  const frameSlots = []; // Maintains fixed slot positions for UI block animation
  const steps = [];

  let hits = 0;
  let faults = 0;

  pages.forEach((page, index) => {
    const stepNumber = index + 1;

    if (inCache.has(page)) {
      hits += 1;
      const hitIndex = frameSlots.indexOf(page);
      steps.push({
        step: stepNumber,
        requestedPage: page,
        cacheState: [...frameSlots],
        queueOrder: queue.toArray(),
        status: 'HIT',
        victimPage: null,
        replacedIndex: hitIndex,
        explanation: `Page ${page} is already present in cache frame ${hitIndex + 1} (Cache Hit). Queue order remains unchanged.`,
      });
    } else {
      faults += 1;
      let victimPage = null;
      let replacedIndex = null;
      let explanation = '';

      if (queue.size() < cacheSize) {
        queue.enqueue(page);
        inCache.add(page);
        frameSlots.push(page);
        replacedIndex = frameSlots.length - 1;
        explanation = `Page ${page} caused a Cache Fault. Loaded into free frame ${replacedIndex + 1}.`;
      } else {
        victimPage = queue.dequeue();
        inCache.delete(victimPage);

        replacedIndex = frameSlots.indexOf(victimPage);
        frameSlots[replacedIndex] = page;

        queue.enqueue(page);
        inCache.add(page);

        explanation = `Page ${page} caused a Cache Fault. Cache is full, so oldest page ${victimPage} (First-In) was evicted from frame ${replacedIndex + 1} and replaced with ${page}.`;
      }

      steps.push({
        step: stepNumber,
        requestedPage: page,
        cacheState: [...frameSlots],
        queueOrder: queue.toArray(),
        status: 'FAULT',
        victimPage,
        replacedIndex,
        explanation,
      });
    }
  });

  const endTime = process.hrtime.bigint();
  const executionTimeMs = Number((Number(endTime - startTime) / 1e6).toFixed(4));

  const totalRequests = pages.length;
  const hitRatio = totalRequests > 0 ? Number(((hits / totalRequests) * 100).toFixed(2)) : 0;
  const missRatio = totalRequests > 0 ? Number(((faults / totalRequests) * 100).toFixed(2)) : 0;
  // Efficiency score combines hit ratio with cache utilization balance (0-100 scale)
  const efficiencyScore = Number(
    Math.min(100, Math.max(0, hitRatio * 0.85 + (totalRequests > 0 ? 15 * (hits / totalRequests) : 0))).toFixed(2)
  );

  return {
    algorithm: 'FIFO',
    cacheSize,
    pages,
    steps,
    statistics: {
      totalRequests,
      hits,
      faults,
      hitRatio,
      missRatio,
      executionTimeMs,
      efficiencyScore,
    },
  };
}

module.exports = { Queue, runFifoSimulation };
