## 1. Setup instructions

Clone this repository and install dependency

```bash
npm i
```

Recommended:

- NodeJS (v22.18.0)

## 2. How to run the program

Default config run:

```bash
node main.js
```

Full options run:

```bash
node main.js --input ad_data.csv --mode multi --threads 12 --memory 64
```

For more informations run:

```bash
node main.js -h
```

Result:

```bash
HƯỚNG DẪN SỬ DỤNG:
   node index.js --input <file_path> [options]

   Các tham số:
     -i, --input <path>    : Đường dẫn file CSV (Mặc định ad_data.csv)
     -t, --threads <num>   : Số lượng worker threads (Mặc định: Số CPU cores)
     -m, --memory <mb>     : Giới hạn RAM (MB) cho mỗi luồng (Mặc định: 64)
     --mode <type>         : Chế độ chạy: 'single' hoặc 'multi' (Mặc định: multi)
     -h, --help            : Hiển thị hướng dẫn này
```

## 3. Libraries used

### Piscina

- Version: v5.1.4

Piscina.js is a powerful Node.js worker pool library that allows you to efficiently run CPU-intensive tasks in parallel using worker threads. It provides a simple API for offloading computationally expensive tasks to a pool of worker threads, thereby improving the performance and scalability of your Node.js applications.

## 4. Processing time for the 1GB file and Peak memory usage

Tested on a machine with:

- Intel Core I5-12400F (12 core)
- 32GB RAM DDR4

| Metric          | Single-Thread  | 4 Cores - max 64 MB/Thread | 8 Cores - max 64 MB/Thread | 12 Cores - max 64 MB/Thread |
| --------------- | -------------- | -------------------------- | -------------------------- | --------------------------- |
| Processing Time | ~9.61s         | ~3.58s                     | ~2.26s                     | ~1.95s                      |
| Peak Memory     | ~67.27 MB      | ~137.18 MB                 | ~226.86 MB                 | ~315.42 MB                  |
| Throughput      | 2793293 rows/s | 7498197 rows/s             | 11877674 rows/s            | 13094412 rows/s             |
