# Ingooien · build 240

Ga in de Tactics Editor naar Set Piece → Set Pieces → Throw-In. Kies Short of Long en bevestig met Save Routines. De keuze wordt met de carrière bewaard. Oudere carrières zonder deze instelling gebruiken Short. Het wedstrijdmenu toont onder Reports het aantal ingooien per ploeg.

## Spelregels in de webversie

Bij een mislukte pass kan de bal over een van beide zijlijnen gaan. De tegenstander krijgt de ingooi. De motor kiest een beschikbare veldspeler in de buurt en een andere speler als ontvanger. Bij Long hangt het bereik mede af van Throwing. De volgende pass gaat uit van de ontvanger, tenzij een nieuwe spelsituatie het balbezit verandert. De ingooi zelf telt niet als pass.

De passcontrole per ploeg telt geslaagde passes, uitballen en onderscheppingen door de tegenstander op. Elke uitbal hoort bij precies één ingooi voor de andere ploeg. De gebeurtenis bewaart de zijlijn, de plaats, de nemer en de ontvanger.

De kans op uitgaan, de werpafstand en de selectie van beide spelers zijn benaderingen. De animatie zet spelers bij de hervatting op hun positie. Het model behandelt vooralsnog alleen uitballen door mislukte passes over de zijlijn. Instant gebruikt de afzonderlijke uitslagsimulatie.

## Controles

Vanuit de projectmap zijn de tests beschikbaar via `node .dev/re/tools/test_throwins.cjs .`, `node .dev/re/tools/test_possession_rules.cjs .` en `sh .dev/re/tools/test_possession.sh`.

De 128 simulaties van de ingooitest bevatten 1.651 korte en 651 lange ingooien. Daarvan vielen er 1.156 aan de nabije en 1.146 aan de verre zijlijn. De test controleert de ploeg, de hervattingsplaats en de ontvanger in de veldweergave. De browsertest kiest de lange variant, bewaart de carrière, laadt die opnieuw en speelt de wedstrijd uit met een wissel.
