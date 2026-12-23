# Lightkeepers

Isometrisk action-RPG for én til fire spillere, laget med Three.js. Du starter i byen Lanternheim, velger oppdrag i porten, kjemper deg gjennom fire områder på et stort kart og løser gåten til bossen på slutten. Alt av grafikk, lyd og musikk lages i koden.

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
| Ta på det du nettopp fant | Trykk på forslaget | H | Venstre på krysset |
| Utstyr, meny | Øverst til høyre | I, Esc | Select, Start |

Tastene på PC kan byttes under Innstillinger, Styring.

## Den første timen

Nye figurer åpner spillet litt etter litt. Alt som styrer det, ligger i `src/game/steps.ts`:

- `SLOT_AT`: nivået der hver evneknapp våkner på det første kartet. Fra kart to er alle åpne.
- `DOORS`: når butikkene, treneren, Ylva og formlene, og smykker og oppgraderinger åpner.
- `DEEDS` og `GIFT`: de små oppgavene under livet, og hvor mange som gir gaven.
- `TIP`: én linje første gang en side åpnes.

`save.early` holder dørene lukket. Lagringer fra før dette har alt åpent. En ny figur som blir med en venn
langt foran, får alt åpnet for godt (`release`).

## Lanternheim

Byen er delt i kvartaler rundt torget: håndverkergata med smed, rustningsmaker og skredder til venstre, runegata med runemester, stavmaker, gullsmed og urtekone øverst, kroa til høyre, og marked, park og dam nederst. Kremmeren står med vogna ved markedet. Folk og dyr går sine egne veier, ser etter deg og har noe å si.

## De fire heltene

| Helt | Våpen | Særpreg |
| --- | --- | --- |
| Ridderen | Sverd, øks, hammer | Tyngde, balanse og rustning |
| Magikeren | Stav, ljå | Elementer og store områder |
| Snikmorderen | Dolker, klør | Hvert treff gir et kutt, opptil fem. Tungt slag bruker dem opp og blir 22 % sterkere for hvert. Stikk i ryggen gjør mer skade, og første treff ut av skjul er alltid kritisk. Talentene gir skyggekloner som slår når du slår |
| Bueskytteren | Bue, armbrøst | Mer skade jo lenger unna fienden er. Feller, en falk og piler med ild, is og lyn |

Hver helt har eget nivå, utstyr, talenter og evner i samme lagring.

Under Characters på tittelskjermen kan du starte en ny figur helt fra bunnen. Hver figur har egen lagring med gull, sekk, nivåer og kart, og innstillingene er felles. Den du spiller, ligger i `slimskogen.v2`, de andre i `slimskogen.save.<id>` (`src/game/items.ts`).

## Kamp

- **Tunge slag** har tre ladetrinn. Slipp idet våpenet blinker siste gang for et perfekt slag. Trykk tungt midt i en kombo for et annet angrep: kast opp, knus eller kvern for nærkamp, og stråle, søyle eller kule for staven.
- **Våpentypen** bestemmer komboen, tempoet og tyngden: sverd, øks, hammer, stav, ljå, dolker, klør, bue og armbrøst.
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
| Rimfjellet | Rimjotunen | Tenn alle fyrfatene samtidig |
| Det druknede tempelet | Krakenen | Hogg ned armene |
| Solgravene | Sandormen | Lok den opp i kruttønnene |
| Stormtinden | Stormdragen | Lad lynstengene |
| Den hule borgen | Den Hule Kongen | Slå den som bærer den brennende kronen |

Ved 75, 50 og 25 % liv gir hver boss en gåte med klokke, se `trial()` i `bosses.ts`. Bossen kan skades hele tiden, men dekker seg og tar halv skade. Løses gåten, ligger den åpen noen sekunder. Løses den ikke, mister alle 60 % av livet, og bossen får liv tilbake og slår hardere resten av kampen. For hver ekstra spiller får bossen 130 % mer liv og 15 % mer skade. Alle tallene står i `BOSS` i `enemy.ts`. Kart som er vunnet før, følger etter heltens nivå (`AHEAD` i `data.ts`).

## Overraskelser

Ingen tur er lik den forrige. `src/game/feats.ts` deler ut overraskelsene når turen starter: én til tre små hendelser, en sjelden elite på omtrent annenhver tur, og som regel en gjemt haug eller to. Ingen av dem må gjøres, og de som kom sist, kommer ikke neste gang.

