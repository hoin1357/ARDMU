"""Append the checksum-verified, public v34 runtime to the existing Pages artifact."""
import argparse
import hashlib
import json
import shutil
import subprocess
import sys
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
    # The bookmarked walkthrough comes from a pinned checkout, outside this tree.
    legacy = root / "동양미래대 본교 캠퍼스" / "캠퍼스 산책.html"
    button = '<button data-view="campus" aria-pressed="true" type="button">3D 보기</button>'
    legacy.write_text(legacy.read_text(encoding="utf-8").replace(button, ""), encoding="utf-8")
    dest = root / REVIEW / "dist"
    shutil.copytree(snap / "dist", dest)
    shutil.copyfile(ROOT / "index.html", root / "index.html")
    (root / "ranking").mkdir(exist_ok=True)
    for name in ("index.html", "donggrae-dance.webp"):
        shutil.copyfile(ROOT / "ranking" / name, root / "ranking" / name)
    (root / "preview").mkdir(exist_ok=True)
    for name in ("day.webp", "evening.webp", "plaza.webp", "water.webp", "lobby.webp",
                 "library.webp", "island-day.webp", "island-night.webp", "sky.webp",
                 "donggrae.webp", "play.woff2", "OFL.txt",
                 "place-h1.webp", "place-h3.webp", "place-h4.webp", "place-h6.webp",
                 "place-field.webp", "place-h8.webp"):
        shutil.copyfile(ROOT / "preview" / name, root / "preview" / name)
    info = {"revision": revision, "review": "v34",
            "interior": f"{REVIEW}/dist/", "exterior": f"{REVIEW}/dist/campus/",
            "verified_files": len(manifest)}
    (root / "pages-review.json").write_text(json.dumps(info, indent=2) + "\n", encoding="utf-8")
    print(f"Staged {len(manifest)} verified v34 files beside the legacy viewer")
    stage_integrated(root, revision)


def stage_integrated(root, revision):
    snap = ROOT / "campus-walk"
    expected = {
        "app.js", "buildings.json", "campus.bin", "context-map-data.json.gz", "walk-audio.mp3",
        "bulletins-v70.webp", "h8-lobby.webp", "h8-history.webp", "library-plaques.webp",
        "ccc-level-up.jpg",
        "ccc-posters.webp",
        "context-sources.json", "index.html", "orbit.css", "walk.bin", "donggrae.glb", "structure.glb",
        "night.css", "night-exam.css", "night-title.png", "night-audio.mp3", "night-ending.mp3", "night-chase.mp3",
        "night-book.webp", "night-clock.webp", "night-hall.webp", "night-hand.png",
        "night-paper.webp", "night-writing.webp", "night-ink.woff2",
        "night-backpack.webp", "night-diary-frames.webp", "night-card-frames.webp",
        "night-handset.webp", "night-touch.webp",
        "night-reach.webp", "night-release.webp", "night-sprint.webp", "night-sprint-left.webp",
        "night-watch-frames.webp", "night-earbud-frames.webp",
        "night-can-frames.webp", "night-point-frames.webp",
    }
    manifest = {}
    for row in (snap / "SHA256SUMS").read_text(encoding="utf-8").splitlines():
        digest, name = row.split("  ", 1)
        if name in manifest or name not in expected:
            raise ValueError(f"Unexpected integrated runtime entry: {name}")
        manifest[name] = digest
    dist = snap / "dist"
    # A local preview may already have assembled campus.bin. Always publish
    # the verified Git parts, as in a clean checkout on GitHub Pages.
    if set(manifest) != expected or {p.name for p in dist.iterdir() if p.name != "campus.bin"} != expected - {"campus.bin"}:
        raise ValueError("Integrated runtime file list does not match")
    for name in expected - {"campus.bin"}:
        source = dist / name
        if source.is_symlink() or not source.is_file() or hashlib.sha256(source.read_bytes()).hexdigest() != manifest[name]:
            raise ValueError(f"Unverified integrated runtime file: {name}")
    output = root / "campus-walk"
    shutil.copytree(dist, output, ignore=shutil.ignore_patterns("campus.bin"))
    subprocess.run([sys.executable, str(snap / "tools" / "assemble-campus.py"),
                    "--output", str(output / "campus.bin")], check=True)
    if hashlib.sha256((output / "campus.bin").read_bytes()).hexdigest() != manifest["campus.bin"]:
        raise ValueError("Unified campus GLB did not reconstruct to the exact verified bytes")
    info = {"revision": revision, "review": "v88",
            "campus_walk": "campus-walk/", "previous_interior": f"{REVIEW}/dist/",
            "previous_exterior": f"{REVIEW}/dist/campus/", "verified_files": len(manifest)}
    (root / "pages-review.json").write_text(json.dumps(info, indent=2) + "\n", encoding="utf-8")
    print(f"Staged {len(manifest)} integrated campus runtime files")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("output", type=Path)
    parser.add_argument("revision")
    args = parser.parse_args()
    stage(args.output, args.revision)
