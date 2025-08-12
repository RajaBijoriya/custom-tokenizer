const express = require("express");
const bodyParser = require("body-parser");
const path = require("path");
const BPETokenizer = require("./tokenizer");

const app = express();
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, "..", "public")));

// load tokenizer after training (adjust path if needed)
const modelPath = path.join(__dirname, "..", "models", "tokenizer.json");
let tokenizer = null;
try {
  tokenizer = BPETokenizer.load(modelPath);
  console.log("Loaded tokenizer model.");
} catch (e) {
  console.warn(
    "Tokenizer model not found. Train first or place tokenizer.json at",
    modelPath
  );
}

app.post("/api/encode", (req, res) => {
  try {
    if (!tokenizer) return res.status(500).send("Tokenizer model not loaded.");
    const { text } = req.body;
    const ids = tokenizer.encode(text || "");
    res.json({ ids });
  } catch (err) {
    res.status(500).send(err.message);
  }
});

app.post("/api/decode", (req, res) => {
  try {
    if (!tokenizer) return res.status(500).send("Tokenizer model not loaded.");
    const { ids } = req.body;
    const text = tokenizer.decode(ids || []);
    res.json({ text });
  } catch (err) {
    res.status(500).send(err.message);
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () =>
  console.log("Demo server listening at http://localhost:" + PORT)
);
