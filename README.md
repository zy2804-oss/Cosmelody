# My Universe

Explore music, films, books, people, games and personal memories on a star map.

## Run locally

From the repository root run `python3 -m http.server 8000 --bind 127.0.0.1`, then open [My Universe](http://127.0.0.1:8000/). No build step is required. Run `python3 verify_artwork.py` to check bundled images.

## Category focus

Open [Screen](http://127.0.0.1:8000/#cat-screen) and select Chungking Express. Hover over a different star to preview its connections. Move away to restore the selection. Click or tap a star twice to select it and then open its journal. Close the journal to resume exploring. Click empty space to clear the selection or choose the active category again to return to the full map.

The map and visual settings live in `sky.js`. Navigation, category controls and selection live in `script.js`.

## Saved journals and publishing

The current version uses browser storage under `my-universe-demo-1`. The [previous version](v1/index.html) uses `my-universe-v1`. Open it in the original browser on the same origin to see earlier entries. Journals are stored separately. Clearing site data removes local notes.

The [public site](https://zy2804-oss.github.io/My-Universe-Live/) is maintained in a [separate deployment repository](https://github.com/zy2804-oss/My-Universe-Live). To publish this version, include all root HTML, CSS and JavaScript files, artwork/ and v1/.

## Content and services

The bundled film index in films.js is derived from [prust/wikipedia-movie-data](https://github.com/prust/wikipedia-movie-data), from Wikipedia under CC BY-SA. See artwork/catalog.js for cover credits. Online searches can contact iTunes, MusicBrainz, Open Library and Wikipedia. Personal DJ uses local rules in a regular browser and links to external players. In Claude-enabled environments, note analysis and suggestions can use Claude.
