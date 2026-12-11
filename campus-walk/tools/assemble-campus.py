"""Reconstruct the single-campus GLB stored as two Git transport parts."""
import argparse
import hashlib
import os
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def assemble(output, validate_only=False):
    manifest = dict(reversed(row.split("  ", 1))
                    for row in (ROOT / "SHA256SUMS").read_text(encoding="utf-8").splitlines())
    expected = manifest["campus.bin"]
    if not re.fullmatch(r"[0-9a-f]{64}", expected):
        raise ValueError("Invalid campus.bin hash")
    parts = ROOT / "model-parts"
    names = ["campus.bin.01", "campus.bin.02"]
    if sorted(p.name for p in parts.iterdir()) != names:
        raise ValueError("Exactly the two expected Git transport parts are required")
    temp = output.with_name(output.name + ".partial")
    out = None
    owns_temp = False
    digest = hashlib.sha256()
    count = 0
    try:
        if not validate_only:
            out = temp.open("xb")
            owns_temp = True
        for name in names:
            part = parts / name
            if part.is_symlink() or not part.is_file():
                raise ValueError("Invalid part: " + name)
            with part.open("rb") as handle:
                for chunk in iter(lambda: handle.read(1024 * 1024), b""):
                    digest.update(chunk)
                    count += len(chunk)
                    if out:
                        out.write(chunk)
        if digest.hexdigest() != expected:
            raise ValueError("Model does not match the reviewed SHA-256")
        if out:
            out.close()
            os.replace(temp, output)
        print(f"Verified single campus.bin: {count} bytes, SHA-256 {expected}")
    finally:
        if out and not out.closed:
            out.close()
        if owns_temp:
            temp.unlink(missing_ok=True)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--output", type=Path, default=ROOT / "dist" / "campus.bin")
    ap.add_argument("--verify-only", action="store_true")
    p = ap.parse_args()
    assemble(p.output, p.verify_only)
