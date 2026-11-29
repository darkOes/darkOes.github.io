"""Build the training corpus from Project Gutenberg plain-text files.

    python prep.py <raw_dir> <out_dir>

Strips the Gutenberg header and licence, normalises typography down to a small
ASCII alphabet, and writes train.txt / val.txt (the last 5% of every book is
held out for validation).
"""
import re
import sys
from pathlib import Path

# book id -> line that marks where the actual text begins (front matter is skipped)
BOOKS = {
    "pg59112.txt": "ACT I",          # R.U.R., Karel Capek, tr. Paul Selver (1923)
    "pg35.txt": "Introduction",      # The Time Machine, H. G. Wells (1895)
    "pg36.txt": "BOOK ONE",          # The War of the Worlds, H. G. Wells (1898)
}

REPLACE = {
    "‘": "'", "’": "'", "“": '"', "”": '"',
    "—": "--", "–": "-", "…": "...", " ": " ",
    "æ": "ae", "Æ": "AE", "œ": "oe", "é": "e", "è": "e",
    "ê": "e", "à": "a", "â": "a", "ô": "o", "ï": "i",
    "ç": "c", "£": "L", "½": "1/2",
}
ALLOWED = set("\n abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,;:!?'\"()-")


def clean(raw: str, start_line: str) -> str:
    raw = raw.replace("\r\n", "\n").lstrip("﻿")
    start = re.search(r"^\*\*\* START OF .*$", raw, re.M)
    end = re.search(r"^\*\*\* END OF .*$", raw, re.M)
    text = raw[start.end():end.start()]

    # skip title pages / contents: begin at the last heading-like occurrence
    # of start_line that sits alone on a line
    hits = [m.start() for m in re.finditer(rf"^\s*{re.escape(start_line)}\.?\s*$", text, re.M)]
    if hits:
        text = text[hits[-1] if len(hits) > 1 else hits[0]:]

    for a, b in REPLACE.items():
        text = text.replace(a, b)
    text = text.replace("_", "")                      # italics markers
    text = re.sub(r"\[Illustration[^\]]*\]", "", text)
    text = "".join(c for c in text if c in ALLOWED)
    text = re.sub(r"[ \t]+\n", "\n", text)
    text = re.sub(r"\n[ \t]+", "\n", text)           # drop indentation
    text = re.sub(r" {2,}", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip() + "\n\n"


def main() -> None:
    raw_dir, out_dir = Path(sys.argv[1]), Path(sys.argv[2])
    train, val = [], []
    for name, start_line in BOOKS.items():
        text = clean((raw_dir / name).read_text(encoding="utf-8"), start_line)
        cut = int(len(text) * 0.95)
        cut = text.rfind("\n\n", 0, cut) + 2
        train.append(text[:cut])
        val.append(text[cut:])
        sys.stdout.write(f"{name}: {len(text)} chars\n")
    train_text, val_text = "".join(train), "".join(val)
    (out_dir / "train.txt").write_text(train_text, encoding="ascii", newline="\n")
    (out_dir / "val.txt").write_text(val_text, encoding="ascii", newline="\n")
    vocab = sorted(set(train_text + val_text))
    sys.stdout.write(f"train {len(train_text)}  val {len(val_text)}  vocab {len(vocab)}\n")


if __name__ == "__main__":
    main()
