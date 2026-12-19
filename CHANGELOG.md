# How Cosmelody changed

Newest first. Each entry says what changed and why.


## 18 December 2026: the repository is called Cosmelody

- **The repository is now `zy2804-oss/Cosmelody`**, and the live site moved to https://zy2804-oss.github.io/Cosmelody/. GitHub forwards the old repository address, but not the old site address.
- **The AI service works at the new address.** The page still accepts the old path, so nothing breaks while links are updated.
- **Saved stars and notes are kept.** What the browser stores keeps its old name, and the site is on the same origin, so nothing has to be added again.
- The macOS launcher is now **Start Cosmelody.command**.

## Introduction and guide cat, 18 December 2026

- Added a skippable, replayable walkthrough using the live sky, Explore and My Notes. Visitors choose a song and decide whether to save a note.
- Added a headphone-wearing tabby that peeks in from the edges, responds to pointer and keyboard input, and remembers its position and off setting.

## Cosmelody, and one name for one thing, 17 December 2026

- **The app is called Cosmelody**, at the top left and in the browser tab. Its name is drawn: the first o is a ball of stars joined by lines (`artwork/cosmelody-mark.svg` is the tab icon). My Universe stays as the name of the map, which belongs to the person who fills it.

- **The same idea has the same name on every page** (`names.js`). Films & TV is the category, Film and TV Series are the kinds, Drama is only a genre. The person who wrote the music is the Composer in the details and in Explore. Stars are connected, never linked. Hide collection, Hidden collections and Restore now belong together. What is stored has not changed.
- **The Love Story example is off the first page**, with its star. Its data and pages stay, and one setting brings it back.
- **Explore no longer lists Sources on its cards.** They opened below the edge of the window and looked as if nothing happened. They are still on the star's own page.

## Easier to read, easier to undo, 17 December 2026

- **The map no longer writes why stars are linked.** The words were drawn again in every frame and moved with the lines. Rest the pointer on a line or tap it, and the reason appears once, in one fixed place. Escape, dragging, zooming or leaving clears it.
- **Connections are read one by one**: name, who made it, what kind of link, and why. Facts, memories and suggestions differ in word, colour and line.
- **Let it go can be taken back.** It hides a collection, offers Undo, and keeps it under Hidden collections with Restore. Collections that were hidden before this version are there too.
- **Details without a value are not shown**, with their label and spacing. Edit Details and Look up again are always there. A lookup that reached nobody says so and can be tried again.
- **My Notes come first**, and the question under them changes without touching the note.
- **Explore says what rests on what**: category, relation, path and the reason. Nothing about the order of the stars changed.
- **One kind of motion for each kind of control** (`effects.js`), played once, and none with reduced motion.

## Love Story exploration example, 17 December 2026

- The original 2008 song leads to a film, a play, its creators and Fearless through sourced, directional relations.
- Open and Explore work without saving each node. More connections retains the producer and album, and saved targets remain browsable.
- Personal notes can be local drafts without a favorite. Explicitly adding a work transfers the draft; adding it twice preserves the existing journal.
- Breadcrumbs and returning restore the exploration context. Browsing no longer records positive preference feedback.
- The public example stays separate from personal stars, photos and links. Existing custom identities are reused; original recording metadata is protected from stale automatic lookups.
- The guide cat, its timings and movement are unchanged.

## Recommendation engine, 17 December 2026

- **Works that nothing led to before can be found**, when they share an idea with the user's notes or with a song's lyrics.
- **Notes build a profile of interests** over time. It tells loving, hating, remembering and mentioning apart, in English and Chinese.
- **Lyrics** of 12 songs that are free to use are read for their themes, as a first sample.
- **R and P have parts**, and a missing part is left out instead of counted as zero.
- **The third star is a surprise** that can be repeated, and Refresh draws again.
- **The Personal DJ uses the same scoring and the same taste as Explore.** It no longer takes “I hate rain” as a wish for rain.
- **The demo's own notes, stars and links no longer count as the visitor's taste.**
- 12 songs and Romeo and Juliet were added to the shelf.

## Music from Apple Music and Spotify, 17 December 2026

