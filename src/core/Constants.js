module.exports = {
  DEFAULT_CONFIG: {
    threads: require("os").availableParallelism(),
    memoryPerThread: 64,
    inputFile: "ad_data.csv",
    mode: "multi",
  },
  CSV_HEADER:
    "campaign_id,total_impressions,total_clicks,total_spend,total_conversions,CTR,CPA\n",
  OUTPUT_DIR: "output",
  TOP_K: 10,
};
