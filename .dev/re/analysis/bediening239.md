# Balbezit en onderscheppingen · build 239

Open in een livewedstrijd het menu met de drie punten en kies Reports. De twee kolommen tonen de teamstatistieken en de beoordelingen van de eigen spelers. De teamtotalen blijven bij de laatste wedstrijd bewaard. De afzonderlijke passbewegingen zijn alleen tijdens de wedstrijd nodig en blijven buiten de opgeslagen carrière.

## Werking

In de [DOS-metingen](match_runtime_internals.md) wordt balbezit per speelframe geteld. De webmotor gebruikt vier vaste beslissingen per minuut. De bal blijft bij de ontvanger of gaat naar de onderschepper. Bij een onderbreking verandert het balbezit volgens de spelhervatting. Het percentage is het aandeel van de 360 stappen bij de ploeg, afgerond op hele procenten.

De motor vergelijkt afstanden, positie in de formatie, passstijl, balcontrole en tegenstanders op de passlijn. Balbezit beïnvloedt de kansen per minuut. De keeperswaarde beïnvloedt de verhouding tussen doelpunten en gestopte schoten uit open spel. Straffenseries en Instant hebben eigen berekeningen.

De animatie toont een selectie uit de passes. Bij versneld afspelen kunnen meerdere passes worden samengevat in één balbeweging. De ruimtelijke berekening gebruikt formatieposities en opdrachten. De getekende tussenposities komen niet exact overeen met de berekende passlijnen. De vier stappen, de wegingen en de aanname dat iedere mislukte pass een onderschepping is, zijn webkeuzes. Uitballen door mislukte passes zijn nog niet afzonderlijk gemodelleerd.

## Controle

Gebruik vanuit de projectmap `node .dev/re/tools/test_possession_rules.cjs .` en `sh .dev/re/tools/test_possession.sh`.

- In 256 wedstrijden met een wissel na 40 minuten zijn 92.160 passbeslissingen gecontroleerd. De tegenstander kreeg precies één onderschepping per mislukte pass. De eerste 40 minuten bleven ongewijzigd.
- In 48 paren met dezelfde opstelling en startwaarden werden bij een keeperswaarde van 10 in totaal 192 tegendoelpunten geteld en bij 95 in totaal 107. Dit is een gevoeligheidstest met extreme waarden.
- Bij 128 vergelijkingen met een andere speelstijl en Demand More na rust bleef de eerste helft gelijk. In 64 gevallen veranderde de gebeurtenissenlijst en in 44 de eindstand.
- De browsertest controleert het rapport op 640 × 480, een tactiekwijziging, een wissel en de opgeslagen statistieken.
