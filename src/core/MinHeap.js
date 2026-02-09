class MinHeap {
  constructor(k, compareFn) {
    this.k = k;
    this.heap = [];
    this.compareFn = compareFn;
  }

  push(item) {
    if (this.heap.length < this.k) {
      this.heap.push(item);
      this.bubbleUp(this.heap.length - 1);
    } else if (this.compareFn(item, this.heap[0]) > 0) {
      this.heap[0] = item;
      this.bubbleDown(0);
    }
  }

  bubbleUp(idx) {
    while (idx > 0) {
      const parent = Math.floor((idx - 1) / 2);
      if (this.compareFn(this.heap[idx], this.heap[parent]) >= 0) break;
      [this.heap[idx], this.heap[parent]] = [this.heap[parent], this.heap[idx]];
      idx = parent;
    }
  }

  bubbleDown(idx) {
    const length = this.heap.length;
    while (true) {
      let smallest = idx;
      const left = 2 * idx + 1;
      const right = 2 * idx + 2;

      if (
        left < length &&
        this.compareFn(this.heap[left], this.heap[smallest]) < 0
      )
        smallest = left;
      if (
        right < length &&
        this.compareFn(this.heap[right], this.heap[smallest]) < 0
      )
        smallest = right;

      if (smallest === idx) break;

      [this.heap[idx], this.heap[smallest]] = [
        this.heap[smallest],
        this.heap[idx],
      ];
      idx = smallest;
    }
  }

  getAll() {
    return this.heap.sort(this.compareFn).reverse();
  }
}

module.exports = MinHeap;
