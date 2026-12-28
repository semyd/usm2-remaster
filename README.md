# USM2 Remaster

Broncode van de Engelstalige browserversie, build 242. De wedstrijdsimulatie staat in `engine.js`, de spelbediening in `app.js` en het hoofdmenu in `menu.js`.

## Lokaal starten

Gebruik de bijbehorende lokale map `assets/` van build 242 naast `index.html`. Die bevat onder meer de speldata, lettertypen, beelden en audio. De openbare broncode bevat geen spelbestanden. Zonder deze map kun je de code bekijken en de syntaxis controleren. Om te spelen of de simulatie te testen heb je ook de data nodig.

Start in de projectmap een lokale webserver met `python3 -m http.server 8000 --bind 127.0.0.1` en open [het hoofdmenu](http://127.0.0.1:8000/).

## Controles

```sh
node --check app.js
node --check engine.js
node --check menu.js
node --check fonts.js
```

Met de lokale speldata kun je onder meer de volgende tests uitvoeren.

```sh
node .dev/re/tools/test_extratime_rules.cjs .
node .dev/re/tools/test_building_rules.cjs .
```

De scripts voor de browsertests gebruiken de Synology-testomgeving met Docker en de lokale opdracht `dk`. De [ontwikkelnotities](.dev/re/analysis/menu_parity.md) verwijzen ook naar lokale proefopnamen en schermafbeeldingen die buiten deze repository blijven.
