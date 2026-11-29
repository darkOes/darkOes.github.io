/* Record a few generations from the exported model (fixed seed, so the run is
   reproducible). Prints a JSON array of [prompt, continuation] pairs.

     node samples.js <path to ghost.js> <dir with ghost.json + ghost.bin>
*/
const fs = require('fs'), path = require('path');
const Ghost = require(path.resolve(process.argv[2]));
const dir = process.argv[3];
const meta = JSON.parse(fs.readFileSync(path.join(dir, 'ghost.json'), 'utf8'));
const bin = fs.readFileSync(path.join(dir, 'ghost.bin'));
const M = Ghost.build(meta, bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.byteLength));

let s = 20261129;                         // mulberry32
const rnd = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

const out = [];
for (const prompt of ['The Robots ', 'The Martians ', 'The Time Traveller ', 'I saw ']) {
  M.reset();
  let lg = M.feed(prompt), text = '';
  for (let i = 0; i < 260; i++) {
    const id = M.pick(M.probs(lg, 0.7, 20), rnd);
    text += M.vocab[id];
    lg = M.step(id);
    if (i > 150 && /[.!?]/.test(M.vocab[id])) break;
  }
  out.push([prompt, text.replace(/\s+/g, ' ')]);
}
process.stdout.write(JSON.stringify(out) + '\n');
