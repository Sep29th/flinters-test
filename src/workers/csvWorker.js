const fs = require("fs");
const { performance } = require("perf_hooks");

function processLine(line, map) {
  let p1 = line.indexOf(",");
  if (p1 === -1) return;
  let p2 = line.indexOf(",", p1 + 1);
  let p3 = line.indexOf(",", p2 + 1);
  let p4 = line.indexOf(",", p3 + 1);
  let p5 = line.indexOf(",", p4 + 1);

  if (p5 === -1) return;

  const id = line.substring(0, p1);
  const imp = parseInt(line.substring(p2 + 1, p3)) || 0;
  const clk = parseInt(line.substring(p3 + 1, p4)) || 0;
  const spd = parseFloat(line.substring(p4 + 1, p5)) || 0;
  const cnv = parseInt(line.substring(p5 + 1)) || 0;

  const stats = map.get(id);
  if (!stats) {
    map.set(id, [imp, clk, spd, cnv]);
  } else {
    stats[0] += imp;
    stats[1] += clk;
    stats[2] += spd;
    stats[3] += cnv;
  }
}

module.exports = async ({ filePath, start, end, chunkId }) => {
  const workerStartTime = performance.now();
  const campaignMap = new Map();
  let rowCount = 0;

  return new Promise((resolve, reject) => {
    const SAFE_BUFFER = 1024;

    const readStream = fs.createReadStream(filePath, {
      start: start,
      end: end + SAFE_BUFFER,
      highWaterMark: 64 * 1024,
    });

    let buffer = "";
    let bytesProcessed = 0;
    let isFirstBlock = true;
    let isResolved = false;

    const finalize = () => {
      if (isResolved) return;
      isResolved = true;
      resolve({
        campaigns: Array.from(campaignMap.entries()),
        rowCount,
        chunkId,
        duration: (performance.now() - workerStartTime) / 1000,
      });
    };

    readStream.on("data", (chunk) => {
      buffer += chunk.toString();

      let newlineIdx;
      while ((newlineIdx = buffer.indexOf("\n")) !== -1) {
        const line = buffer.substring(0, newlineIdx).trim();
        const consumedPart = buffer.substring(0, newlineIdx + 1);
        const consumedBytes = Buffer.byteLength(consumedPart);
        const currentLineStartPos = start + bytesProcessed;

        if (isFirstBlock) {
          isFirstBlock = false;
          buffer = buffer.substring(newlineIdx + 1);
          bytesProcessed += consumedBytes;
          continue;
        }

        if (currentLineStartPos >= end) {
          readStream.destroy();
          buffer = "";
          finalize();
          return;
        }

        if (line) {
          processLine(line, campaignMap);
          rowCount++;
        }

        bytesProcessed += consumedBytes;
        buffer = buffer.substring(newlineIdx + 1);
      }
    });

    readStream.on("end", () => {
      if (buffer.trim()) {
        const currentLineStartPos = start + bytesProcessed;
        if (currentLineStartPos < end) {
          processLine(buffer.trim(), campaignMap);
          rowCount++;
        }
      }
      finalize();
    });

    readStream.on("close", finalize);
    readStream.on("error", reject);
  });
};
