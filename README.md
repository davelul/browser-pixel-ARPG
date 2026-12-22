# Slimskogen

Isometrisk action-RPG i høyoppløst pixel art for én til fire spillere, laget med Three.js. Du starter i byen Lyktheim, velger oppdrag i porten, slår deg gjennom bølger av monstre og løser gåten til bossen på slutten. Alt av grafikk, lyd og musikk lages i koden.

Når GitHub Pages er slått på med GitHub Actions som kilde, publiseres `main` til https://davelul.github.io/browser-pixel-ARPG/.

## Styring

| | Mobil | PC | Håndkontroll |
| --- | --- | --- | --- |
| Gå | Venstre tommel | WASD eller piltaster | Venstre spak |
| Slå, hold inne for kombo | Den store knappen | Venstre museknapp eller J | X |
| Tungt slag, hold inne for å lade | Knappen med øksen | Høyre museknapp, V eller K | LT |
| Byks | Pilknappen | Mellomrom eller Shift | A |
| Evner | Trykk, eller dra for å sikte | Q, E, R | RB, B, Y |
| Den store evnen | Knappen med ladering | F | RT |
| Drikk | Flasken | C | LB |
| Bruk, snakk, åpne | Knappen som dukker opp | G | Opp på krysset |
| Utstyr, meny | Øverst til høyre | I, Esc | Select, Start |

## Kamp

- **Tunge slag** har tre ladetrinn. Slipp idet våpenet blinker siste gang for et perfekt slag. Trykk tungt midt i en kombo for et annet angrep: kast opp, knus eller kvern for nærkamp, og stråle, søyle eller kule for staven.
- **Våpentypen** bestemmer komboen, tempoet og tyngden: sverd, øks, hammer, stav og ljå.
- **Balanse:** nok tyngde får fienden til å vakle, og neste tunge slag knuser den. Fiender kan kastes i lufta, inn i vegger og inn i hverandre.
- **Byks, så slå** gir et eget angrep.

## Talenter

Hver helt har tre grener med seks rader. Radene åpnes etter hvert som du bruker poeng i grenen. Rad fire er et veivalg der du bare kan ta den ene, og nederst ligger et nøkkeltalent som endrer hvordan du spiller. Du kan ta tilbake poeng gratis hos læremesteren. Talenter fra eldre lagringer som ikke passer i det nye treet, gir poengene tilbake.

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
- `src/combat`: evnene, treff, synergier og varslede angrep fra fiendene. `weapons.ts` er tabellen over våpentypene, `impact.ts` er balanse, kast og krasj, og `talents.ts` er talentene som gjør noe mer enn å endre et tall.
- `src/fx`: partikler, merker i bakken, og i `strike.ts` hoggbuene, lynene og steinbitene.
- `src/game`: spillet selv. `host.ts` er dommeren og kjører bare hos verten, `game.ts` tar imot alt som skjer, likt hos alle.
- `src/net.ts`: rom og nettverk.
- `src/ui`, `src/audio.ts`: HUD, menyer, styring, lyd og musikk.