| Hendelse | Hva du gjør |
| --- | --- |
| The Light Thief | Fang gullslimen før den stikker av. Den mister gull når den blir truffet |
| Stray lights | Løp gjennom sju lys langs veien før de slukner |
| Star shower | Unngå stjernene og plukk opp det de legger igjen |
| The sealed chest | Bryt seglet hvis du vil, og slå vaktene på 40 sekunder |
| The singing stones | Se rekkefølgen, og ta på steinene i den samme |
| Two old shrines | Velg én av to velsignelser. Den varer turen ut |

De sjeldne elitene står i `AFFIX` i `enemy.ts` med `rare`. Hver har navn, et farget merke på bakken og én regel som vises når den kommer: Stormcaller, Twin, Many, Warden, Molten og Devourer.

Alt avgjøres hos verten og sendes som `feat`, `elite`, `boon`, `bless` og `gone`. `src/game/featview.ts` viser det på hver skjerm. Hver helt får sin egen belønning (`boon()` i `game.ts`): mest gull og ting å selge, sjelden noe å ta på seg, aldri noe legendarisk. Tekstene og tidene står i `src/world/feats.ts`. For å prøve en bestemt: `dbg.game.host.feats.force = ['stars', 'elite', null, 'seal']` før turen starter, én for hvert sted.

## Samspill

Magi legger en tilstand på fienden, og stål utløser den: frossen gir Knus, brennende gir Detonasjon, ladd gir Overladning. Magi mot en fiende med flenge gir Gjennombrudd. Det virker alene, men gjør 50 % mer når to spillere gjør det sammen.

## Utstyr

Heltene starter i undertøyet med en pinne i hånden. Det er ti plasser: våpen, hode, skuldre, kropp, hender, bein, føtter, kappe, amulett og ring. Alt som tas på, synes på figuren, også for medspillerne.

Hver helt har sju familier av utstyr, fra skrot, nattøy, tyvegods og fugleskremselklær til Solgarde, Stjernefall, Måneformørkelse og Nordlys. Familien bestemmer formen og kommer med nivået. Sjeldenheten bestemmer hvor mange egenskaper gjenstanden har og hvor mye den lyser. Vanlige ting heter det de er, magiske får et tilnavn, og fra sjelden og opp får hver gjenstand sitt eget navn. De 31 legendariske endrer en regel i spillet, og hver boss har sin egen. Alle navn, familier og legendariske ting ligger i `src/game/catalog.ts`.

Det er rundt tre funn per tur når helten først er kledd, og de skal være verdt å stoppe for: sjeldne og bedre ting har alltid en egen kraft, noen episke er en byttehandel (mer av noe, mot en pris), og en legendarisk kommer omtrent hver sjette til åttende seier. Den vokser med helten. Sjansene ligger i `RARITY` i `items.ts` og `prize()` i `game.ts`. Hvert kart har et sett på fire deler med bonus for to og fire (`src/game/powers.ts`, virkningene i `src/combat/powers.ts`). Resten av byttet er materialer som selges for gull, tre slag per kart (`src/game/goods.ts`). Smeden kan løfte en gammel favoritt opp til heltens nivå.

| Butikk | Selger |
| --- | --- |
| Smeden Brage | Sverd, økser og hammere, kniver og klør til snikmorderen. Forbedrer og smir opp gammelt utstyr |
| Rustningsmaker Sigrun | Rustning til ridderen, snikmorderen og bueskytteren |
| Skredder Liv | Kapper til alle, klær til magikeren |
| Treskjærer Eir | Staver og ljåer, buer og armbrøster til bueskytteren |
| Gullsmed Alva | Ringer og amuletter |
| Urtekona Marit | Månegress og brygg som varer ett oppdrag |
| Kremmer Falk | Tre sjeldne ting, nye etter hver tur |

## Co-op

Spillerne kobles direkte sammen med WebRTC gjennom PeerJS. Den som åpner rommet er vert: maskinen styrer monstrene, mens hver spiller styrer sin egen helt og får sin egen loot. PeerJS sin gratis romtjeneste brukes bare til å finne hverandre. Med `?peer=vert:port` kan du bruke en egen.

Man kan bli med når som helst, også midt i et oppdrag. Verten sender da kartet og alt som har skjedd på turen (`story` i `game.ts`), så ny tilstand som varer utover et øyeblikk må legges til der. Faller en gjest ut, prøver spillet å koble til igjen i 30 sekunder. Lastes siden på nytt, går den rett tilbake til samme rom.

For å prøve co-op lokalt: kjør `npm run room` og `npm run dev`, og åpne spillet med `?peer=127.0.0.1:9100` i to faner.

