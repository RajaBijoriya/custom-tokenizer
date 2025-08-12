const fs = require("fs");
const path = require("path");
const BPETokenizer = require("./tokenizer");

async function main() {
  const inputFile =
    process.argv[2] ||
    path.join(__dirname, "..", "examples", "small-corpus.txt");
  const outFile =
    process.argv[3] || path.join(__dirname, "..", "models", "tokenizer.json");
  const text = fs.readFileSync(inputFile, "utf8");
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const tk = new BPETokenizer();
  console.log("Training tokenizer on", lines.length, "lines...");
  tk.train(lines, 2000);
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  tk.save(outFile);
  console.log("Saved tokenizer to", outFile);
}
main().catch((err) => {
  console.error(err);
  process.exit(1);
});
