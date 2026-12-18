"""Check the local artwork dependencies before publishing My Universe."""

import json
import re
from pathlib import Path
from urllib.parse import unquote, urlsplit


def main():
    project = Path(__file__).resolve().parent
    catalog = (project / "artwork/catalog.js").read_text(encoding="utf-8")
    images = re.findall(r"^\s*\w+:\['([^']+)'", catalog, re.MULTILINE)
    if not images or len(images) != catalog.count(":["):
        raise SystemExit("Unexpected artwork catalog format")
    paths = {"artwork/" + name for name in images}
    for filename in ("index.html", "style.css", "sky.js", "cat.js", "guide.js"):
        source = (project / filename).read_text(encoding="utf-8")
        paths.update(re.findall(r"""['"](artwork/[^'"]+\.(?:png|jpg|webp))['"]""", source))

    legacy = (project / "v1/artwork/catalog.js").read_text(encoding="utf-8")
    entries = json.loads(legacy.split("window.UNIVERSE_ARTWORK =", 1)[1].strip().removesuffix(";"))
    paths.update(unquote(urlsplit(entry["image"]).path).removeprefix("../") for entry in entries.values())
    paths.add("artwork/universe-background.jpg")
    missing = sorted(path for path in paths if not (project / path).is_file() or not (project / path).stat().st_size)
    if missing:
        raise SystemExit("Artwork files missing or empty:\n" + "\n".join(missing))
    print(f"Verified {len(paths)} bundled artwork and background files.")


if __name__ == "__main__":
    main()
