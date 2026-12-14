# My Universe

Discover art. Experience life. Grow your universe.

A standalone, buildless HTML/CSS/JavaScript course project. Native Canvas implements a perspective-projected 3D personal art graph with animated particle stars. No frameworks, libraries, fonts, API keys, or package installation are required.

## Run locally

From this folder:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000. Leave the terminal running; Ctrl+C stops it. If port 8000 is occupied, use another port. The files also work when opening index.html directly in a modern browser, but localhost is recommended for consistent browser storage and voice permissions.

## Explore

- Drag empty space to rotate in 3D. Wheel/pinch to zoom; use the +/− controls as an alternative. Recenter restores the initial camera. Pause stops particle drift; reduced-motion preferences start paused.
- Click a particle star to focus on it. Archive provides a searchable, keyboard-accessible alternative to selecting on the canvas.
- Edit notes and press Save memory. Experience status and favorite are separate controls.
- Click a star for its introduction and personal notes. Hold a star for 550 ms without dragging to reveal up to three unsaved related works or keywords. Open a candidate to inspect its relationship before adding it. Explore in the detail panel offers the same action for keyboard users. Delete star removes the star and its attached edges; Undo is available for eight seconds. Surviving stars keep their notes and positions.
- Follow Chungking Express → Soundtrack → Dream Lover → Original version → Dreams, or Norwegian Wood (book) → Music reference → Norwegian Wood (song).
- Add a star supports songs, albums, films, books, and creators. Matching title/type/creator reuses an existing catalog entry.
- Personal DJ matches text against curated atmosphere tags, weights liked tags and saved-universe interests, reduces recently recommended/skipped songs, and boosts unfamiliar songs when Wander further is selected. Type a mood and press the star button or the DJ console play button. The crossfader switches the unfamiliar-music preference at its midpoint. The heart button opens saved songs. The vinyl platters and meters are visual animations, not audio playback controls.
- Like personalizes future matches; Skip replaces the track; Save song keeps it in Saved songs; Add to universe creates a permanent star. Spotify links open external search, not an embedded player.
- Speak uses the browser's Web Speech API when available. Grant microphone access only if you want voice input. Text always works. Recognition may rely on the browser vendor's service; language follows browser settings.

## Files and programming concepts

- `index.html`: semantic page structure, navigation, forms, native dialog, canvas, live status.
- `style.css`: responsive editorial layout, blue-green atmosphere, SVG grain, reduced motion.
- `data.js`: separate public catalog (19 works) and typed cultural relationships, with source URLs.
- `script.js`: arrays/objects for state; functions, loops, conditionals, event listeners, DOM updates, localStorage; native world coordinates, camera yaw/pitch, perspective projection, depth sorting, curved edges, particle animation, pointer interactions, and requestAnimationFrame.

## Persistence and assumptions

Personal stars, custom works, activated keyword nodes, edges, memories, favorites, experience status, DJ likes, saved tracks, recent recommendation/skip history, discovery preference, and camera orientation are stored under `my-universe-v1` in localStorage. Public catalog content stays in data.js. Seven visible color families are Music (songs and albums), Film, Books, People, Cities, Genres, and Themes/atmospheres. New keyword paths are labeled interpretive; documented artwork relationships retain source links. Existing connection stars remain compatible and display in the theme color. Storage is browser- and origin-specific: localhost and 127.0.0.1, different ports, or a deployed site have separate universes. There is no account, server database, sync, analytics, or remote upload of your notes. Private browsing/storage restrictions can prevent persistence; the app reports storage failures.

Older versions seeded eight illustrative stars. Fresh browser storage now starts with the seven demo songs and their contextual stars. DJ recommendations are transparent, curated rule-based matches, not generative AI. They use interaction history rather than actual playback history, because external playback cannot be observed. Newly created works have no automatically generated cultural relationships; curated relationships are finite. Documented links include reading sources; subjective thematic and atmospheric links are labeled interpretive. The reference informed the spacious typography, subtle gradient and patient motion: https://styles.refero.design/style/3e52dd36-6ab1-48c6-bc40-47ef6d33abc2.

