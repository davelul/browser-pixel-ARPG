# Slimskogen

Isometrisk action-RPG i høyoppløst pixel art, laget med Three.js. Forsvar en lysning i skogen mot horder av slim.

Når GitHub Pages er slått på med GitHub Actions som kilde, publiseres `main` til https://davelul.github.io/browser-pixel-ARPG/.

## Styring

| | Mobil | PC |
| --- | --- | --- |
| Gå | Venstre tommel | WASD eller piltaster |
| Slå, hold inne for kombo | Sverdknappen | Venstre museknapp |
| Byks | Pilknappen | Mellomrom eller høyre museknapp |
| Virvelvind, Himmelfall, Månebue | Knappene rundt sverdet | Q, E, R |
| Sekk og utstyr | Sekken øverst | I eller Tab |

## Utvikling

```sh
npm install
npm run dev      # også tilgjengelig fra mobilen på samme nettverk
npm run build
```

Legg `?debug` til adressen for å få `window.dbg`, og `&hold` for å stoppe spilløkken og steppe selv med `dbg.frame(1/60)`.

## Slik henger det sammen

- `src/engine`: rendering. Scenen tegnes i lav oppløsning, og kameraet låses til hele piksler. Så kommer konturer, lysstråler gjennom skyggekartet, bloom og fargegradering før bildet skaleres opp.
- `src/world`: terreng, vann, trær og gress. Alt genereres i koden.
- `src/entities`: ridderen (posebasert animasjon med IK), slimene og kutting av mesh.
- `src/fx`: partikler, gørr, sverdspor og bakkeeffekter.
- `src/game`: kamp, bølger, loot og utstyr.
- `src/ui`, `src/audio.ts`: HUD, sekk, styring og syntetisert lyd.