## Utvikling

```sh
npm install
npm run dev      # også tilgjengelig fra mobilen på samme nettverk
npm run build
```

Legg `?debug` til adressen for å få `window.dbg`, og `&hold` for å stoppe spilløkken og steppe selv med `dbg.frame(1/60)`.

## Slik henger det sammen

- `src/engine`: rendering. Scenen tegnes med like mange piksler som skjermen har, eller en andel av dem (`RES` i `pipeline.ts`, innstillingen «Skarphet»). Kameraet låses til hele piksler så ingenting flimrer. Så kommer konturer, lysstråler gjennom skyggekartet, bloom, fargegradering og til slutt kantutjevning. Lysstråler, bloom og speilinger er myke og tegnes derfor mindre.
- `src/world`: de ti kartene og tingene bossgåtene bruker. `zones.ts` sier hvordan et kart henger sammen: fire områder med hvert sitt mål (bølger, reir, vokte lykten eller felle vokteren), stiene mellom dem, en valgfri avstikker og bossarenaen i midten. `wilds.ts` bygger kartene, `sites.ts` har landemerkene, og `terrain.ts` regner ut bakken og hvor man kan gå. Byen ligger i `town.ts` (plan, steder og roller), `buildings.ts`, `decor.ts`, `folk.ts` (innbyggere og dyr) og `life.ts` (det de gjør). `title.ts` er tittelskjermen: leirbålet, himmelen og kameraet der. De fem første bygges i `wilds.ts` med landemerker fra `sites.ts`, de fem siste i `farlands.ts` med landemerker fra `farsites.ts`. `Look.ground` og `Look.fluid` velger bakke og væske i shaderne: 6 is og snø, 7 havbunn, 8 sand, 9 fjelltopp, 10 slottsgulv med rød løper langs veien, og væske 4 skyer og 5 frossen is.
- `src/entities`: heltene med synlig utstyr, monstrene, bossene og hvordan de går i stykker.
  Monstrene ligger i `monsters/`: `sculpt.ts` smelter enkle former sammen til én hud med innbakte skygger, og hver type lages én gang når kartet lastes.
- `src/combat`: evnene, treff, synergier og varslede angrep fra fiendene. `weapons.ts` er tabellen over våpentypene, `impact.ts` er balanse, kast og krasj, og `talents.ts` er talentene som gjør noe mer enn å endre et tall.
- `src/combat/spells.ts` er evnene man lærer av bosser og på høyere nivåer. `fuse.ts` er formlene, altså det som skjer når to evner med ulikt element brukes rett etter hverandre. Reglene for begge (låser, former, bruk på lager, formelboken) ligger i `src/game/spells.ts`, tallene i `src/game/data.ts`, og skjermen hos runemesteren i `src/ui/runes.ts`.
  - Ny evne: en rad i `ABILITIES` (med `boss` når en boss lærer den bort, ellers `lvl`), to former i `FORMS`, en `Move` i `combat/spells.ts` og et ikon i `ui/spellicons.ts`.
- `src/combat/rogue.ts` og `archer.ts` er alt snikmorderen og bueskytteren gjør. `classes.ts` er reglene som gjelder dem i hver kamp: kutt, skjul, stikk i ryggen, merker, lange skudd og talentene som bygger på det. En ny helt trenger en rad i `CLASSES` og `KINDS` i `entities/gear.ts`, evner og talenter i `game/data.ts`, `START` i `game/items.ts` og en fil med `MOVES` her.
- `src/combat/shadows.ts` er snikmorderens skyggekloner og talentene rundt dem. Hver klon låner heltens positur i hver ramme. Eieren av helten bestemmer når en klon kommer og regner ut skaden, og alle andre får vite det gjennom hendelsen `umbra`. Hvordan skygge ser ut, ligger i `src/fx/umbra.ts`.
- `src/fx`: partikler, merker i bakken, og i `strike.ts` hoggbuene, lynene og steinbitene.
- `src/game`: spillet selv. `host.ts` er dommeren og kjører bare hos verten, `game.ts` tar imot alt som skjer, likt hos alle.
- `src/game/thrill.ts` er det som gjør et drap, en drapsrekke, et nytt nivå og et sjeldent funn til et øyeblikk. Hver spiller kjører sin egen. Store øyeblikk venter på tur (`stage`), og på at kameraet er tilbake etter en boss. Sakte film og farger som forsvinner brukes bare når ingen fiende er i ferd med å slå (`calm`). Rekken går fra gull mot hvitt, aldri rødt, for rødt betyr fare. Utseendet til teksten ligger i `src/ui/thrill.css`.
- `src/net.ts`: rom og nettverk.
- `src/ui/settings.ts`: hver innstilling er én rad. Legg til en rad her og nøkkelen i `Opts` i `items.ts`.
- `src/ui`: HUD, menyer og styring. Teksten i spillet er på engelsk. Skriftene er Alegreya til navn og titler (`--title`) og Alegreya Sans til resten (`--ui`, og `UI_FONT` på lerret).
- `src/audio.ts`: spiller av lyd og musikk. Musikken har egne lag for kamp og boss som tones inn i takt med resten.
- `tools/audio`: lager all lyden. `songs.mjs` er notene, `inst.mjs` instrumentene, `sfx.mjs` lydeffektene og `ambience.mjs` omgivelsene.

