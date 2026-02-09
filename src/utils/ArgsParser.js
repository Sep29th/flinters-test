const fs = require("fs");
const { DEFAULT_CONFIG } = require("../core/Constants");
const { availableParallelism } = require("os");

class ArgsParser {
  static parse() {
    const args = process.argv.slice(2);

    if (args.includes("--help") || args.includes("-h")) {
      this.printHelp();
      process.exit(0);
    }

    const config = { ...DEFAULT_CONFIG };

    for (let i = 0; i < args.length; i++) {
      switch (args[i]) {
        case "-t":
        case "--threads":
          config.threads = parseInt(args[++i]);
          break;
        case "-m":
        case "--memory":
          config.memoryPerThread = parseInt(args[++i]);
          break;
        case "-i":
        case "--input":
          config.inputFile = args[++i];
          break;
        case "--mode":
          config.mode = args[++i];
          break;
      }
    }

    this.validate(config);

    return config;
  }

  static validate(config) {
    const errors = [];

    if (!config.inputFile) {
      errors.push("Thiếu tham số bắt buộc: --input <path>");
    } else {
      if (!fs.existsSync(config.inputFile)) {
        errors.push(`File không tồn tại: ${config.inputFile}`);
      } else if (!fs.statSync(config.inputFile).isFile()) {
        errors.push(`Đường dẫn không phải là file hợp lệ: ${config.inputFile}`);
      }
    }

    if (
      isNaN(config.threads) ||
      config.threads < 1 ||
      config.threads > availableParallelism()
    ) {
      errors.push(
        `Số luồng (--threads) phải là số nguyên dương >= 1 và nhỏ hơn số core CPU (của bạn là ${availableParallelism()}). Nhận được: ${config.threads}`,
      );
    }

    if (isNaN(config.memoryPerThread) || config.memoryPerThread < 64) {
      errors.push(
        `Bộ nhớ mỗi luồng (--memory) phải tối thiểu 64MB. Nhận được: ${config.memoryPerThread}`,
      );
    }

    if (!["single", "multi"].includes(config.mode)) {
      errors.push(
        `Mode không hợp lệ. Chỉ chấp nhận: 'single' hoặc 'multi'. Nhận được: ${config.mode}`,
      );
    }

    if (errors.length > 0) {
      console.error("\n⚠️  THAM SỐ KHÔNG HỢP LỆ:");
      errors.forEach((err) => console.error(err));
      console.log("");
      this.printHelp();
      process.exit(1);
    }
  }

  static printHelp() {
    console.log(`
HƯỚNG DẪN SỬ DỤNG:
   node index.js --input <file_path> [options]

   Các tham số:
     -i, --input <path>    : Đường dẫn file CSV (Mặc định ad_data.csv)
     -t, --threads <num>   : Số lượng worker threads (Mặc định: Số CPU cores)
     -m, --memory <mb>     : Giới hạn RAM (MB) cho mỗi luồng (Mặc định: 64)
     --mode <type>         : Chế độ chạy: 'single' hoặc 'multi' (Mặc định: multi)
     -h, --help            : Hiển thị hướng dẫn này`);
  }
}

module.exports = ArgsParser;
