# Almaty Lines

A first-person 3D browser game set in the centre of Almaty. Walk the Golden Square, ride or drive the old
tram, trolleybus and bus, and take the gondola up Kok-Tobe.

```sh
npm install
npm run dev      # dev server with reload
npm run build    # static site in dist/, ready to upload to any static host
npm run preview  # serve dist/ locally
npm run format   # Prettier
```

Tests and screenshots need Python; the one-time setup is in [CLAUDE.md](CLAUDE.md).

| Where | What |
|---|---|
| `src/` | The game |
| `docs/` | Roadmap, architecture, data, sources, open-source projects to learn from |
| `reference/`, `assets/`, `data/`, `public/` | Photos, originals, facts and shipped files: see `assets/README.md` |
| `tools/` | Playtest, screenshots, promo video |
| `poc/` | The original prototype, unmodified |
