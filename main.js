const ArgsParser = require("./src/utils/ArgsParser");
const SingleProcessor = require("./src/processors/SingleProcessor");
const MultiProcessor = require("./src/processors/MultiProcessor");

async function main() {
  try {
    const config = ArgsParser.parse();
    let processor;

    if (config.mode === "single") {
      processor = new SingleProcessor(config);
    } else {
      // Default to multi-thread
      processor = new MultiProcessor(config);
    }

    const stats = await processor.run();

    console.log("\n--- PROCESSING COMPLETE ---");
    console.log(`Mode: ${stats.type}`);
    console.log(`Duration: ${stats.duration}s`);
    console.log(`Max RAM: ${stats.maxRAM.toFixed(2)} MB`);
    console.log(`Total Rows: ${stats.totalRows.toLocaleString()}`);
    console.log(`Campaigns: ${stats.campaignCount}`);
    console.log(
      `Throughput: ${(stats.totalRows / stats.duration).toFixed(0)} rows/sec`,
    );
  } catch (error) {
    console.error("Error:", error);
    process.exit(1);
  }
}

main();
