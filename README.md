# ~/joao · portfolio

Personal site of **João Victor Quintanilha**: software engineer building AI systems that turn raw signals (AR-glasses captures, sperm whale clicks, sensor streams) into software people use.

**Live:** https://fifth-island.github.io/fifth-island-portfolio/

## The dive

The site is a dive into the sea. Press *Drop the hydrophone* and a boat appears, a coda comes back, and a sperm whale shows under the hull. Scrolling follows the whale down a reef. Depth is time: today at the surface, Goiânia in 2014 on the seafloor at 2,000 m. Each chapter is a clay landmark on a rock shelf, with its numbers on dive-log cards beside it.

| Depth | Stop | What stands there |
|---|---|---|
| 0 m | Hello | A research boat, a buoy, an island on the horizon |
| 35 m | Dimenso | An underwater lab, a diver in smart glasses, and the capture-to-record diagram |
| 120 m | DCCE (DCASE 2026) | A hydrophone line, two more whales, and a coda player that makes the whale click |
| 280 m | Tesla | A row of units that light up one by one as you read |
| 450 m | DLR | A capsule under parachutes, a satellite sweeping a search beam |
| 700 m | Tufts | A brick hall and Jumbo in a graduation cap |
| 900 m | Projects | A shoal of glowing creatures, one per project, and a filterable grid; each card opens a sheet with pictures, write-up, numbers and links |
| 1,200 m | First jobs | The wreck of a Bremen cog |
| 1,600 m | Plastisseiro | Plastic bags drifting into a foam machine |
| 2,000 m | Goiânia, then contact | A design desk with the only warm lamp, and a mailbox lit by an anglerfish |

The header has a *Hydrophone* console: press <kbd>/</kbd> and try `help`, `ls`, `dive tesla` or `coda 5R1`. Sound can be switched off.

On phones the sea sits in its own frame at the top and the story scrolls in a sheet below it. Projects become one row to swipe through, and tapping the sea makes the whale click.

## Stack

Plain HTML, CSS and ES-module JavaScript. No build step: GitHub Pages serves the files as they are (`.nojekyll` tells it not to run them through Jekyll). The sea is [three.js](https://threejs.org), and every model is made in code from a small kit of clay shapes, so there are no model or texture files.

```
index.html     the text of every stop
styles.css     all styling (tokens and typefaces at the top)
js/data.js     ← projects and stack
js/dive.js     the list of stops: depth, year, camera
js/main.js     launch, scroll, gauge, diagram, coda player, project grid, console
js/scene.js    sea, light, camera, animation
js/models.js   the whale, the boat and each landmark
js/kit.js      clay material and shape helpers
js/audio.js    synthesised clicks
vendor/        three.js 0.170 (MIT), loaded through an import map
```

To add a project, edit `js/data.js` only: it gets a card, a sheet and a creature in the shoal. To add a stop, add a section to `index.html`, an entry to `js/dive.js`, and a landmark in `js/models.js`. `js/data.js` also still holds the career log, honors and FORM lab data from the previous version of the site; the dive does not read them yet.

Type: Londrina Solid for display (drawn by Marcelo Magalhães from street lettering in São Paulo), Atkinson Hyperlegible for reading and labels, and Doto, a dot matrix, for the depth gauge.

Run locally with any static server, e.g. `python3 -m http.server` and open http://localhost:8000.

## Credits

The idea of a portfolio as a clay world you scroll through comes from [Jonathan Tsen's island](https://portfolio-website.jonathantsen.workers.dev/). No code or art was taken from it.
