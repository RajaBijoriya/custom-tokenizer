#!/usr/bin/env node
const BPETokenizer = require("./tokenizer");
const fs = require("fs");
const path = require("path");

function usage() {
  console.log('Usage: node cli.js <model.json> encode "some text"');
  console.log('       node cli.js <model.json> decode "id1,id2,..."');
  process.exit(0);
}

const args = process.argv.slice(2);
if (args.length < 2) usage();
const modelPath = args[0];
const cmd = args[1];
const rest = args.slice(2).join(" ");
if (!fs.existsSync(modelPath)) {
  console.error("Model not found:", modelPath);
  process.exit(1);
}
const tk = BPETokenizer.load(modelPath);
if (cmd === "encode") {
  const ids = tk.encode(rest);
  console.log(ids.join(","));
} else if (cmd === "decode") {
  const ids = rest
    .split(",")
    .map((x) => parseInt(x.trim(), 10))
    .filter((n) => !Number.isNaN(n));
  console.log(tk.decode(ids));
} else usage();