## Lyd

Alt du hører er skrevet i koden og rendret til MP3 på forhånd, så spillet slipper å lage lyd mens du slåss. Etter en endring i `tools/audio`, kjør `npm run audio` (tar et par minutter og trenger ffmpeg), eller bare en del, for eksempel `npm run audio sfx` eller `npm run audio song:sol`.

Lydene ligger i ark. `fx` og `fx-big` er alltid lastet og kommer fra `sfx.mjs` og `extra.mjs`. I `cast.mjs` har hver helt og hver boss sitt eget ark, som bare er i minnet mens helten er med eller bossens kart er åpent. Navnene der har en forstavelse: `k_` ridder, `m_` magiker, `r_` snikmorder, `a_` bueskytter, og kartets navn for bosser. Bosskoden skriver `b_roar`, som blir til `sol_roar` i skogen, og til den vanlige `roar` hvis bossen ikke har noen egen. `npm run audio:check` sier fra om navn som mangler, og lister lyder ingen bruker ennå.

En ny lydeffekt er én oppføring i `sfx.mjs`. Spill den med `g.snd.play('navn', styrke, tonehøyde, { x, z })`, der plasseringen er valgfri.

## Lys og skygger

- Solskyggen er skarp der noe står og mykere lenger unna. `soften()` i `pipeline.ts` lager en liten, uskarp kopi av skyggekartet, og `shadowAt()` i `shaders.ts` leser ut av den hvor langt unna det som skygger, er. Bakken er ikke med i skyggekartet.
- `bounce()` er spillets «global illumination». Den ser på det forrige bildet, samler opp lys fra flatene rundt hvert punkt og finner ut hvor mye av himmelen som er skjult. Alt som lyser, også trolldom og vinduer, farger derfor det som er rundt. Mal ikke mørke skygger inn i teksturer der ting møtes, for da telles de to ganger.
- Kartets faste lamper lyser alltid, uansett hvor mange de er. `lampTable()` i `lamps.ts` lager en tabell over hvilke lamper som når hver rute, og `lamp()` i `shaders.ts` slår opp i den. Det er plass til 12 lamper i en rute (byen har 11 på det tetteste). Velg aldri lamper etter avstand til helten, for da blinker de når han løper.
- Lys som flytter seg eller kommer og går, meldes inn med `Fx.light()` hvert bilde. Det er plass til 12 av dem. `Fx.light(..., false)` er et lys uten skygge.
- De fire nærmeste lysene kaster skygge, to på mobil. `Fx.seat()` toner en skygge helt ut før plassen går til et annet lys.
- Alle som står på bakken, får en rund skygge under føttene. Nye slags figurer legges inn i `foot()` i `Game.light()`.
- «Enkel» lys slår av alt dette unntatt den skarpe solskyggen. «God» og mobiler bruker færre prøver, og på mobil regnes lyset ut annethvert bilde.
- `Look.grade.con` er ekstra kontrast for et kart, og `mood[0]` er hvor mørke skyskyggene er.

## Laveste innstilling

Lys og skygger på «Enkel» skal gå på en PC med innebygd grafikk. Da er `Pipeline.lite` sann og `uLite` 1 i shaderne:

- Bakken er det dyreste i bildet, og mønsteret endrer seg aldri. `engine/floor.ts` maler det i ruter i en tekstur som følger helten, og `groundLiteFrag` legger bare på lys og flekker. Nytt mønster i `groundFrag` kommer med av seg selv, men ikke det som beveger seg med `uTime`.
- Skyggene fra kulissene tegnes bare på nytt når bildet har flyttet seg tre meter, eller når `Pipeline.stir()` sier at noe har rørt seg. Figurene får en rund skygge under føttene i stedet.
- Bildet går rett til et lite lerret som nettleseren forstørrer. Speiling, lysstriper, kantlinjer og kantutjevning er borte, og glansen er én runde i stedet for tre.
- Hver andre gresstust og fire av ti blader faller bort.
- «Lav» skarphet tegner aldri mer enn 500 linjer, uansett hvor fin skjermen er.

