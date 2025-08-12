// src/tokenizer.js
// Simple BPE tokenizer implementation (train + encode + decode + save/load)
// Usage: require and use BPETokenizer

const fs = require("fs");

class BPETokenizer {
  constructor({ merges = [], vocab = {}, specialTokens = null } = {}) {
    // merges: array of merged pairs in order, e.g. [['t','h'], ['th','e'], ...]
    // vocab: token -> id mapping
    this.merges = merges.slice(); // list of pair strings like 'a b' or 'ab cd' -> but we'll store joined tokens
    this.vocab = Object.assign({}, vocab);
    this.idToToken = null;
    if (Object.keys(this.vocab).length) this._rebuildInverse();

    // default special tokens
    this.specialTokens = specialTokens || {
      PAD: "<PAD>",
      UNK: "<UNK>",
      SOS: "<SOS>",
      EOS: "<EOS>",
      SEP: "<SEP>",
    };

    // ensure special tokens in vocab if not provided
    for (const key of Object.values(this.specialTokens)) {
      if (!this.vocab.hasOwnProperty(key)) {
        const id = Object.keys(this.vocab).length;
        this.vocab[key] = id;
      }
    }
    this._rebuildInverse();
  }

  _rebuildInverse() {
    this.idToToken = Object.entries(this.vocab).reduce((acc, [t, id]) => {
      acc[id] = t;
      return acc;
    }, {});
  }

  // Utility: split word into characters with end marker
  _wordToSymbols(word) {
    // You can normalize (lowercase, unicode normalize) before training/encode
    const chars = Array.from(word);
    chars[chars.length - 1] = chars[chars.length - 1] + "</w>";
    return chars;
  }

  // Train BPE from array of texts (strings). Returns nothing but sets this.vocab and this.merges
  train(corpusArray, targetVocabSize = 2000, { lowercase = true } = {}) {
    // 1) build word frequency map
    const wordFreq = new Map();
    for (let text of corpusArray) {
      if (lowercase) text = text.toLowerCase();
      // naive tokenization on whitespace + punctuation kept
      const words = text.split(/\s+/).filter(Boolean);
      for (const w of words) {
        const word = w.trim();
        if (!word) continue;
        wordFreq.set(word, (wordFreq.get(word) || 0) + 1);
      }
    }

    // Build symbol sequences
    const tokensMap = new Map(); // word -> array of symbols
    for (const [word, freq] of wordFreq.entries()) {
      tokensMap.set(word, this._wordToSymbols(word));
    }

    // Initialize vocab with all characters plus special tokens
    this.vocab = {};
    // reserve special tokens first
    for (const tok of Object.values(this.specialTokens)) {
      if (!this.vocab.hasOwnProperty(tok)) {
        this.vocab[tok] = Object.keys(this.vocab).length;
      }
    }

    const charSet = new Set();
    for (const symbols of tokensMap.values()) {
      for (const s of symbols) charSet.add(s);
    }
    // add chars to vocab
    for (const ch of Array.from(charSet)) {
      if (!this.vocab.hasOwnProperty(ch))
        this.vocab[ch] = Object.keys(this.vocab).length;
    }

    const merges = [];

    // BPE loop
    while (Object.keys(this.vocab).length < targetVocabSize) {
      // count pairs
      const pairCounts = new Map();
      for (const [word, symbols] of tokensMap.entries()) {
        const freq = wordFreq.get(word) || 1;
        for (let i = 0; i < symbols.length - 1; i++) {
          const pair = symbols[i] + " " + symbols[i + 1];
          pairCounts.set(pair, (pairCounts.get(pair) || 0) + freq);
        }
      }
      if (pairCounts.size === 0) break;

      // find best pair
      let bestPair = null;
      let bestCount = -1;
      for (const [pair, cnt] of pairCounts.entries()) {
        if (cnt > bestCount) {
          bestCount = cnt;
          bestPair = pair;
        }
      }
      if (!bestPair || bestCount < 1) break;

      const [a, b] = bestPair.split(" ");
      const newToken = a + b;

      // Merge occurrences in tokensMap
      for (const [word, symbols] of tokensMap.entries()) {
        const newSymbols = [];
        let i = 0;
        while (i < symbols.length) {
          if (
            i < symbols.length - 1 &&
            symbols[i] === a &&
            symbols[i + 1] === b
          ) {
            newSymbols.push(newToken);
            i += 2;
          } else {
            newSymbols.push(symbols[i]);
            i += 1;
          }
        }
        tokensMap.set(word, newSymbols);
      }

      // add new token to vocab & merges
      if (!this.vocab.hasOwnProperty(newToken)) {
        this.vocab[newToken] = Object.keys(this.vocab).length;
      }
      merges.push([a, b, newToken]);
      // guard in case merges blow up
      if (merges.length > 1000000) break;
    }

    this.merges = merges.map((m) => [m[0], m[1]]); // list of pairs
    this._rebuildInverse();
    return { vocab: this.vocab, merges: this.merges };
  }

