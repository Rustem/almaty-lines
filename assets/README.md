# Assets

| Folder | Holds | Shipped to players |
|---|---|---|
| `reference/` | Photos of real places, one folder per place. For looking at only. | No |
| `assets/` | Editable originals: Blender files, layered images, uncompressed audio. | No |
| `public/assets/models/` | Finished models (`.glb`) | Yes |
| `public/assets/textures/` | Finished textures (`.webp`, `.ktx2`) | Yes |
| `public/assets/audio/` | Finished sound | Yes |
| `data/facts/` | Hand-checked facts about Almaty, each with its source | No |
| `data/raw/` | Downloaded map and elevation data. Not in git. | No |
| `public/data/` | Map data processed for the game. Generated, never edited by hand. | Yes |

Everything in `public/` ends up on the public website. Before adding a file there, record its source and
licence in `docs/REFERENCES.md`. Name files by place or object, in lower case: `kbtu.glb`, `tram-ktm5.glb`.
Load them with a path relative to the page (`assets/models/kbtu.glb`), so the build works in any folder.
