"""Check the local artwork dependencies before publishing My Universe."""

import json
import re
from pathlib import Path
from urllib.parse import unquote, urlsplit


def main():
    project = Path(__file__).resolve().parent
    catalog_script = (project / "artwork/catalog.js").read_text(encoding="utf-8")
    catalog = json.loads(catalog_script.split("window.UNIVERSE_ARTWORK =", 1)[1].strip().removesuffix(";"))
    style = (project / "style.css").read_text(encoding="utf-8")
    urls = [entry["image"] for entry in catalog.values()]
    urls.extend(re.findall(r"""url\(['"]?(artwork/[^'")]+)['"]?\)""", style))
    paths = {unquote(urlsplit(url).path) for url in urls}
    missing = sorted(path for path in paths if not (project / path).is_file() or not (project / path).stat().st_size)
    if missing:
        raise SystemExit("Artwork files missing or empty:\n" + "\n".join(missing))
    print(f"Verified {len(paths)} bundled artwork and background files.")


if __name__ == "__main__":
    main()
