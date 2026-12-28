# Tactiekbord · build 234

Kies in Tactics Editor eerst de situatie onderaan. Kies daarna Move of Set Piece, klik een speler en geef een opdracht. Met de pijl naast Current Step ga je naar de volgende stap. Verplaats de speler op het veld. Sla de carrière op om de instructies te bewaren. De wedstrijd gebruikt de borden van de gekozen formatie.

## Wedstrijd

- Bij een spelhervatting kiest de weergave de aanvals- of verdedigingszone voor aftrap, linker- of rechterhoekschop, doeltrap of strafschop. Getekende stappen van Set Piece gaan vóór Move. Bij balverlies wisselt de ploeg van plan. De coördinaten draaien voor de uitploeg.
- In open spel gebruikt de ploeg Move uit de aftrapzone en valt daarna terug op Attack Posn of Defend Posn. Een stap duurt 1,15 seconde op normale snelheid. Spelers bewegen met hun gewone loopsnelheid. Ze bereiken een ver doel dus soms pas na meerdere stappen. De speler die een pass ontvangt, loopt eerst naar de bal.
- Wait laat een speler wachten. Dribble houdt de bal bij de speler, Move geeft het loopdoel aan. Pass en Shoot vragen balbezit. Er is geen vaste ontvanger. In de veldweergave krijgt een vrijlopende of schietende medespeler voorrang bij het kiezen van een pass.
- Zowel Instant als Live gebruiken de voorwaartse verplaatsing en de pass- en schietopdrachten bij de keuze van schutter en aangever. De bestaande scoretabel voor Instant blijft behouden. Live past de kansfrequentie aan op basis van de diepte van de linies, met maximaal tien procent verschil. De wedstrijdmotor berekent de gebeurtenissen vooraf. Losse schotanimaties veranderen de vastgelegde score en statistieken niet. De aparte spelhervattingen sturen de weergave en hebben geen eigen scoringsformule.
- De tijd per stap en de gewichten zijn benaderingen van de webversie. Ze zijn niet bevestigd in de DOS-code.

## Controle

Gebruik vanuit de projectmap `node .dev/re/tools/test_board_rules.cjs .` en `sh .dev/re/tools/test_board.sh`. De eerste test controleert aanvalsrichting, balverlies, pass, vrijlopen, schot, wachten en dribbelen. In 128 paren met dezelfde startwaarden noteerde de wedstrijdmotor voor nummer 10 in totaal 53 schoten zonder en 80 met het geteste patroon. Een afzonderlijke vergelijking met de bewaarde build 233 gaf gelijke resultaten zonder bewerkt bord voor 32 speeldagen en 32 livewedstrijden. De Chrome-test tekent [twee stappen](../build/setup-2IcQ7v6f/pattern.png), bewaart en herlaadt de carrière en speelt tot de [eindstand](../build/setup-2IcQ7v6f/final.png) en het interview.
