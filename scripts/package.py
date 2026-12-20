"""Assemble an editable, self-contained Brooklyn Explorer release using Python 3.10+."""
from pathlib import Path
from urllib.parse import unquote
from zipfile import ZipFile, ZIP_DEFLATED, ZIP_STORED
from tempfile import NamedTemporaryFile
import argparse, hashlib, json, os, re, subprocess
from rebuild import hashes, root

os.chdir(root)
label = "brooklyn-explorer"
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--out", type=Path, default=root.parent / "Brooklyn-Explorer.zip")
parser.add_argument("--check", action="store_true", help="Only validate inputs and report sizes")
args = parser.parse_args()

def include_files():
    paths = {Path(name) for name in (
        ".gitignore", ".vercelignore", "LICENSE", "DATA-LICENSES.md", "README.md", "STATUS.md", "Open Brooklyn.command", "index.html", "vercel.json",
        "package.json", "package-lock.json", "tsconfig.json", "vite.config.ts", "requirements.txt"
    )}
    for folder in ("src", "public", "dist", "data", "scripts", "tests", "docs"):
        for p in Path(folder).rglob("*"):
            if any(part.startswith(".") or part == "__pycache__" for part in p.parts):
                continue
            if p.is_file() and p.suffix not in (".pyc", ".log", ".tmp"):
                paths.add(p)
    # Include only README images. Full capture sets and timing logs stay local.
    heroes = re.findall(r"\]\((evidence/final-[\w-]+\.jpg)\)", Path("README.md").read_text())
    paths.update(map(Path, heroes))
    link_count = 0
    for doc in sorted(p for p in paths if p.suffix == ".md"):
        for link in re.findall(r"\]\(([^)]*)\)", doc.read_text()):
            if not link or link.startswith("#") or ":" in link:
                continue
            target = (doc.parent / unquote(link.split("#")[0])).resolve()
            if not target.is_relative_to(root) or not target.exists():
                raise ValueError(f"Broken local link in {doc} to {link}")
            if target.is_file():
                p = target.relative_to(root)
                if p not in paths:
                    raise ValueError(f"Unexpected external file {p}")
            link_count += 1
    for p in paths:
        if p.is_symlink() or not p.is_file() or p.resolve() != root / p:
            raise ValueError(f"Unavailable or indirect file {p}")
    print("Checked", link_count, "local Markdown references")
    return sorted(paths)

def verify_assets():
    if hashes() != json.loads(Path("docs/asset-sha256.json").read_text()):
        raise ValueError("Reference assets changed. Review and refresh the asset checksums first.")
    for p in Path("public").rglob("*"):
        if not p.is_file() or p.name.startswith("."):
            continue
        other = Path("dist") / p.relative_to("public")
        if p.read_bytes() != other.read_bytes():
            raise ValueError(f"Stale copied file {p}. Rebuild the viewer.")
    log = json.loads(Path("evidence/logs/release.json").read_text())
    if set(log["bundle"]) != {p.name for p in Path("dist/assets").glob("*.js")}:
        raise ValueError("Tested bundle differs from the built viewer.")
    expected = json.loads(subprocess.check_output([
        "node", "tests/release.mjs", "--soak", "--measure", "--list"
    ], text=True))
    actual = [t["cmd"] for t in log["checks"]]
    if not expected or sorted(actual) != sorted(expected) or not all(t['ok'] for t in log['checks']):
        raise ValueError("The complete release matrix must pass before creating a release archive.")
    shots = json.loads(Path("evidence/logs/trace.json").read_text())["poses"]
    views = {"A-" + tag for tag in (
        "Downtown", "Heights", "DUMBO", "FortGreene", "Boerum", "Cobble", "Vinegar", "WTC",
        "Manhattan", "ManhattanAerial", "Flatbush", "BrooklynTower", "Roofline", "Waterfront"
    )}
    for i, shot in enumerate(shots):
        views.add(f"{i:02d}-" + re.sub(r"[^a-zA-Z0-9]", "", shot["name"]))
    if len(shots) != 53:
        raise ValueError("Incomplete pose list.")
    for name in views:
        if not (Path("evidence") / f"final-{name}.jpg").is_file():
            raise ValueError("Missing capture " + name)

def package(paths, out):
    out = out.resolve()
    if out.suffix.lower() != ".zip" or out in (root / p for p in paths):
        raise ValueError("Choose a separate .zip destination.")
    with NamedTemporaryFile(dir=out.parent, prefix=".brooklyn-", suffix=".tmp", delete=False) as f:
        tmp = Path(f.name)
    try:
        with ZipFile(tmp, "w", compression=ZIP_DEFLATED, compresslevel=6) as z:
            for p in paths:
                compression = ZIP_STORED if p.suffix in (".png", ".jpg", ".webp", ".bin", ".gz", ".woff2") else ZIP_DEFLATED
                z.write(p, label + "/" + p.as_posix(), compress_type=compression)
        with ZipFile(tmp) as z:
            if z.testzip() is not None or len(z.namelist()) != len(paths):
                raise ValueError("Archive integrity check failed.")
            for p in paths:
                name = label + "/" + p.as_posix()
                if z.read(name) != p.read_bytes():
                    raise ValueError(f"File changed while packaging {p}")
            if not (z.getinfo(label + "/Open Brooklyn.command").external_attr >> 16) & 0o111:
                raise ValueError("Launcher permissions missing.")
        tmp.replace(out)
    finally:
        tmp.unlink(missing_ok=True)
    digest = hashlib.sha256()
    with out.open("rb") as f:
        for block in iter(lambda: f.read(1048576), b""):
            digest.update(block)
    print(out.name, out.stat().st_size, "bytes, SHA-256", digest.hexdigest())

if __name__ == "__main__":
    files = include_files()
    print(len(files), "files,", sum(p.stat().st_size for p in files), "bytes of input")
    verify_assets()
    if not args.check:
        package(files, args.out)
