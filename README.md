# My Universe

[Open the live website](https://zy2804-oss.github.io/My-Universe-Live/)

My Universe is a music journal that maps the connections between songs, art and personal memories. A film can lead to a song, a place or a story about the first time you heard it.

## Try it with Dream Lover

1. Open **Archive**, search for **Dream Lover** and open the record. Read the demo note about Faye Wong and *Chungking Express*.
2. Choose **View in My Universe** to locate the song on the map. Drag to rotate the sky and use the slider, wheel or pinch gesture to zoom.
3. Click a star to open its journal. The same live canvas follows the selected star into the page. Click the small map or press **Esc** to return. Reduced motion skips the transition.
4. Hold a star for about half a second or choose **Explore**. Inspect up to three suggestions and see why each one is connected. Only confirmed suggestions join your universe.

## What you can do

| View | Actions |
| --- | --- |
| My Universe | Filter stars by Music, Screen & games, Books, People, Sources or Themes. Selecting a category pauses rotation. Select My Universe to restore the full map. More connected stars glow more brightly. |
| Add a star | Search the bundled catalog, look up music through MusicBrainz or create a record manually. Check the match and add a memory. |
| Journal | Edit notes and keywords, link records, mark favorites or delete a star. Theme images can be uploaded and cropped to a square. |
| Archive | Browse the vertical gallery or use search and filters to find a record without navigating the canvas. |
| Collections | Review recurring themes from saved works and eligible notes. Choose which works belong together and save the collection as a theme. |
| Personal DJ | Open it from Archive, describe a moment and try one song at a time. Likes, skips and saved interests influence later suggestions. |

## Recommendations and privacy

The demo starts with seven songs and their related records. Catalog connections distinguish documented relationships from interpretations. Personal DJ ranks a curated set of songs using tags and interactions in this app. It has no access to your Spotify listening history. Selected records offer an optional Spotify player or external music links.

Your edits, notes, theme images and camera settings stay in this browser's local storage under `my-universe-v1`. The live site and a local preview have separate journals. Clearing site data removes your changes. Publishing the site shares the bundled demo entries. It does not transfer your browser's journal.

MusicBrainz searches, external music links and optional voice input may contact third-party services. The journal and bundled artwork work without an account or API key.

## Run locally

From the project directory, run the following command and open [the local preview](http://127.0.0.1:8000/).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

The app uses HTML, CSS and vanilla JavaScript. No build or package installation is required.

| File | Purpose |
| --- | --- |
| `index.html` | Navigation, forms, canvas and dialogs |
| `style.css` | Responsive layouts, typography and transitions |
| `script.js` | Particle rendering, camera movement, journal state and recommendations |
| `data.js` | Demo catalog, relationships and sources |
| `artwork/catalog.js` and `artwork/` | Local image references, covers, portraits and the static background |
| `verify_artwork.py` | Checks that referenced artwork exists and is nonempty |

## Publishing

Run `python3 verify_artwork.py` before publishing. Keep image paths and filename capitalization intact.

GitHub Pages serves the root of the [public deployment repository](https://github.com/zy2804-oss/My-Universe-Live) on its `main` branch. To publish a new version, copy `index.html`, `style.css`, `script.js`, `data.js` and the complete `artwork/` directory into that repository and push to `main`. Changes to the private source repository alone do not update the live site.
