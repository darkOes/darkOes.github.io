"""Quantise a checkpoint to int8 and write the files the browser loads.

    python export.py <out_dir with ckpt.pt> <data_dir> <site_dir>

Writes <site_dir>/ghost.bin (all tensors, int8, concatenated) and
<site_dir>/ghost.json (config, vocabulary, tensor table, training stats and a
reference logit vector the JS engine checks itself against).
"""
import json
import sys
from pathlib import Path

import numpy as np
import torch

from model import GPT, Config

TEST_PROMPT = "The Robots are "


def main() -> None:
    out_dir, data_dir, site_dir = (Path(a) for a in sys.argv[1:4])
    site_dir.mkdir(parents=True, exist_ok=True)
    ck = torch.load(out_dir / "ckpt.pt", map_location="cpu")
    cfg, vocab = Config(**ck["config"]), ck["vocab"]
    model = GPT(cfg)
    model.load_state_dict(ck["model"])
    model.eval()

    # symmetric per-tensor int8 quantisation
    blob, table, deq = bytearray(), [], {}
    for name, w in model.state_dict().items():
        a = w.numpy().astype(np.float32)
        scale = float(np.abs(a).max()) / 127.0 or 1.0
        q = np.clip(np.round(a / scale), -127, 127).astype(np.int8)
        table.append({"name": name, "shape": list(a.shape), "offset": len(blob), "scale": scale})
        blob += q.tobytes()
        deq[name] = torch.from_numpy(q.astype(np.float32) * np.float32(scale))

    stoi = {ch: i for i, ch in enumerate(vocab)}
    val = torch.tensor([stoi[c] for c in (data_dir / "val.txt").read_text(encoding="ascii")])

    @torch.no_grad()
    def val_loss(m):
        n = (len(val) - 1) // cfg.block_size
        x = val[: n * cfg.block_size].view(n, cfg.block_size)
        y = val[1: n * cfg.block_size + 1].view(n, cfg.block_size)
        return m(x, y)[1].item()

    loss_fp32 = val_loss(model)
    model.load_state_dict(deq)
    loss_int8 = val_loss(model)

    with torch.no_grad():
        ids = torch.tensor([[stoi[c] for c in TEST_PROMPT]])
        logits = model(ids)[0][0, -1].numpy()

    log = json.loads((out_dir / "log.json").read_text())
    meta = {
        "config": {k: v for k, v in ck["config"].items() if k != "dropout"},
        "vocab": "".join(vocab),
        "tensors": table,
        "test": {"prompt": TEST_PROMPT, "logits": [round(float(v), 4) for v in logits]},
        "stats": {
            "params": log["params"], "steps": log["steps"], "batch": log["batch"],
            "train_seconds": log["seconds"], "best_step": ck["step"],
            "val_loss_fp32": round(loss_fp32, 4), "val_loss_int8": round(loss_int8, 4),
            "bytes": len(blob), "curve": log["curve"],
        },
    }
    (site_dir / "ghost.bin").write_bytes(bytes(blob))
    (site_dir / "ghost.json").write_text(json.dumps(meta, separators=(",", ":")), encoding="ascii")
    sys.stdout.write(f"{len(blob)} bytes  val fp32 {loss_fp32:.4f}  int8 {loss_int8:.4f}  step {ck['step']}\n")


if __name__ == "__main__":
    main()
