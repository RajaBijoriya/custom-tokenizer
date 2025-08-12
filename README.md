# Custom BPE Tokenizer (JavaScript)

A small, educational Byte-Pair Encoding (BPE) tokenizer in JavaScript. Learns a subword vocabulary from a corpus, supports encode/decode and special tokens.

## Features
- Train BPE from plain text
- Encode text -> token ids
- Decode token ids -> text
- Special tokens: <PAD>, <UNK>, <SOS>, <EOS>, <SEP>
- Save/load tokenizer model (JSON)
- Simple CLI for quick testing

## Files
- `src/tokenizer.js` — main BPE tokenizer implementation
- `src/train.js` — training script
- `src/cli.js` — CLI for encode/decode
- `examples/small-corpus.txt` — demo corpus

## Setup
```bash
git clone <your-public-github-url>
cd custom-tokenizer
npm install
