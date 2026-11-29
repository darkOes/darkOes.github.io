# GHOST

> A GPT trained from scratch. Character-level transformer, 819,328 parameters, trained on a laptop CPU and running entirely in the browser.

**▶ Live demo: https://darkoes.github.io/ghost/**

## What it is

A small decoder-only transformer that predicts the next character. Type the start of a sentence and it continues it, one character at a time, while the page shows what the model is doing: the probability of every candidate for the next character, and which earlier characters each layer is attending to.

It is not a chatbot. It has read about 600,000 characters of old science fiction and has learned spelling and rhythm, not meaning. It invents words.

## Numbers

| | |
|---|---|
| architecture | decoder-only transformer, pre-LayerNorm, learned position embeddings, tied output head |
| size | 819,328 parameters: 4 layers, 4 heads, width 128, context 128 characters |
| vocabulary | 75 characters, no tokeniser |
| training | PyTorch, CPU only, AdamW, 5,000 steps, batch 32, cosine schedule, 34 minutes |
| validation loss | 1.585 nats per character (perplexity 4.9); random guessing is 4.32 |
| after int8 quantisation | 1.585, no measurable loss |
| download | 800 kB of weights, 7 kB of JavaScript |

Loss during training (cross-entropy, nats per character):

| step | 0 | 500 | 1000 | 2000 | 3000 | 4000 | 5000 |
|---|---|---|---|---|---|---|---|
| train | 4.35 | 2.13 | 1.80 | 1.52 | 1.39 | 1.32 | 1.30 |
| validation | 4.35 | 2.26 | 1.97 | 1.75 | 1.65 | 1.60 | 1.59 |

The gap between the two rows is overfitting: the model is large for a corpus this small. More text would help more than more parameters.

## Training data

Three public-domain books from Project Gutenberg:

- *R.U.R. (Rossum's Universal Robots)*, Karel Čapek, tr. Paul Selver, 1923 (the play that coined the word "robot")
- *The Time Machine*, H. G. Wells, 1895
- *The War of the Worlds*, H. G. Wells, 1898

The last 5% of each book is held out for validation. The corpus is not in this repository; `prep.py` rebuilds it from the Gutenberg text files.

## How it runs in the browser

`export.py` quantises every tensor to 8-bit integers with one scale per tensor and writes them into a single binary file. `ghost.js` loads that file and runs the forward pass in plain JavaScript with a key/value cache, so each new character costs one pass over one position. When the 128-character context fills up it keeps the most recent half and rebuilds the cache.

On load the page runs a self-test: it feeds a fixed prompt through the JavaScript engine and compares the logits with the ones PyTorch produced at export time. They agree to about 0.00005.

## Reproduce

```
pip install torch numpy
# put pg59112.txt, pg35.txt and pg36.txt from Project Gutenberg in data/raw
python train/prep.py data/raw data
python train/train.py data out
python train/export.py out data .
```

Then open `index.html` through any static file server.

## Files

- `index.html` the demo page
- `ghost.js` inference engine, no dependencies, works in browsers and Node
- `ghost.bin`, `ghost.json` weights and metadata
- `train/model.py` the model
- `train/train.py` training loop
- `train/prep.py` corpus preparation
- `train/export.py` quantisation and export
- `train/samples.js` records sample generations with a fixed seed

---

Part of [darkOes.exe](https://darkoes.github.io) // never fade away 🌙
