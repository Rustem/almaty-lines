# Photo mode, and Then and now

Asked for by the owner on 23 December 2026. Sketches: `index.html` here. Photo mode first; "Then and now" reuses its camera,
frame and sharing. **Not to be built before the owner has seen the sketches.**

## Photo mode

- A camera button always on screen, P on desktop. One tap: controls and labels go, the world freezes. Look around, move a
  few metres but not through walls, zoom (two fingers), tilt. Leaving returns the player exactly to where they were.
- Along the bottom: time of day, weather, look (natural, old colour film, black and white). No more than a handful.
- Works on the street, in a tram, in the gondola, on Kok-Tobe, on a bicycle. Shutter with a small flash and click.
- Picture: at least 1080 px on the short side, in the shape the phone is held. Slim strip at the bottom, part of the image:
  place or street, year, "Almaty Lines", web address. Names from the one table, in the player's year and language. One tap
  leaves only the game's name. No interface, no debug text, no real brands.
- Afterwards Share (the phone's own sheet with the image attached) and Save (download where sharing is missing). The last 30
  photos stay in an album on the device, and the album says so.
- No stutter or reload. Share and Save need a real iPhone and a real Android phone: say what was not tested.

## Then and now

- Postcards are made inside the game, in an earlier year, with an old-postcard look. No real historical photographs, unless
  the owner gives one with the right to use it, recorded in `docs/REFERENCES.md`.
- A round: pick a postcard or take one nearby (old view and district name only); travel there; within about 150 m a faint
  copy lies over the view and grows clearer with position and direction; within a few metres, facing right and holding
  still, it locks: a chime, and a slow wipe between the years that a finger can drag; the postcard is stamped with the date;
  a before-and-after picture to share, both years side by side in the photo frame.

- Hints: after a minute offer the street name, after three a marker on the map. Hints still complete the card.
- **Spots.** Twelve to start, where the years look clearly different and which locals love. The owner chooses and orders them
  from candidate pairs (then and now, same viewpoint). A pair that looks almost the same is not worth a card. **First say
  honestly how different the years are; if they barely differ at most spots, the era work comes before this feature.**
- One data file for the cards: spot, direction, years, caption, hint. Behind the debug link the owner can stand anywhere and
  press "make a postcard here", which writes the entry.
- **Words.** Short, warm captions in Russian, Kazakh and English. Every historical fact is checked against a source and listed
  in `docs/REFERENCES.md`; no invented history. Room for a personal memory line by the owner or friends.
- **Album.** A page per district, empty outlines for cards not found, a count such as "5 of 12", a stamp for a finished
  district; progress in the save game.
- **Speed.** Load the other year only for the blocks in view and only when the player is close; smooth on a phone; measure it.
- **Tests** in `tools/playtest.py`: photo mode opens and closes from every kind of place and leaves the player unmoved; a saved
  image has the right size and the right name for each year; for every postcard, a player on the spot and facing right
  completes it, one 20 m away or facing wrong does not. The owner gets a link for the phone before a feature counts as done.

## Found while planning

- Only places that changed make a good postcard. TSUM, the Independence Monument and the mosque differ strongly between the
  years in the game; KBTU and Dostyk hardly do.
- The wipe slides between two still pictures, because phones cannot draw two cities at once.
