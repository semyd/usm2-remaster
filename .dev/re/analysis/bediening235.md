# Team Talk en winstpremies · build 235

Kies in Team Selection de knop Team Talk. Klik bij Win Bonus op het gewenste percentage. Het [premievenster](../build/setup-JOYo8Rxv/bonus.png) toont een schatting voor de basiself. Bevestig met Apply. Kies None om de premie uit te zetten. De keuze blijft bij de carrière bewaard. De [DOS-aantekeningen](match_runtime_internals.md) bevestigen de percentages 10, 30 en 50 en de blokkering tijdens het duel.

## Boekhouding

De berekeningsbasis is een aanname. Per deelnemer berekent de webversie het percentage van het weekloon en rondt af op hele ponden. Voor huurspelers geldt het afgesproken huurbedrag per week. Bij ontbrekende afspraken geldt de bestaande loonschatting. De voorspelling bij de aftrap houdt nog geen rekening met invallers. De afrekening telt iedere deelnemer één keer. Een eerder opgeslagen percentage blijft geldig. Zonder keuze is de premie nul.

Alleen competitie- en bekerwinst leveren een premie op. Bij een gelijke stand met een strafschoppenserie geldt de winnaar van die serie. Bij een tweeluik telt het losse duel. De premie gaat van het saldo en komt onder [Player Bonus & Fines](../build/setup-JOYo8Rxv/accounts.png). Het transferbudget verandert hierdoor niet. De premie geeft geen extra kans op winst.

## Instructies

De opdrachten van Individual Tactics volgen het spelersnummer in de database. Up en Back beïnvloeden de diepte en de verdeling van schoten. Left en Right sturen de looprichting en de verdeling van assists. Man 2 Man volgt een tegenstander bij balverlies. De speler kan op het veld een specifieke tegenstander toegewezen krijgen. Aanwijzingen via de wedstrijdkaart hebben voorrang tijdens dat duel. Long Ball geeft bij de veldweergave meer gewicht aan lange passes. Offside Trap laat de verdediging opschuiven en verhoogt in de livesimulatie de kans op buitenspel bij de tegenstander.

Via het wedstrijdmenu is één motiverend bericht per livewedstrijd beschikbaar. Het gebruikt de bestaande moraal-, vorm- en conditieregels. Demand More en Stay Calm veranderen ook het looptempo. De wedstrijdmotor berekent de gebeurtenissen bij de aftrap. Ingrepen tijdens het duel herschrijven de score niet. De precieze invloeden zijn benaderingen van de webversie.

## Tests

- `node .dev/re/tools/test_talk_rules.cjs .` controleert de premiepercentages, wissels, eenmalige boeking, competitie, beker, oefenduel, verlies, gelijkspel, thuis- en uitrichting en mandekking.
- `sh .dev/re/tools/test_talk.sh` controleert kiezen, annuleren, toepassen, opslaan, herladen, Instant, Accounts, tijdelijke instructies en een livebericht. Altrincham won in dit scenario met 2–0. De gekozen 30% leverde £426 aan premies op.