## GitHub Pages

Publish the complete My-Universe folder, including `artwork/` and its catalog. In repository Settings → Pages, choose the branch and root folder that contain index.html. All asset references are relative, so project-subpath hosting works. If publishing the parent MSTU5003 repository root, this app will be at `/My-Universe/`. No build step or secrets are needed. This implementation has not been published remotely.

## Artwork checks

Run `python3 verify_artwork.py` from this folder before sharing or publishing the site. The check lists missing or empty artwork files referenced by the catalog and stylesheet. The bundled covers load locally. Custom covers that use someone else’s URL can fall back to an illustration if the host stops serving the image.

The My Universe background is the static `artwork/universe-background.jpg` image, made with built-in ImageGen from the following prompt.

> Use case: stylized-concept. Asset type: static wide background artwork for a dark personal music archive and interactive star map, 16:9 landscape. Generate only the background texture. Broad gradients of atmospheric cool petrol teal and muted cyan enter from the far upper-right and far lower-left edges, quietly diffusing into a very dark almost-black center and dark remaining corners; generous clean black negative space across the entire middle for white interface labels. Grainy cinematic darkroom print, with fine uneven black stippling embedded in the colored areas, visible at 1:1 and denser at the transition to black, organic mottled gradation, rich deep blacks and understated blue-green tones. Make the texture tactile while leaving the center almost black, matte and subdued. No objects, celestial forms, bright dots, stars, lines, text, interface, frames or watermarks.

## Validation

Tested in the desktop app browser: archive selection, memory save, keyword activation, related-star addition, manual film creation, independent favorites/status, persistence after reload, contextual recommendations, DJ like/save/skip/add, orbit drag, zoom controls, and responsive desktop/mobile layouts. Browser error logs were checked. Voice recognition is implemented but live microphone recognition is not verified. True multitouch pinch requires validation on a physical touch device. The test browser retains a few example stars created during QA; a fresh browser origin loads the demo.

## Interaction update — December 11, 2026

Replaced automatic branching with deliberate long-press exploration. The DJ workspace now has only the context input, an animated electronic console, and requested music results; explanatory headings and matching prose were removed. Validated long-press candidate generation, single-choice activation, dismissal of other candidates, deletion/undo and reload persistence, and DJ console recommendations in the browser.

## Current handjournal prototype

The demo is loaded once per browser origin. Each star’s particle glow, core and flare scale with its number of distinct saved connections. Use Archive → Demo songs to find the seven journal entries. Existing artwork, notes and connections are retained. Legacy relationship stars are migrated to direct edges where the endpoints can be identified, and the original records are retained internally. Add a star searches the bundled catalog first (try 重庆森林 as a film), then previews the selected work and accepts an encounter and notes. For songs and albums there is an explicit MusicBrainz lookup, which searches by title and optional artist. Other work types use the bundled catalog or manual entry. Exact Spotify links and opt-in embedded players are available for selected records or when a direct Spotify song/album link is entered.

Archive is a vertically scrolling artwork grid with search and filters. Click a cover to open the artwork viewer, then choose Open record for the cover and journal page. The journal layout stacks on small screens. Select one of the six category labels to highlight its stars and pause rotation. My Universe restores the full view. Existing place and genre records appear under Themes. A personal connection can be created or removed from a saved work. Hold a star, or select Explore in its details, to see up to three catalog candidates at a time. A suggestion requires confirmation before it becomes a star.

Collections scans saved titles, catalog metadata and permitted encounter notes locally for recurring themes. At least two saved works must match a theme. A user can rename a draft, choose its members and save it as a linked theme star. This feature uses a small vocabulary rather than a model or a remote service. Personal DJ remains a one-song experimental view accessible from Archive. These are static files for local preview.
