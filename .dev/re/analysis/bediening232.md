# Klikcontrole build 232

Op 26 december 2026 zijn de 108 openstaande actienamen uit build 231 in Chrome op de webserver getest. De [verwachte bestemmingen](../tools/routes232.json) zijn gebaseerd op de webinterface. Het [gecombineerde rapport](../build/ronde232/routes.md) gebruikt de eerdere basistest en 33 beeldparen van build 231, plus de [nieuwe klikreeks](../build/setup-fy0bE4zl/) en [aanvullende controles](../build/setup-NOJn5ooP/) van build 232.

- Alle 108 acties bereikten het verwachte scherm of venster. Een actie die binnen hetzelfde scherm blijft, kan aanvullende inhoudelijke controle nodig hebben.
- Acht nieuwe actienamen zijn aangeklikt. Het gaat om plakken op het tactiekbord, twee eigen clubdossiers, drie keuzeknoppen bij Team Talk en twee terugknoppen bij ticketprijzen en oefenwedstrijden.
- Gezamenlijk zijn 295 van de 295 waargenomen actienamen aangeklikt in 1.583 gebeurtenissen, inclusief herhaalde navigatie en Escape. De telling omvat knoppen die bij een geregistreerde gebeurtenis beschikbaar waren. Ze zegt niets over nog onontdekte schermen, andere parameters of gelijkheid aan DOS.
- De bank accepteert weer klikken op het bureau buiten het financiële overzicht. Het overzicht blijft onderaan aanklikbaar. Een overboeking van £10.000 is na opslaan en deserialiseren op beide saldi gecontroleerd.
- Op het eindscherm zijn beide clubnamen aanklikbaar. De test controleert voor beide het openen van het managerprofiel. Ook het aanmaken van een opgeslagen tactiek en het verwijderen van een tijdelijke save zijn gecontroleerd.

Voer vanuit de projectmap `sh .dev/re/tools/test_extra.sh` uit voor de webcontrole. Met `ONLY=transfer,moves sh .dev/re/tools/test_extra.sh` draait een selectie zonder de totaaltelling. `bash .dev/re/tools/audit_game.sh live` combineert de nieuwe controle met DOSBox en de bestaande tests. De testprofielen zijn tijdelijk en bevatten geen saves van spelers.
