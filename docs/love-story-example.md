# Love Story exploration example

Public example knowledge lives in `case-study.js`, outside `SEED`, saved stars and personal links. The default song is **Love Story — Taylor Swift · 2008 · Original recording**. No song lyrics or invented visitor notes are bundled with this example.

## Identities and evidence

| Role | Existing or new catalogue ID | Evidence |
| --- | --- | --- |
| Song | `sox13` (reused) | [Official recording credits](https://www.youtube.com/watch?v=aZ1hziFhj1o), [original album release](https://www.youtube.com/watch?v=xjFj0xWCALc), [MIX recording report](https://www.mixonline.com/recording/taylor-swift-love-story) |
| Taylor Swift | `pex0` (reused) | Official recording and album credits above |
| Nathan Chapman | `p-nathan-chapman` | Official recording credits and MIX report above |
| Fearless | `album-fearless-2008` | Original album release above |
| Letters to Juliet | `letters-to-juliet-2010` | [Distributor pressbook](https://pad.mymovies.it/filmclub/2010/01/014/MyMovies.pdf), [IMDb song credits](https://www.imdb.com/title/tt0892318/soundtrack/) |
| Romeo and Juliet | `bk-romeo` (reused; displayed as Play) | [Folger Shakespeare Library](https://www.folger.edu/explore/shakespeares-works/romeo-and-juliet/) |
| William Shakespeare | `p-william-shakespeare` | Folger above |

[Billboard's contemporary review, October 11, 2008, p. 50](https://www.worldradiohistory.com/Archive-All-Music/Billboard/00s/2008/BB-2008-10-11.pdf#page=50) describes the song's reimagining of Romeo and Juliet. The film pressbook describes the letters-to-Juliet tradition in Verona and lists Love Story among its song credits. This is a cultural connection to the play, not a direct adaptation. Taylor Swift is the song's sole songwriter; Nathan Chapman and Taylor Swift produced its original recording. The 2021 rerecording is a different recording.

Each of the eight edges stores a stable ID, source and target IDs, relation type, forward and reverse explanation, verification status and source links. The eighth edge, Fearless → Taylor Swift (Album by), enables the album/artist path with separate album evidence.

## Behaviour and storage

- The introduction temporarily shows Love Story on the map. Outside the tour, a saved star or a local Love Story note keeps it accessible.
- When it is shown, the homepage offers a public example star without adding it to the visitor's saved stars. Map counts include the visible example; Archive counts only saved stars.
- The song's first Explore cards are Letters to Juliet, Romeo and Juliet and Taylor Swift. Nathan Chapman and Fearless remain in More connections. Every card has Open and Explore, including saved targets. Sources are read on the star's own page, under Explore connections, and not on the cards in Explore.
- Browsing any known work's detail or Explore page no longer requires saving it. Ordinary recommendations still use the existing unified engine; the seven example identities use their cited public graph. Opening Explore does not record positive taste feedback.
- Unsaved notes are private local drafts under `Store.s.drafts`. During the introduction, **Save & finish** commits the selected song’s note. Outside the tour, typing creates a draft. In both cases, browsing adds no notes, favorites or personal links. Draft notes use the existing local note-analysis rules, independently of saving. Adding explicitly carries the draft into the saved journal. Adding an already saved star never resets it.
- Example music keeps a generated title cover instead of querying for a potentially different recording's sleeve. Cited example facts are not automatically replaced by online lookups. Existing user photos, corrections, custom metadata and manual links are retained.
- An existing saved custom identity for the same work is reused through `CaseStudy.id(role)`. Different singers, years and Taylor's Version are not matched to the original example.
- Navigation paths are stored in browser history, separately from journals. Returning restores scroll positions, information folding, connection lists and source/more disclosure states within the session.
- The cat and its timings, movement, docking and disabled state are unchanged. No new onboarding overlay is installed.

## Tutorial integration

Use `CaseStudy.id('song')` to resolve the song (including an existing custom saved ID). The default catalogue routes are `#near-sox13`, `#star-sox13` and `#explore-sox13`.

Stable targets: `#map` for dragging, `.case-start [data-case-node="song"]` for selecting the example, `.page[data-case-node="song"]` for the song detail, and its `a[href="#explore-sox13"]` (use the resolved ID if different). The note is `.page[data-case-node="song"] #note`, within `[data-tutorial="note"]`. The tutorial can navigate to the real detail and focus this field without saving the work. No reflection is prefilled.

## Validation

Run `node --test tests/*.test.mjs` and `python3 verify_artwork.py`. Case tests cover identities, credits, all requested paths and reverse edges, read-only browsing, preservation of existing custom journals/photos/links, recording disambiguation, draft persistence and explicit-save transfer, and source/cover safeguards. The loopback server allowlist includes the new public module.

Browser checks: home selection; all five exploration paths; sources; Show less/Show more; breadcrumb and Close/back; returning to expanded More connections; unsaved notes across navigation/reload; explicit saving and Undo; existing-star notes/connections; 390-pixel mobile and desktop layouts; keyboard navigation. All additions stay on the feature branch until PR review and merge.