`engine/chip.ts` leser hvilket grafikkort nettleseren bruker. Går spillet tregt på et innebygd kort, eller helt uten, får spilleren hjelp til å bytte én gang. Hjelpen ligger også under Innstillinger, Bilde.

## Reisen mellom to steder

Det finnes ingen lasteskjerm. `game/passage.ts` styrer reisen: heltene går inn i en portal (`fx/portal.ts`), løper gjennom en tunnel av lys mens neste sted bygges, og går ut av en portal der.

- Tunnelen tegnes av en worker på sitt eget lerret (`fx/rift/`), så den beveger seg selv om siden står stille mens kartet bygges. Uten støtte for det tegner siden den selv.
- `Game.warm()` ber om alle shadere først og venter til de er klare før noe tegnes. Å tegne med en uferdig shader stanser hele grafikkbrikken, også tunnelen.
- I co-op laster hver maskin i sitt eget tempo. Den som er klar, sender `here` og går ut. Andre ser da helten komme ut av portalen. Fram til det er `hero.away` sann: helten er usynlig, og fiender lar den være. Portalen står åpen så lenge noen mangler (høyst ett minutt).
- Er laget kommet mer enn 14 meter av gårde, kommer den siste ut ved siden av dem.
- `trip` teller reisene, så en sen `here` fra forrige reise ikke gjelder den neste.
- Tester som bare vil fram: vent til `!dbg.game.busy`, eller sett `game.quick`.

## Lesbare kamper

- Alt fra en fiende som fortsatt kan skade, er rødt med mørk omriss: varsler på bakken, ringer, stråler og skudd. Det gjelder uansett hva fienden er laget av. Helter tegner aldri rødt på bakken, og grønt på bakken betyr alltid ly.
- Et varsel er sterkest når spilleren ved skjermen står i det, og svakere jo lenger unna det faller (`concern()` i `hazards.ts`). I co-op ser derfor hver spiller sine egne farer tydeligst.
- Fiendens egen farge (`HCOL`) brukes bare etter at slaget har falt, dempet. Lander mange slag samtidig, lyser hvert av dem mindre (`din`).

## Jevn bildeflyt

- `Pipeline.warm()` tegner én av alt et kart kan vise mens tunnelen dekker skjermen, så ingen shadere kompileres midt i en kamp. Får spillet en ny materialtype som dukker opp først i kamp, legg den til i `Game.warm()`.
- Kostnaden følger antall piksler. Lys på blader og gress regnes ut per hjørne (`matt()` i `shaders.ts`), støy slås opp i en ferdig tekstur (`noise()`), og bakken tegnes sist av det som er tett. Bruk `cut()` i stedet for `step()` i mønstre, så blir kantene glatte.
- Fire prøver per piksel (MSAA) brukes bare på PC med fullt lys. Skjermer med mange piksler og mobiler klarer seg med kantutjevningen.
- Korte effekter hentes fra `Fx` (`disc`, `beam`, `laser`) og leveres tilbake med `fx.drop()`. Ikke lag nye materialer eller ny geometri per treff.
- Et angrep som trenger sitt eget objekt i scenen, legger det til med `fx.loose()`. Da blir det ryddet bort ved kartbytte selv om angrepet ble avbrutt.
- Under spill brukes `itemIconSoon()`, ikke `itemIcon()`, som får siden til å vente på grafikkbrikken.
- Menyene venter heller ikke: `itemSrc()` og `heroSrc()` gir et bilde som fylles inn når det er klart, `prepare()` lager det meste på forhånd når kartet er lastet, og `pump()` bruker høyst noen få millisekunder per bilde.
- Ferdig utpakket lyd er det største spillet har i minnet, og mobiler lukker sider som bruker for mye. På mobil pakkes den derfor ut i 32 kHz (de store effektene i mono og 24 kHz), og musikken fra forrige sted slippes før den neste pakkes ut.
- I co-op går posisjoner på en egen kanal som kan miste pakker (`Fast` i `net.ts`), mens hendelser går på den sikre. `game/track.ts` spiller dem av med en forsinkelse som følger nettet.
