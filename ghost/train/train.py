"""Train the character-level GPT on CPU.

    python train.py <data_dir> <out_dir> [steps]
"""
import json
import math
import sys
import time
from dataclasses import asdict
from pathlib import Path

import torch

from model import GPT, Config

STEPS = 5000
BATCH = 32
LR = 1e-3
WARMUP = 200
EVAL_EVERY = 500
EVAL_BATCHES = 40


def main() -> None:
    data_dir, out_dir = Path(sys.argv[1]), Path(sys.argv[2])
    steps = int(sys.argv[3]) if len(sys.argv) > 3 else STEPS
    out_dir.mkdir(parents=True, exist_ok=True)
    torch.manual_seed(1337)
    torch.set_num_threads(8)

    train_text = (data_dir / "train.txt").read_text(encoding="ascii")
    val_text = (data_dir / "val.txt").read_text(encoding="ascii")
    vocab = sorted(set(train_text + val_text))
    stoi = {ch: i for i, ch in enumerate(vocab)}
    enc = lambda s: torch.tensor([stoi[c] for c in s], dtype=torch.long)
    train, val = enc(train_text), enc(val_text)

    cfg = Config(vocab_size=len(vocab))
    model = GPT(cfg)
    print(f"params {model.n_params():,}  vocab {len(vocab)}  train {len(train):,}  val {len(val):,}", flush=True)

    decay = [p for p in model.parameters() if p.dim() >= 2]
    no_decay = [p for p in model.parameters() if p.dim() < 2]
    opt = torch.optim.AdamW(
        [{"params": decay, "weight_decay": 0.1}, {"params": no_decay, "weight_decay": 0.0}],
        lr=LR, betas=(0.9, 0.99))

    def batch(data):
        ix = torch.randint(len(data) - cfg.block_size - 1, (BATCH,))
        x = torch.stack([data[i:i + cfg.block_size] for i in ix])
        y = torch.stack([data[i + 1:i + 1 + cfg.block_size] for i in ix])
        return x, y

    @torch.no_grad()
    def evaluate(data):
        model.eval()
        g = torch.Generator().manual_seed(0)
        total = 0.0
        for _ in range(EVAL_BATCHES):
            ix = torch.randint(len(data) - cfg.block_size - 1, (BATCH,), generator=g)
            x = torch.stack([data[i:i + cfg.block_size] for i in ix])
            y = torch.stack([data[i + 1:i + 1 + cfg.block_size] for i in ix])
            total += model(x, y)[1].item()
        model.train()
        return total / EVAL_BATCHES

    def lr_at(step):
        if step < WARMUP:
            return LR * (step + 1) / WARMUP
        p = (step - WARMUP) / max(1, steps - WARMUP)
        return LR * (0.05 + 0.95 * 0.5 * (1 + math.cos(math.pi * p)))

    log, best, t0 = [], float("inf"), time.time()
    for step in range(steps + 1):
        if step % EVAL_EVERY == 0:
            tl, vl = evaluate(train), evaluate(val)
            log.append({"step": step, "train": round(tl, 4), "val": round(vl, 4)})
            print(f"step {step:5d}  train {tl:.4f}  val {vl:.4f}  {time.time() - t0:6.0f}s", flush=True)
            if vl < best:
                best = vl
                torch.save({"model": model.state_dict(), "config": asdict(cfg), "vocab": vocab,
                            "step": step, "val": vl}, out_dir / "ckpt.pt")
            (out_dir / "log.json").write_text(json.dumps(
                {"params": model.n_params(), "steps": steps, "batch": BATCH, "lr": LR,
                 "seconds": round(time.time() - t0), "best_val": round(best, 4), "curve": log}, indent=1))
        if step == steps:
            break
        for g in opt.param_groups:
            g["lr"] = lr_at(step)
        x, y = batch(train)
        loss = model(x, y)[1]
        opt.zero_grad(set_to_none=True)
        loss.backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        opt.step()
    print(f"done  best val {best:.4f}  {time.time() - t0:.0f}s", flush=True)


if __name__ == "__main__":
    main()
