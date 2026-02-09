const fs = require("fs");
const path = require("path");
const { CSV_HEADER, OUTPUT_DIR } = require("../core/Constants");

class FileIO {
  static async writeCSV(data, fileName) {
    const filePath = path.join(process.cwd(), OUTPUT_DIR, fileName);
    const dir = path.dirname(filePath);

    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    return new Promise((resolve, reject) => {
      const stream = fs.createWriteStream(filePath, {
        highWaterMark: 64 * 1024,
      });

      // Write Header
      if (!stream.write(CSV_HEADER)) {
        stream.once("drain", () =>
          this._writeBody(stream, data, resolve, reject),
        );
      } else {
        this._writeBody(stream, data, resolve, reject);
      }
    });
  }

  static _writeBody(stream, data, resolve, reject) {
    try {
      const batchSize = 500; // Batch strings to reduce write calls
      let buffer = "";

      for (let i = 0; i < data.length; i++) {
        const row = data[i];
        buffer += `${row.campaign_id},${row.total_impressions},${row.total_clicks},${row.total_spend.toFixed(2)},${row.total_conversions},${row.CTR.toFixed(4)},${row.CPA !== null ? row.CPA.toFixed(2) : "null"}\n`;

        if ((i + 1) % batchSize === 0) {
          if (!stream.write(buffer)) {
            // Handle backpressure if necessary, though for Top-K result sets it's rarely needed
            // simplified for this specific use case
          }
          buffer = "";
        }
      }

      if (buffer.length > 0) stream.write(buffer);
      stream.end(resolve);
    } catch (err) {
      reject(err);
    }
  }
}

module.exports = FileIO;
