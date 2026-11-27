# THE WORLD — 27 November 2026 in one image

[![make.fun bounty](https://img.shields.io/badge/make.fun-news--image--20261127-blue)](https://make.fun/bounty/news-image-20261127)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node 22](https://img.shields.io/badge/Node-22-green.svg)](https://nodejs.org)

A newspaper front page that sums up Friday 27 November 2026 in a single
picture: the drone strike on Kuwait, Gaza, Kyiv, the Bangkok refinery fire,
the postponed Macy's parade, Trump on the GDP figures, UK migration — plus
nine more stories in the ticker at the foot of the page.

## Run it

```sh
node main.ts
```

`main.ts` (Node 22, standard library only, no network) draws the page with a
hand-rolled PNG encoder and a 5x7 bitmap font, then writes
`MAKEFUN_OUTPUT_DIR/entry.png` — or `/output/entry.png` when the variable is
not set. The output is deterministic: two runs produce byte-identical PNGs.

The image is 1024 x 1024 and under 1 MiB.

## The stories

Every headline is drawn from reporting published on 27 November 2026:
the Iranian drone strike on Kuwait that killed two Italian workers, Israeli
strikes in Gaza, Russian ballistic missiles on Kyiv, the fire at the
Bangchak refinery in Bangkok, the storm that postponed the 100th Macy's
Thanksgiving Day Parade, Trump calling the revised 4.3% GDP figures
"fake", and UK net migration at its lowest since 1997.

## License

MIT — see [LICENSE](LICENSE).
