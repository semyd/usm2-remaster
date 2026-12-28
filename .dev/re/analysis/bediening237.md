# Livewedstrijden · build 237

De motor berekent het liveverloop tot de minuut van de wedstrijdklok. Dezelfde wedstrijd behoudt de toevalsgenerator, veldspelers, gebeurtenissen, statistieken en balbezit per minuut. Een pauze verbruikt geen speeltijd. Bij versneld uitspelen worden de resterende minuten eerst berekend. Instant voor de aftrap houdt zijn eigen berekening.

## Bediening

Gebruik tijdens een wedstrijd het menu met de drie punten. Via Team Talk kun je de formatie, speelstijl en passing veranderen. Via Select Team kies je een speler, Swap Position, een reserve en Yes. Team Talk Message geeft één boodschap aan het team. De wedstrijd gaat verder met de nieuwe keuzes. De eerdere stand en gebeurtenissen blijven staan.

De motor telt de minuten van beide spelers apart. De invaller erft geen doelpunten, kaarten of beoordelingen. Een gewisselde speler kan niet terugkeren. Een speler met rood kan niet worden vervangen. De ploeg mag maximaal drie keer wisselen. De veldweergave volgt de opstelling en gebruikt de gebeurtenissen die tijdens het spelen ontstaan.

## Beperkingen

Het effect van Team Talk, lange passes, mandekking en ondertal is een schatting. Ook het evenredig verdelen van conditieverlies naar gespeelde minuten is een keuze voor de webversie. Deze gewichten zijn niet tegen de DOS-code geverifieerd. De animatie verbeeldt de gebeurtenissen van de wedstrijdmotor. Verlenging en strafschoppen worden nog na de reguliere speeltijd berekend.

## Controle

Gebruik vanuit de projectmap `node .dev/re/tools/test_live_rules.cjs .` en `sh .dev/re/tools/test_live.sh`.

De test vergelijkt 64 startwaarden thuis en 64 uit. Zonder ingreep zijn de volledige uitkomsten per paar gelijk bij verschillende stapgroottes. Bij een aanvallende speelstijl en Demand More na 45 minuten bleef de eerste helft gelijk. In 64 van de 128 paren veranderde de gebeurtenissenlijst en in 40 de eindstand. Dit is een reproduceerbaar testresultaat voor die startwaarden. De getallen voorspellen geen winstkans.

De browsertest wisselt van formatie en speelstijl, brengt een reserve in, speelt verder tot de eindstand en controleert de opgeslagen optredens en doelpunten.
