"""Stage a pinned geographic checkout alongside the existing World export.
Run with Python 3: stage-geography.py SOURCE_CHECKOUT DESTINATION_CHECKOUT
Never overwrites different existing files. Review and commit the staged files separately.
"""
import argparse
import hashlib
import json
import pathlib
import shutil
import subprocess

p = argparse.ArgumentParser()
p.add_argument("source", type=pathlib.Path)
p.add_argument("destination", type=pathlib.Path)
args = p.parse_args()
src, dst = args.source.resolve(), args.destination.resolve()
if src == dst or src in dst.parents or dst in src.parents:
    raise SystemExit("Use separate checkouts")
revision = subprocess.check_output(["git", "-C", str(src), "rev-parse", "HEAD"], text=True).strip()
if subprocess.check_output(["git", "-C", str(src), "status", "--porcelain"], text=True).strip():
    raise SystemExit("Geographic source must be clean")
roots = ("hq1", "hq2", "world", "space", "assets", "homes")
for root in roots:
    if not (src / root).is_dir():
        raise SystemExit("Missing geographic dependency: " + root)
files = []
for root in roots:
    for f in sorted((src / root).rglob("*")):
        if f.is_symlink():
            raise SystemExit("Unexpected symlink: " + str(f))
        if f.is_file():
            rel = f.relative_to(src)
            target = dst / rel
            if target.resolve() != target:
                raise SystemExit("Unsafe destination: " + str(target))
            digest = hashlib.sha256(f.read_bytes()).hexdigest()
            if target.exists() and (not target.is_file() or hashlib.sha256(target.read_bytes()).hexdigest() != digest):
                raise SystemExit("Collision: " + str(rel))
            files.append((f, target, str(rel), digest))
manifest = dst / "geography-build.json"
if manifest.exists():
    raise SystemExit("Existing geography manifest: review upgrade separately")
for f, target, rel, digest in files:
    target.parent.mkdir(parents=True, exist_ok=True)
    if not target.exists():
        shutil.copy2(f, target)
manifest.write_text(json.dumps({"source_commit": revision, "files": {rel: digest for _, _, rel, digest in files}}, indent=2) + "\n")
print(f"Staged {len(files)} files from {revision}; validate before publishing.")