- **Chinese, Japanese and Korean songs get their covers.** The app only asked Apple Music in the United States, where 孫燕姿 is Yanzi Sun and many songs are missing. It now asks the shop that fits the title (`music.js`).
- **The cover is the one of the album a song first came out on**, not of a later best-of.
- **Title and singer both have to agree.** Before, two Chinese titles of the same length counted as the same.
- **Covers appear while searching**, as soon as Apple Music answers, without waiting for the other catalogues.
- **Musicians look the way they do on Spotify.**
- **Every song links to Apple Music and Spotify.**
- **Album, year and genre come from Apple Music**, for songs already in the app as well. MusicBrainz still says who wrote and produced it.
- **Explore from a singer** shows the songs people play most.

## Facts with a source, 16 December 2026

- **Every category is looked up now, not only songs.** Films, series, games, albums, books and people get their facts from Wikidata. Songs also get their arranger, label and whether they are a cover, from MusicBrainz. Before, Look up again did nothing for anything but a song.
- **Facts name their source**, and an uncertain match gives no facts.
- **One person is one star.** The same person under another spelling is noticed, and the user decides.
- **Songs in Chinese, Japanese and Korean find their credits.** Apple says Faye Wong where MusicBrainz says 王菲, and 红豆 is also written 紅豆. The singer is now looked up by every name they have.
- **Portraits in search results.** People in the app's own shelf now get a picture while searching, not only after they are opened. BIGBANG no longer shows the Norwegian band of the same name.
- **My edition**: the user can choose the edition of a book they read, with its cover.
- **Director and writer are separate** when they are different people. The app used to say that every director also wrote the film.
- **Explore finds works that were not in the app before.** It follows the director, writer, producer, lyricist, composer or developer to what else they made, and a book to its film. A song with no other credits leads to more by its singer.
- **A star added from Explore gets its facts by itself.**
- **“This one too” is only said of the same job.** If someone wrote the book but produced the film, the card says both.
- **Stars added from a Spotify link are no longer sent to the AI**, because Spotify's policy does not allow it.

## The guide cat, 16 December 2026

- A cat at the edge of the screen explains one control at a time, so a new visitor can start without a tutorial. It can be dragged to any edge, closed, or turned off. **Help** in the header brings it back.
- It works with a mouse, a keyboard and touch, and follows the reduced motion setting.
- Nothing else on the site changed: the guide is in its own files, `guide.js` and `guide.css`.
- The scrambled letters in the menu settle in 0.2 seconds instead of 0.46 (`motion.js`).

## Personal Stars, 15 December 2026

- **Themes are now Personal Stars.** "Theme" was read as a way to add new categories. A personal star is anything from the user's own life. It has no types: one name is enough. It stays one of the six categories. Stars saved as Themes are kept and renamed.
- **Add New Star has two ways in**: Find New Star, for works and people, and Make a personal star. Before, a personal star could only be reached by searching for something that was not there. The Personal Stars page leads there too.
- **A collection stays a collection.** "Confirm as a Theme" is gone, and no star is made from it. **Confirm changes** now saves a new name and the stars removed or added. Until then nothing is saved: Undo changes brings back the last version, and leaving offers to save.
- The Collections page has one list, "Found for you", in place of Potential and Confirmed. Stars made from a collection earlier stay on the map as personal stars, and the collection itself is back on this page.

## Manual connections

- Open a star and choose **Connect a star** to link another saved item. Choose **My memory** or **Fact**. You can save immediately and add a reason later.
- Expand **Connections** on either star to edit or remove the link. Use **Undo** to revert the last change.

## Version 2, 15 December 2026

### One repository

- The code and the live site now share one repository, so every push to `main` updates the site. Before, the site was a separate copy that had to be updated by hand.
- Category pages keep the whole map in view. Choosing a star shows its connections, including stars from other categories.

### Collections, defined

