"""Build and verify the local offline review bundle from a clean game tree."""
from pathlib import Path
import subprocess
import sys
from zipfile import ZIP_DEFLATED, ZipFile

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "artifacts/stair-loop"
DOCS = ROOT / "docs/stair-loop"


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT, text=True).strip()


def main():
    # Pin the game revision separately so documentation edits do not change it.
    inputs = ["games/stair-loop", "src/stair-loop", "scripts/build-stair-offline.mjs",
              "package.json", "package-lock.json"]
    if git("status", "--porcelain", "--", *inputs):
        raise SystemExit("Commit game changes before making a versioned review copy.")
    revision = git("log", "-1", "--format=%H", "--", *inputs)
    subprocess.run(["node", "scripts/build-stair-offline.mjs"], cwd=ROOT, check=True)
    subprocess.run([sys.executable, "scripts/check-stair-offline.py"], cwd=ROOT, check=True)
    files = [OUT / "Stair-Loop.html", DOCS / "internal-review.md", DOCS / "playtest.md"]
    target = OUT / f"Stair-Loop-{revision[:8]}.zip"
    pending = target.with_suffix(".tmp")
    with ZipFile(pending, "w", compression=ZIP_DEFLATED) as bundle:
        for file in files:
            bundle.write(file, file.name)
        bundle.writestr("game-revision.txt", revision + "\n")
    with ZipFile(pending) as bundle:
        for file in files:
            if bundle.read(file.name) != file.read_bytes():
                raise RuntimeError(f"Archive mismatch for {file.name}")
        if bundle.read("game-revision.txt").decode().strip() != revision:
            raise RuntimeError("Archive revision mismatch")
    pending.replace(target)
    print("Verified", target)


if __name__ == "__main__":
    main()
