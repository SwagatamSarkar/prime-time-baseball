# Asset manifest

Every file that ships in `public/` (and so in the build) has a row here. Everything is own work: drawn or synthesised in code, or made from the game by `tools/make_art.cjs`. There are no third-party pictures, models, fonts or recordings.

| File | What it is | Made by | Used by |
|---|---|---|---|
| `public/icon.svg` | The logo and tab icon: a baseball on navy | Own work, drawn as SVG paths | `index.html`, the banner |
| `public/apple-touch-icon.png` | iPhone home-screen icon, 180 px, from `icon.svg` | `tools/make_art.cjs` | `index.html` |
| `public/og.jpg` | Link preview, 1280x640: a frame of the game with the title (`docs/banner.jpg` is the same at 2560x1280) | `tools/make_art.cjs` | `index.html` (Open Graph and Twitter tags) |

The pictures in `docs/screenshots/` are in the repo only and do not ship.