- **A Collection is now a Theme that the system finds**, and the rules are written down in the README. It used to be any thread shared by three stars.
- It needs **five different stars**, up from three. Nothing is shown before that, so it stays a surprise. The "Forming" rows are gone.
- **No collection is named after a person** or a work. They have stars of their own. When three works lead to the same person, the site still asks "Who is it?", and the answer opens that person's star.
- Every star in a collection shows why it is there. The collection can be renamed, and stars removed or added, before it is confirmed.
- Confirming it makes a Theme star and links it to every work inside.
- New examples in the demo: Happiness (six stars) and On the Dance Floor (five). The 1990s has four, so one more work from those years brings it out.

### The home page, redrawn

The last home page looked like a property map: white pins with labels, routes over a globe, two large totals, and a bar of controls.

- **The lines answer the pointer again.** The first version had curves that bent away from the cursor; they were lost in the rebuild. They are back, and now give way slightly, like strings. Only the nearest line and the nearest star answer, so the sky stays calm. Touching one shows why the two works are linked, so the legend is gone.
- **Pins became nebulae.** Each star has its own shape, takes its colour from its cover, and grows as more is written about it.
- **A memory looks different from a fact.** A fact is one thin line. A memory is one brighter line with a light moving along it.
- The dust now gathers round the stars and along the links, instead of filling a globe. Lines pass through the sphere instead of over its surface.
- The two large totals are small again, names are quieter, the zoom bar is gone (scroll to zoom), and Recenter shows only after the sky has been moved.
- On a star page, linked stars step out from behind the cover, so every connection can be read.

### The DJ and adding a star

- **The DJ cat leads back.** While a song plays, pressing the cat returns to an empty "What's your mood?". The hint "Back to a new mood" shows when a song starts, then on hover, and stays visible on touch screens. Before, there was no clear way to start again, and the text beside the cat blocked part of it from being pressed.
- A new mood no longer brings back the song that just played.
- **"Add a star" is now "Add New Star"**, with the same settling letters as the main menu. The letters also settle when the button turns into "Close".
- The DJ page fits shorter laptop screens.

### Finding and adding works

- Typing a word now brings up many matches, sorted by category. Before, nothing appeared unless the title was already known.
- A work can be added by hand as a song, album, film, series, book, person, game or theme. Before, a film that was not found could only become a theme.
- Covers and posters are looked up, so nobody has to find a picture.
- Songs have a **Language** field and a first release year.

### Reasons for every suggestion

- Suggestions come from the visitor's own notes and from facts about the work: lyricist, producer, original song, group member.
- Each one says why. Suggestions without a reason were removed.
- When three kept works lead to the same person, the site asks "Who is it?". The example is Taylor Swift's songs and Jack Antonoff.
- "Next three" is now **Refresh**. Keywords can be refreshed too.
- New examples: Anti-Hero, Out of the Woods, and BIGBANG's Sunset Glow, which leads to Taeyang's Eyes, Nose, Lips.

### A new look

- **Home** is meant to feel vast, quiet, mysterious and simple. An earlier draft with a green background and green categories was dizzying, so the sky is now mostly dark, with the aurora at the edges.
- The network of connections stayed the centre of the home page, on a sphere that can be turned.
- One typeface everywhere.
- **Star page** puts the note first, large and without a box, so it invites writing.
- "Look later" is now "Later". The idea of "steps" between stars was dropped.
- **Archive** shows every cover as a square and reacts to scrolling speed.
- **Personal DJ** has its own page, with the cat, one song at a time, and the reason beside it.
- Covers travel from page to page, so moving around feels like one place.

### Files

- `index.html`, `style.css`, `script.js`, `data.js` and `artwork/` keep their places and were rewritten where needed.
- The existing pictures are reused. Two covers have a new square crop.
- New: `library.js`, `films.js`, `store.js`, `mind.js`, `sky.js`, `motion.js`, `cat.js`, `artwork/sky/`, `docs/`.
- The first version moved to `v1/` unchanged apart from its picture paths. Stars saved there stay there; they are not carried into version 2.

## Version 1, 14 December 2026

![First version](docs/first-version.jpg)

The first public version: a rotating sphere of artwork stars, Collections, Archive, and continuous transitions from a star to its page. [Open it](https://zy2804-oss.github.io/Cosmelody/v1/).
