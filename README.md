# Cosmelody

Cosmelody was called my universe until 17 December 2026. On 18 December 2026 the repository and the web address were renamed to Cosmelody. What browsers store keeps the old name, so saved stars and notes go on working. My Universe is now only the name of the page with the map.

[Cosmelody on GitHub Pages](https://zy2804-oss.github.io/Cosmelody/)

![Home](docs/home.jpg)

Explore music, films, books, people, games and personal memories on a star map.

## OpenAI production access

GitHub Pages serves the frontend from `zy2804-oss/Cosmelody`. The [Sites API](https://my-universe-api-zy2804.kx2230.chatgpt.site) calls the OpenAI Responses API with `gpt-5.4-nano`. Visitors use the owner's API project and do not enter their own keys.

| Setting | Value |
| --- | --- |
| Key name in the OpenAI dashboard | `Universe-codex` |
| Server secret | `OPENAI_API_KEY` |
| Key lifetime | 30 days from 2026-12-15, expiring around 2027-01-14 |
| Allowed browser origin | `https://zy2804-oss.github.io` |
| Shared usage counters | D1 binding `DB` |
| Monthly limit | 1,000 model attempts per UTC month, including failures |

**Key rotation.** Before expiry, create a replacement key in the owner's OpenAI project. Update the Sites secret `OPENAI_API_KEY`, redeploy the backend, and test both routes. Revoke the previous key once the replacement works. Never put a key value in the browser, repository or logs.

The Worker allows eight requests per client and 90 total per minute. It accepts up to 4 KiB of JSON, times out after 14 seconds and caches successful results in memory for 30 minutes. The monthly cap limits attempts. Actual charges depend on token usage.

## Love Story example

[The public Love Story example](docs/love-story-example.md) connects the original 2008 recording with Letters to Juliet, Romeo and Juliet, its creators and Fearless. Open and Explore work without saving each star. Personal notes can stay as local drafts until the visitor chooses to add the work. The example uses cited, directional relations and does not become a personal collection automatically.

## Explore and Connect

- **Explore also leaves the shelf.** `Facts.around` in `facts.js` finds the people behind a star on Wikidata, then what else they made, and what the work is based on or was adapted into. Each card gives the fact as its reason. If someone did two different jobs, it says so: “Barry Jenkins produced Aftersun, and directed this one.” This needs no key and no AI.
- **A star added from Explore** gets its facts by itself.
- **Explore** calls `POST /api/explore` for one public work. The model selects from a fixed public catalogue. The browser ranks and deduplicates the results for the three existing slots.
- **Connect** calls `POST /api/connections` for two public works. Cycle through three suggestions using the hint beside the reason field. Clear keeps your own words. Only Save connection writes a link.

These requests contain only public titles, creators, years and types. Notes, photos, personal links and browsing history stay on the device. AI suggestions are interpretations or reflection prompts. Local features remain available when the API is unavailable.

The browser stores up to 256 feedback events under `my-universe-patterns-1`. Initial weights are 35% relevance, 30% personal preference, 15% community preference, 10% timeliness and 10% discovery. Unknown signals use `?` and their weights are redistributed. No community data is collected.

## How a recommendation is made

Explore and the Personal DJ use the same two steps and the same knowledge of the visitor's taste.

1. **Find candidates.** What a checked relation leads to (`Mind.ways`, `Facts.around`), what the AI suggests, and works that nothing leads to yet but that share an idea with the visitor's notes or with a song's lyrics (`Signals.candidates`).
2. **Weigh them** (`ranking.js`). `Score = 0.35 R + 0.30 P + 0.15 C + 0.10 T + 0.10 D`.

| Part | Made of | Where |
| --- | --- | --- |
| R, relevance | relation 0.50, genre 0.20, lyrics 0.30 | `Ranking.within.relevance` |
| P, personal | notes 0.35, links 0.30, stars kept 0.20, taken or refused 0.15 | `Ranking.within.personal` |
| C, community | Always unknown. There is no data about other users, and none is made up | |
| T, D | year, and how new it is to this visitor | `ranking.js` |

- **Unknown is not zero.** A missing part is left out and the others share its weight. A part that was worked out as 0 counts as 0. The pattern shows it as `?`, such as `11?`. A digit is 1 from 0.65 for R and from 0.60 for P and C.
- **Notes** are read in the browser only (`signals.js`). Each note counts once per idea, however often it repeats a word. The same idea in several notes adds up. A note weighs half after 90 days. Loving, hating, remembering and only mentioning something are four different things. A note that is changed or deleted leaves nothing behind. The notes, stars and links that the demo opens with are never counted as anyone's taste.
- **Lyrics** are read only where the words are free to use: poems and songs printed before 1929, in `lyrics.js`, each with its source. For any other song the lyrics part stays unknown, and nothing is guessed from the title. To add words, call `Lyrics.put` with a source and a licence.
- **Three stars.** The first is the best relation that can be checked. The second fits the visitor. The third is drawn by chance from the best eight that are good enough. The draw uses a seed made of the star, the day and the number of refreshes, so it can be repeated.
- **Not for me is final**, also when another catalogue lists the same work under another number.
- A shared theme is shown as a reason. It is never stored as a Fact.

Every number is a first guess and can be changed in `Signals.CONFIG` and `Ranking`.

## Run locally

Use Node.js 22 or newer. Run `node backend/local.mjs` from the repository root and open [Cosmelody](http://127.0.0.1:8793/). The server serves only the app, artwork and API routes. No installation or build is required.

On macOS, double-click **Start Cosmelody.command**. Enter an OpenAI key at the hidden prompt for that session or press Return for local mode. Stop the server with Control-C.

For an unattended start, set `OPENAI_API_KEY` in the server environment or an untracked, owner-only `.env` based on `.env.example`. Use `OPENAI_MODEL` to select a different model. Local usage counters reset on restart.

Run `node --test tests/*.test.mjs` for automated checks with mocked external services and `python3 verify_artwork.py` to check the artwork.

## Category focus

Open [Films & TV](http://127.0.0.1:8793/#cat-screen) and select Chungking Express. Hover over a different star to preview its connections. Move away to restore the selection. Click or tap a star twice to select it and then open its journal. Close the journal to resume exploring. Click empty space to clear the selection or choose the active category again to return to the full map.

The map and visual settings live in `sky.js`. Navigation, category controls and selection live in `script.js`.

## Personal Stars and Collections

What differs is who makes it. Neither turns into the other.

| | Personal Stars | Collections |
| --- | --- | --- |
| Made by | The user | The system, as a curator |
| What it is | A star on the map, and one of the six categories | A group of stars, on the Collections page. Not a star |
| How | Add New Star, then **Make a personal star** (the other choice there is **Find New Star**, for works and people) | A shared clue is found |
| Needs | Only a name | At least five different stars that share the clue |
| The user's part | Writes it, like a journal entry | Renames it, removes or adds a star, or hides it |
| Confirm means | Add to my universe | Save my changes |

**A personal star** is anything from the user's own life, such as a place or a feeling. It has no types to choose from. Nothing is looked up for it. It opens, links and explores like any other star. It is never sent to the OpenAI API: its suggestions come from the visitor's own notes and the facts in the app.

![Making a personal star](docs/personal-star.jpg)

**A collection**

1. The user keeps works and writes notes.
2. The system looks for a clue that returns: a place, a time, a mood, a scene, a sound, or a part of the user's own life.
3. When at least five different stars share it, a collection appears. Each star shows why it belongs: the user's own words, or a fact.
4. The user can rename it, and remove or add stars. These are only tried out until **Confirm changes** is pressed. Leaving without it offers to save them.
5. A collection that was corrected by hand stays, even when fewer than five stars are left in it. 
6. Hide collection hides it and nothing else. Undo is offered at once, and Hidden collections on the same page keeps every one that was hidden, with Restore beside it, also after the page is loaded again. A name and stars that were changed by hand come back as they were. A star that was deleted in the meantime does not.

![A collection](docs/collection.jpg)

People and works already have stars of their own, so they are never the subject of a collection. Five is the threshold because it keeps out coincidence, and because it makes the moment a surprise that only comes with time.

In the code, the category is `'Personal Stars'`, the kind is `'Personal star'`, and the address is `#cat-personal-stars`. Stars saved under the earlier name `'Themes'` are renamed when the page opens (`store.js`). Confirmed changes to a collection are kept in `edits` as `{title, drop, add}`.

## Where the facts come from

There are three kinds of links. **Fact** can be checked. **My memory** was made by the user. **Suggested** is a guess, and AI may only ever make this kind.

| Category | Facts | Search and pictures |
| --- | --- | --- |
| Music | Apple Music: title, album, year, genre. MusicBrainz: writer, composer, arranger, producer, label. Albums: also Wikidata | Apple Music, then Spotify for albums, then Cover Art Archive |
| Films & TV (stored as `Screen`) | Wikidata: director, writer, cast, camera, score, studio | Wikipedia, and the 13,026 films in `films.js` |
| Games | Wikidata: developer, publisher, platforms, series | Wikipedia |
| Books | Wikidata: original title, adaptations. Open Library: first year and editions | Open Library |
| People | Wikidata: one identity for one person | Musicians: Spotify, then Wikipedia. Others: Wikipedia |
| Personal Stars | Nothing. They are the user's own | The user's photo |

- **Only a certain match counts.** The director, author or developer has to agree. If not, the star gets no facts rather than wrong ones.
- **The source is shown** under the details, with a link. When Wikidata gives a detail without a source of its own, the page says so.
- **What the user typed is never replaced.**
- **One person is one star.** Adding Wang Fei when Faye Wong is kept asks whether they are the same person.
- **A book has editions.** The user can choose the one they read, with its own cover.
- **Music asks the right shop.** Apple Music in the United States lists 孫燕姿 as Yanzi Sun, with fewer songs. `music.js` therefore asks the Taiwan shop for Chinese titles and the Japan shop for Japanese ones, then the others. The title and the singer have to agree, and the cover is the one of the first album, not of a best-of.
- **Apple Music's search needs no key** and allows about 20 questions a minute. Answers are kept, and after a refusal the app waits a minute.
- **Spotify's own search needs a key and a Premium account.** Without it the app can only open a Spotify page whose number Wikidata knows, which covers most known artists. Every song still links to both services.
- **紅豆 and 红豆 are one title.** `han.js` folds the two scripts for comparing only.
- **Spotify is for showing and opening only.** Its developer policy does not allow its content to be given to an AI model, so a star added from a Spotify link is never sent to the API.

All of these answer the page directly and need no key (`facts.js`, and `Search` in `store.js`). TMDB, IGDB, Google Books, Spotify's own API and YouTube need keys, which must never be in this public repository. They would have to be added to `backend/`.

## The introduction

Choose **Let’s explore** to turn the map, select a star, open Explore and write a note. In the Love Story example, **Add my note** shows three songs in Explore. Choose **Open** on one of them, then find **My Notes** or use **Show me**. **Save & finish** saves the note locally. Skipping leaves the original note unchanged. Neither action adds the song or a connection.

**Help → Replay introduction** starts the walkthrough again. The browser stores completion or dismissal in `my-universe-introduction-1`, separately from the cat settings.

## The guide cat

A cat waits at the edge of the screen with only its ears and headphones showing. Rest the pointer on a control for half a second, or reach it with the Tab key, and the cat slides out and says in one sentence what the control does. Three seconds after the last interaction it goes back. It is not on the Personal DJ page, where the same cat is the DJ.

- Drag it to any of the four edges. With the keyboard, focus the cat and press Alt and an arrow key. While it waits it steps aside for small controls.
- On a phone, tap it. Each tap explains the next thing on the page. Buttons still need only one tap.
- **Turn off guide** says goodbye and stays off. **Help → Show cat guide** brings it back.
- It only reads the page. It stores whether the welcome was seen, whether it is off, and where it is docked, under `my-universe-guide-1`.

The words for each control are the `TIPS` list at the top of `guide.js`. When a control is added or renamed, add or change its line there. The picture is `artwork/guide-tabby.png`.

## Files

```
index.html            the page
style.css             how it looks
script.js             the pages and what happens on them
names.js              what every category, kind, detail and genre is called on the page
data.js               the first works, how they relate, and the wording
artwork/              pictures
  catalog.js          which picture each first work uses, and where it came from
  dj-cat.webp         the DJ
  sky/                the backgrounds
library.js            a wider shelf of works, and the facts that connect them
films.js              13,026 films with posters, loaded only when someone searches
store.js              what a visitor keeps (in their own browser), covers, online search
mind.js               reads notes, finds the people behind works, gives each suggestion its reason
signals.js            reads notes and lyrics, keeps the profile of interests, finds candidates by theme
lyrics.js             words of songs that are free to use, with their sources
music.js              covers, albums and links from Apple Music and Spotify
han.js                reads traditional and simplified Chinese as one, for comparing
case-study.js        the sourced Love Story graph and browsing without saving
tour.js, tour.css     the optional first visit and replay
guide.js, guide.css   the guide cat that explains controls
connections.js        edits confirmed links and displays optional suggestions
api-client.js         filters public fields and merges validated results with the local library
facts.js              looks up facts, keeps their source, and finds the editions of a book
patterns.js           remembers decisions on this device
ranking.js            scores candidates and picks three stars, each by its own rule
backend/              loopback host, Worker, model adapter, quotas and public catalogue
tests/                automated API, storage, privacy and ranking checks
clues.js              finds collections
sky.js                the sphere and its camera
motion.js             covers that travel between pages, text
effects.js            the small answers to a pointer, a key or a press
cat.js                the DJ cat's movement
docs/                 screenshots for this file
v1/                   the first version
verify_artwork.py     checks that the pictures are there
```

`index.html`, `style.css`, `script.js`, `data.js` and `artwork/` are where they were in the first version.

## Saved journals and publishing

The current version uses browser storage under `my-universe-demo-1`. The [previous version](v1/index.html) uses `my-universe-v1`. Open it in the original browser on the same origin to see earlier entries. Journals are stored separately. Clearing site data removes local notes.

The [live site](https://zy2804-oss.github.io/Cosmelody/) is published from this repository with GitHub Pages. Every push to `main` updates it within a minute or two. Work on your own branch to try something without changing the live site.

After editing a `.js` or `.css` file, raise the number after `?v=` in `index.html`, so browsers load the new file.

[CHANGELOG.md](CHANGELOG.md) records what changed and why.

## Content and services

The bundled film index in films.js is derived from [prust/wikipedia-movie-data](https://github.com/prust/wikipedia-movie-data), from Wikipedia under CC BY-SA. See artwork/catalog.js for cover credits. Online searches can contact iTunes, MusicBrainz, Open Library and Wikipedia. Personal DJ uses local rules in a regular browser and links to external players. The legacy note tools in Claude-enabled hosts are separate from the OpenAI routes above.
