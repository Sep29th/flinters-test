const fs = require("fs");
const { Transform } = require("stream");
const BaseProcessor = require("./BaseProcessor");

// Inline Stream Parser specifically for Single Thread to keep it self-contained in logic
class FastCsvTransform extends Transform {
  constructor(campaignMap) {
    super({ objectMode: true });
    this.campaignMap = campaignMap;
    this.buffer = "";
    this.isFirstLine = true;
    this.rowCount = 0;
  }

  _transform(chunk, encoding, callback) {
    this.buffer += chunk.toString();
    let start = 0;
    let end = 0;

    while ((end = this.buffer.indexOf("\n", start)) !== -1) {
      if (this.isFirstLine) {
        this.isFirstLine = false;
        start = end + 1;
        continue;
      }

      const line = this.buffer.substring(start, end);
      if (line.length > 0) {
        this._parseAndAggregate(line);
        this.rowCount++;
      }
      start = end + 1;
    }
    this.buffer = this.buffer.substring(start);
    callback();
  }

  _parseAndAggregate(line) {
    // Zero-copy logic duplicated for performance (avoiding function call overhead in tight loop)
    let pos = 0;
    const len = line.length;

    // Find Campaign ID (col 0)
    let commaPos = line.indexOf(",", pos);
    const id = line.substring(pos, commaPos);
    pos = commaPos + 1;

    // Skip Date (col 1)
    commaPos = line.indexOf(",", pos);
    pos = commaPos + 1;

    // Impressions (col 2)
    commaPos = line.indexOf(",", pos);
    const imp = parseInt(line.substring(pos, commaPos)) || 0;
    pos = commaPos + 1;

    // Clicks (col 3)
    commaPos = line.indexOf(",", pos);
    const clk = parseInt(line.substring(pos, commaPos)) || 0;
    pos = commaPos + 1;

    // Spend (col 4)
    commaPos = line.indexOf(",", pos);
    const spd = parseFloat(line.substring(pos, commaPos)) || 0;
    pos = commaPos + 1;

    // Conversions (col 5)
    const cnv = parseInt(line.substring(pos)) || 0;

    // Aggregate
    let stats = this.campaignMap.get(id);
    if (!stats) {
      // Using Array for memory efficiency
      this.campaignMap.set(id, [imp, clk, spd, cnv]);
    } else {
      stats[0] += imp;
      stats[1] += clk;
      stats[2] += spd;
      stats[3] += cnv;
    }
  }

  _flush(callback) {
    if (this.buffer.length > 0 && !this.isFirstLine) {
      this._parseAndAggregate(this.buffer);
      this.rowCount++;
    }
    callback();
  }
}

class SingleProcessor extends BaseProcessor {
  async run() {
    if (!fs.existsSync(this.config.inputFile)) {
      throw new Error(`File not found: ${this.config.inputFile}`);
    }

    console.log(`[Single-Thread] Processing ${this.config.inputFile}...`);
    this.startMonitoring();

    const campaignMap = new Map();
    const parser = new FastCsvTransform(campaignMap);

    await new Promise((resolve, reject) => {
      fs.createReadStream(this.config.inputFile, { highWaterMark: 64 * 1024 })
        .pipe(parser)
        .on("finish", resolve)
        .on("error", reject);
    });

    await this.computeMetricsAndSave(campaignMap, "single_");

    const duration = this.stopMonitoring();
    return {
      type: "Single-Thread",
      duration,
      maxRAM: this.maxRAM,
      totalRows: parser.rowCount,
      campaignCount: campaignMap.size,
    };
  }
}

module.exports = SingleProcessor;
