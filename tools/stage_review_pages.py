"""Append the checksum-verified, public v34 runtime to the existing Pages artifact."""
import argparse
import hashlib
import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REVIEW = "campus-review-v34"
REQUIRED = {
    "dist/index.html", "dist/app.js", "dist/floors/floors.bin",
    "dist/campus/index.html", "dist/campus/app.js", "dist/campus/campus.bin",
    "dist/campus/walk.bin", "dist/campus/buildings.json",
    "dist/campus/context-sources.json", "dist/campus/context-map-data.json.gz",
}
ALLOWED = {".html", ".css", ".js", ".bin", ".json", ".gz", ".jpg", ".webp"}


def stage(root, revision):
    snap = ROOT / REVIEW
    manifest = {}
    for row in (snap / "SHA256SUMS").read_text(encoding="utf-8").splitlines():
        digest, name = row.split("  ", 1)
        if name.startswith("dist/"):
            if name in manifest or ".." in Path(name).parts or Path(name).suffix not in ALLOWED:
                raise ValueError(f"Unexpected v34 manifest entry: {name}")
            manifest[name] = digest
    actual = {p.relative_to(snap).as_posix(): p
              for p in (snap / "dist").rglob("*") if p.is_file() or p.is_symlink()}
    if set(actual) != set(manifest) or not REQUIRED <= set(actual):
        raise ValueError("The v34 runtime files do not match the verified manifest")
    for name, source in actual.items():
        if source.is_symlink() or hashlib.sha256(source.read_bytes()).hexdigest() != manifest[name]:
            raise ValueError(f"Unverified v34 runtime file: {name}")
    if not (root / "pages-build.json").is_file():
        raise ValueError("Legacy Pages files must be staged before v34")
    dest = root / REVIEW / "dist"
    shutil.copytree(snap / "dist", dest)
    shutil.copyfile(ROOT / "index.html", root / "index.html")
    info = {"revision": revision, "review": "v34",
            "interior": f"{REVIEW}/dist/", "exterior": f"{REVIEW}/dist/campus/",
            "verified_files": len(manifest)}
    (root / "pages-review.json").write_text(json.dumps(info, indent=2) + "\n", encoding="utf-8")
    print(f"Staged {len(manifest)} verified v34 files beside the legacy viewer")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("output", type=Path)
    parser.add_argument("revision")
    args = parser.parse_args()
    stage(args.output, args.revision)
