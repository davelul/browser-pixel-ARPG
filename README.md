# Slimskogen

Isometrisk action-RPG i høyoppløst pixel art for én til fire spillere, laget med Three.js. Du starter i byen Lyktheim, velger oppdrag i porten, slår deg gjennom bølger av monstre og løser gåten til bossen på slutten. Alt av grafikk, lyd og musikk lages i koden.

Når GitHub Pages er slått på med GitHub Actions som kilde, publiseres `main` til https://davelul.github.io/browser-pixel-ARPG/.

## Styring

| | Mobil | PC | Håndkontroll |
| --- | --- | --- | --- |
| Gå | Venstre tommel | WASD eller piltaster | Venstre spak |
| Slå, hold inne for kombo | Den store knappen | Venstre museknapp | X eller LT |
| Byks | Pilknappen | Mellomrom eller høyre museknapp | A |
| Evner | Trykk, eller dra for å sikte | Q, E, R | RB, B, Y |
| Den store evnen | Knappen med ladering | F | RT |
| Drikk | Flasken | C | LB |
| Bruk, snakk, åpne | Knappen som dukker opp | G | Opp på krysset |
| Utstyr, meny | Øverst til høyre | I, Esc | Select, Start |

## Kart og bosser

| Kart | Boss | Gåten |
| --- | --- | --- |
| Solskogen | Slimkongen | Drep kjerneslimene før han svelger dem |
| Soppmyra | Sporemoren | Slå lyktsoppene i riktig rekkefølge |
| Klokkegravlunden | Klokkeren | Stå bak en gravstein når klokken slår |
| Glødegruva | Smeltesmeden | Lokk ham inn i vannkarene |
| Avgrunnen | Det Som Ser | Lokk blikket inn i krystallene |

Hver boss er udødelig ved 75, 50 og 25 % liv til gåten er løst. Antall fiender, liv og gåter tilpasser seg antall spillere.

## Samspill

Magi legger en tilstand på fienden, og stål utløser den: frossen gir Knus, brennende gir Detonasjon, ladd gir Overladning. Magi mot en fiende med flenge gir Gjennombrudd. Det virker alene, men gjør 50 % mer når to spillere gjør det sammen.

## Co-op

Spillerne kobles direkte sammen med WebRTC gjennom PeerJS. Den som åpner rommet er vert: maskinen styrer monstrene, mens hver spiller styrer sin egen helt og får sin egen loot. PeerJS sin gratis romtjeneste brukes bare til å finne hverandre. Med `?peer=vert:port` kan du bruke en egen.

For å prøve co-op lokalt: kjør `npm run room` og `npm run dev`, og åpne spillet med `?peer=127.0.0.1:9100` i to faner.

## Utvikling

```sh
npm install
npm run dev      # også tilgjengelig fra mobilen på samme nettverk
npm run build
```

Legg `?debug` til adressen for å få `window.dbg`, og `&hold` for å stoppe spilløkken og steppe selv med `dbg.frame(1/60)`.

## Slik henger det sammen

- `src/engine`: rendering. Scenen tegnes i lav oppløsning, og kameraet låses til hele piksler. Så kommer konturer, lysstråler gjennom skyggekartet, bloom og fargegradering før bildet skaleres opp.
- `src/world`: byen, de fem kartene og tingene bossgåtene bruker.
- `src/entities`: heltene med synlig utstyr, monstrene, bossene og hvordan de går i stykker.
- `src/combat`: evnene, treff, synergier og varslede angrep fra fiendene.
- `src/game`: spillet selv. `host.ts` er dommeren og kjører bare hos verten, `game.ts` tar imot alt som skjer, likt hos alle.
- `src/net.ts`: rom og nettverk.
- `src/ui`: HUD, menyer og styring.
- `src/audio.ts`: spiller av lyd og musikk. Musikken har egne lag for kamp og boss som tones inn i takt med resten.
- `tools/audio`: lager all lyden. `songs.mjs` er notene, `inst.mjs` instrumentene, `sfx.mjs` lydeffektene og `ambience.mjs` omgivelsene.

## Lyd

Alt du hører er skrevet i koden og rendret til MP3 på forhånd, så spillet slipper å lage lyd mens du slåss. Etter en endring i `tools/audio`, kjør `npm run audio` (tar et par minutter og trenger ffmpeg), eller bare en del, for eksempel `npm run audio sfx` eller `npm run audio song:sol`.

En ny lydeffekt er én oppføring i `sfx.mjs`. Spill den med `g.snd.play('navn', styrke, tonehøyde, { x, z })`, der plasseringen er valgfri.
