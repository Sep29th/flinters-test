const { performance } = require("perf_hooks");
const MinHeap = require("../core/MinHeap");
const FileIO = require("../utils/FileIO");
const { TOP_K } = require("../core/Constants");

class BaseProcessor {
  constructor(config) {
    this.config = config;
    this.startTime = 0;
    this.maxRAM = 0;
    this.memoryInterval = null;
  }

  startMonitoring() {
    this.startTime = performance.now();
    this.memoryInterval = setInterval(() => {
      const rss = process.memoryUsage().rss / 1024 / 1024;
      this.maxRAM = Math.max(this.maxRAM, rss);
    }, 50);
  }

  stopMonitoring() {
    clearInterval(this.memoryInterval);
    return ((performance.now() - this.startTime) / 1000).toFixed(2);
  }

  computeMetricsAndSave(aggregatedMap, prefix = "") {
    console.log("Computing Top-K metrics...");
    const topCTR = new MinHeap(TOP_K, (a, b) => a.CTR - b.CTR);
    const topCPA = new MinHeap(TOP_K, (a, b) => b.CPA - a.CPA);

    for (const [id, s] of aggregatedMap) {
      const imp = Array.isArray(s) ? s[0] : s.imp;
      const clk = Array.isArray(s) ? s[1] : s.clk;
      const spd = Array.isArray(s) ? s[2] : s.spd;
      const cnv = Array.isArray(s) ? s[3] : s.cnv;

      const ctr = imp > 0 ? clk / imp : 0;
      const cpa = cnv > 0 ? spd / cnv : null;

      const record = {
        campaign_id: id,
        total_impressions: imp,
        total_clicks: clk,
        total_spend: spd,
        total_conversions: cnv,
        CTR: ctr,
        CPA: cpa,
      };

      topCTR.push(record);
      if (cpa !== null) topCPA.push(record);
    }

    console.log("Writing output files...");
    return Promise.all([
      FileIO.writeCSV(topCTR.getAll(), `${prefix}top10_ctr.csv`),
      FileIO.writeCSV(topCPA.getAll(), `${prefix}top10_cpa.csv`),
    ]);
  }
}

module.exports = BaseProcessor;
