# USM2 HD Remaster

**Build 242 · Seizoen 1996/97 · Engelstalige spelinterface**

Een zelfstandige browserversie van *Ultimate Soccer Manager 2*. Kies een Engelse club, stel je elftal samen en coach het team tijdens de wedstrijd. Tussen de wedstrijden door beheer je transfers, personeel, sponsors en het stadion.

[Installatie](#lokaal-starten) · [Spelbediening](#spelen-en-opslaan) · [Broncode](#wegwijs-in-de-code) · [Tests](#tests-uitvoeren) · [Ontwikkelnotities](.dev/re/analysis/menu_parity.md)

> [!IMPORTANT]
> Deze repository bevat de broncode, tests en ontwikkelnotities. Om te spelen heb je ook de **voor de webversie verwerkte map `assets/` van build 242** nodig. Die wordt apart bewaard. Een kopie van de originele DOS-installatie heeft een andere bestandsindeling en werkt hier niet rechtstreeks.

## Wat kun je spelen?

| Onderdeel | Mogelijkheden |
| --- | --- |
| Carrière | Vijf Engelse divisies, promotie en degradatie, nationale en Europese bekertoernooien |
| Wedstrijddag | Live spelen of direct simuleren, wisselen, tactiek aanpassen, verlenging en strafschoppen |
| Kleedkamer | Opstelling, trainingsschema’s, scouting, teamgesprekken en individuele instructies |
| Directiekamer | Spelers kopen en huren, contracten verlengen, sponsordeals sluiten en de clubkas beheren |
| Stadion | Tribunes verbeteren, winkels en parkeerplaatsen bouwen, prijzen instellen en verkoop volgen |

De wedstrijdmotor is in JavaScript geschreven. Sommige spelregels zijn benaderingen van de DOS-versie. De ontwikkelnotities beschrijven bijvoorbeeld hoe de [bouwduur](.dev/re/analysis/bediening242.md) en de [trefkans bij strafschoppen](.dev/re/analysis/bediening241.md) zijn gekozen.

## Lokaal starten

Je hebt Git, een moderne browser en een lokale webserver nodig. De voorbeelden gebruiken Python 3. De browser laadt HTML, CSS en JavaScript rechtstreeks. Er is geen npm-installatie of compilatiestap nodig.

### 1. Haal de broncode op

```sh
git clone https://github.com/semyd/usm2-remaster.git
cd usm2-remaster
```

### 2. Plaats de spelbestanden

Zet de complete map `assets/` naast `index.html`. Als je al een werkende webinstallatie van build 242 hebt, gebruik dan de map uit die installatie. Controleer of de volgende paden bestaan.

```text
usm2-remaster/
├── index.html
├── app.js
├── engine.js
└── assets/
    ├── data.js
    ├── fonts_data.js
    ├── ground_data.js
    ├── match_sprites_data.js
    └── classic/
        └── start.png
```

Dit is een selectie om de mapindeling te controleren. Voor het volledige spel zijn ook de overige databestanden, afbeeldingen, geluiden en video's nodig. Git negeert de lokale map `assets/`.

### 3. Start de webserver

Voer dit uit vanuit de map met `index.html`.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [http://127.0.0.1:8000/](http://127.0.0.1:8000/) en kies **Start Game → Start New Game**. Met **Ctrl+C** stop je de server.

## Spelen en opslaan

- **Hoofdmenu** — Bekijk de video's, beluister geluiden en muziek of open **Changelog** voor de wijzigingen per build.
- **Team Selection** — Klik met rechts op een speler om zijn naam op te pakken. Klik daarna op de speler met wie je wilt wisselen. Met **Esc** annuleer je de wissel.
- **Stadion** — Klik op het veld om naar de kleedkamer te gaan. Klik op een bouwplaats om de resterende bouwtijd te zien.
- **Carrière hervatten** — Kies **Start Game → Load Old Game** in dezelfde browser en op hetzelfde webadres.

> [!WARNING]
> Het spel bewaart één carrière in de lokale browseropslag onder `usm2-hd-save`. Opnieuw opslaan overschrijft dat slot. Het wissen van sitegegevens verwijdert ook de carrière. `localhost` en `127.0.0.1` hebben elk hun eigen opslag, net als verschillende poortnummers.

## Wegwijs in de code

| Bestand of map | Functie |
| --- | --- |
| [index.html](index.html) en [menu.js](menu.js) | Startpagina, mediabibliotheek en changelog |
| [app.js](app.js) | Schermen, muisbediening, wedstrijdweergave en browseropslag |
| [engine.js](engine.js) | Wedstrijdsimulatie, competities, spelers, financiën en stadionbouw |
| [fonts.js](fonts.js) | Tekenen van de bitmaplettertypen |
| [app.css](app.css) en [menu.css](menu.css) | Vormgeving van het spel en het hoofdmenu |
| [.dev/re/tools/](.dev/re/tools/) | Regeltests, browsercontroles en analysehulpmiddelen |
| [.dev/re/analysis/](.dev/re/analysis/menu_parity.md) | Vergelijkingen met de DOS-versie en bekende afwijkingen per build |

## Tests uitvoeren

Met Node.js kun je ook zonder spelbestanden de syntaxis controleren.

```sh
node --check app.js
node --check engine.js
node --check menu.js
node --check fonts.js
```

Met de lokale map `assets/` kun je vanuit de projectmap de volgende simulaties uitvoeren. De afsluitende punt verwijst naar de huidige projectmap.

```sh
node .dev/re/tools/test_extratime_rules.cjs .
node .dev/re/tools/test_building_rules.cjs .
```

De eerste test simuleert onder meer 64 bekerreturns. De tweede controleert tien bouwtypen, inclusief oplevering, inkomsten, opslaan en slopen.

De volledige [carrièretest](.dev/re/tools/test_career.sh) gebruikt de Synology-testomgeving met Docker, de lokale opdracht `dk` en vaste paden. Sommige ontwikkelnotities verwijzen naar lokale schermafbeeldingen en DOS-opnamen die buiten deze repository blijven.

## Problemen oplossen

| Probleem | Controle |
| --- | --- |
| Het spel start niet of afbeeldingen ontbreken | Open [assets/data.js](http://127.0.0.1:8000/assets/data.js). Bij een 404 staat de server in de verkeerde map of ontbreken de verwerkte spelbestanden. Controleer ook of je niet per ongeluk `assets/assets/` hebt aangemaakt. |
| De opgeslagen carrière lijkt verdwenen | Gebruik hetzelfde browserprofiel, dezelfde hostnaam en dezelfde poort als bij het opslaan. |
| Na een update zie je een andere build | Controleer het buildnummer in het hoofdmenu en herlaad de pagina zonder cache. Gebruik de spelbestanden die bij die build horen. |
