const fs = require("fs");
const path = require("path");
const Piscina = require("piscina");
const BaseProcessor = require("./BaseProcessor");

class MultiProcessor extends BaseProcessor {
  async run() {
    if (!fs.existsSync(this.config.inputFile)) {
      throw new Error(`File not found: ${this.config.inputFile}`);
    }

    console.log(
      `[Multi-Thread] Processing ${this.config.inputFile} with ${this.config.threads} threads...`,
    );
    this.startMonitoring();

    // 1. Calculate Chunks
    const fileSize = fs.statSync(this.config.inputFile).size;
    const chunkSize = Math.floor(fileSize / this.config.threads);
    const chunks = [];
    for (let i = 0; i < this.config.threads; i++) {
      chunks.push({
        start: i * chunkSize,
        end: i === this.config.threads - 1 ? fileSize : (i + 1) * chunkSize,
        chunkId: i,
      });
    }

    // 2. Setup Piscina
    const piscina = new Piscina({
      filename: path.resolve(__dirname, "../workers/csvWorker.js"),
      minThreads: this.config.threads,
      maxThreads: this.config.threads,
      resourceLimits: {
        maxOldGenerationSizeMb: this.config.memoryPerThread,
        maxYoungGenerationSizeMb: Math.floor(this.config.memoryPerThread / 4),
      },
    });

    // 3. Dispatch
    const results = await Promise.all(
      chunks.map((chunk) =>
        piscina.run({
          filePath: this.config.inputFile,
          start: chunk.start,
          end: chunk.end,
          chunkId: chunk.chunkId,
        }),
      ),
    );

    // 4. Merge (Reduce Phase)
    console.log("Merging results...");
    const globalMap = new Map();
    let totalRows = 0;

    for (const res of results) {
      totalRows += res.rowCount;
      for (const [id, stats] of res.campaigns) {
        const existing = globalMap.get(id);
        if (!existing) {
          globalMap.set(id, stats);
        } else {
          existing[0] += stats[0];
          existing[1] += stats[1];
          existing[2] += stats[2];
          existing[3] += stats[3];
        }
      }
    }

    // 5. Output
    await this.computeMetricsAndSave(globalMap, "multi_");

    await piscina.destroy();
    const duration = this.stopMonitoring();

    return {
      type: "Multi-Thread",
      duration,
      maxRAM: this.maxRAM,
      totalRows,
      campaignCount: globalMap.size,
    };
  }
}

module.exports = MultiProcessor;
