/**
 * LRU (Least Recently Used) Cache / Page Replacement Algorithm
 * Implemented using a HashMap (Map) + Doubly Linked List for O(1) get/put operations.
 */

class DLLNode {
  constructor(page, frameIndex) {
    this.page = page;
    this.frameIndex = frameIndex;
    this.prev = null;
    this.next = null;
  }
}

class DoublyLinkedList {
  constructor() {
    // Sentinel head (Most Recently Used side) and tail (Least Recently Used side)
    this.head = new DLLNode(null, -1);
    this.tail = new DLLNode(null, -1);
    this.head.next = this.tail;
    this.tail.prev = this.head;
    this.length = 0;
  }

  /**
   * Inserts a node right after head (marks as Most Recently Used).
   */
  addToFront(node) {
    node.prev = this.head;
    node.next = this.head.next;
    this.head.next.prev = node;
    this.head.next = node;
    this.length += 1;
  }

  /**
   * Removes an arbitrary node from the list in O(1).
   */
  removeNode(node) {
    if (!node || !node.prev || !node.next) return;
    node.prev.next = node.next;
    node.next.prev = node.prev;
    node.prev = null;
    node.next = null;
    this.length -= 1;
  }

  /**
   * Moves an existing node to the front (Most Recently Used).
   */
  moveToFront(node) {
    this.removeNode(node);
    this.addToFront(node);
  }

  /**
   * Removes and returns the Least Recently Used node (before sentinel tail).
   */
  removeLRU() {
    if (this.length === 0) return null;
    const lruNode = this.tail.prev;
    this.removeNode(lruNode);
    return lruNode;
  }

  /**
   * Returns pages ordered from Most Recently Used -> Least Recently Used.
   */
  toMRUArray() {
    const result = [];
    let current = this.head.next;
    while (current !== this.tail) {
      result.push(current.page);
      current = current.next;
    }
    return result;
  }
}

/**
 * Runs the LRU replacement simulation.
 * @param {number} cacheSize - Number of frames in cache
 * @param {number[]} pages - Sequence of requested page numbers
 * @returns {object} Simulation result with steps and statistics
 */
function runLruSimulation(cacheSize, pages) {
  const startTime = process.hrtime.bigint();

  const map = new Map(); // page -> DLLNode
  const dll = new DoublyLinkedList();
  const frameSlots = [];
  const steps = [];

  let hits = 0;
  let faults = 0;

  pages.forEach((page, index) => {
    const stepNumber = index + 1;

    if (map.has(page)) {
      hits += 1;
      const node = map.get(page);
      dll.moveToFront(node);

      steps.push({
        step: stepNumber,
        requestedPage: page,
        cacheState: [...frameSlots],
        lruOrder: dll.toMRUArray(),
        status: 'HIT',
        victimPage: null,
        replacedIndex: node.frameIndex,
        explanation: `Page ${page} found in frame ${node.frameIndex + 1} (Cache Hit). Moved to Most Recently Used position.`,
      });
    } else {
      faults += 1;
      let victimPage = null;
      let replacedIndex = null;
      let explanation = '';

      if (map.size < cacheSize) {
        replacedIndex = frameSlots.length;
        frameSlots.push(page);
        const newNode = new DLLNode(page, replacedIndex);
        dll.addToFront(newNode);
        map.set(page, newNode);

        explanation = `Page ${page} caused a Cache Fault. Loaded into free frame ${replacedIndex + 1} and marked Most Recently Used.`;
      } else {
        const lruNode = dll.removeLRU();
        victimPage = lruNode.page;
        replacedIndex = lruNode.frameIndex;
        map.delete(victimPage);

        frameSlots[replacedIndex] = page;
        const newNode = new DLLNode(page, replacedIndex);
        dll.addToFront(newNode);
        map.set(page, newNode);

        explanation = `Page ${page} caused a Cache Fault. Cache is full, so Least Recently Used page ${victimPage} in frame ${replacedIndex + 1} was evicted and replaced with ${page}.`;
      }

      steps.push({
        step: stepNumber,
        requestedPage: page,
        cacheState: [...frameSlots],
        lruOrder: dll.toMRUArray(),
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
  const efficiencyScore = Number(
    Math.min(100, Math.max(0, hitRatio * 0.85 + (totalRequests > 0 ? 15 * (hits / totalRequests) : 0))).toFixed(2)
  );

  return {
    algorithm: 'LRU',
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

module.exports = { DLLNode, DoublyLinkedList, runLruSimulation };