  // Encode text -> array of token ids
  encode(text, { lowercase = true, addSpecial = true } = {}) {
    if (lowercase) text = text.toLowerCase();
    const tokens = [];
    if (addSpecial && this.specialTokens.SOS)
      tokens.push(this.vocab[this.specialTokens.SOS]);
    const words = text.split(/\s+/).filter(Boolean);
    for (let w of words) {
      const symbols = this._wordToSymbols(w);
      // apply merges greedily in the order they were learned
      let changed = true;
      const merges = this.merges;
      // We will run passes applying merges sequentially.
      for (const [a, b] of merges) {
        const merged = a + b;
        const newSyms = [];
        let i = 0;
        while (i < symbols.length) {
          if (
            i < symbols.length - 1 &&
            symbols[i] === a &&
            symbols[i + 1] === b
          ) {
            newSyms.push(merged);
            i += 2;
          } else {
            newSyms.push(symbols[i]);
            i += 1;
          }
        }
        symbols.splice(0, symbols.length, ...newSyms);
      }

      // map symbols to ids, unknown -> UNK
      for (const s of symbols) {
        if (this.vocab.hasOwnProperty(s)) tokens.push(this.vocab[s]);
        else tokens.push(this.vocab[this.specialTokens.UNK]);
      }
      // add SEP between words
      if (this.specialTokens.SEP)
        tokens.push(this.vocab[this.specialTokens.SEP]);
    }
    if (addSpecial && this.specialTokens.EOS)
      tokens.push(this.vocab[this.specialTokens.EOS]);
    return tokens;
  }

  // Decode a sequence of ids -> text
  decode(ids = []) {
    // convert ids to tokens
    const toks = ids.map((id) => this.idToToken[id] || this.specialTokens.UNK);
    // remove special tokens (respectively) when reconstructing
    const cleaned = toks.filter(
      (t) => !Object.values(this.specialTokens).includes(t)
    );
    // rebuild words by looking for end-of-word marker '</w>'
    const words = [];
    let current = "";
    for (const t of cleaned) {
      if (t.endsWith("</w>")) {
        // remove marker and append
        const bare = t.replace(/<\/w>$/, "");
        current += bare;
        words.push(current);
        current = "";
      } else {
        current += t;
      }
    }
    // if leftover
    if (current) words.push(current);
    return words.join(" ");
  }

  save(path) {
    const dump = {
      vocab: this.vocab,
      merges: this.merges,
      specialTokens: this.specialTokens,
    };
    fs.writeFileSync(path, JSON.stringify(dump, null, 2), "utf8");
  }

  static load(path) {
    const raw = fs.readFileSync(path, "utf8");
    const data = JSON.parse(raw);
    const t = new BPETokenizer({
      merges: data.merges,
      vocab: data.vocab,
      specialTokens: data.specialTokens,
    });
    return t;
  }
}

module.exports = BPETokenizer;
