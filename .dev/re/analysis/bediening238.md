# Wedstrijdmotor en standaardsituaties · build 238

De DOS-metingen in [match_runtime_internals.md](match_runtime_internals.md) en [match_mechanics.md](match_mechanics.md) tonen hoe liveacties de statistieken vullen. In de webversie is het wedstrijdlog de bron van de schoten. De veldweergave verzint geen extra reddingen of missers meer. De opdracht Shoot beïnvloedt nog steeds de keuze van de schutter. De eindbeoordeling van een speler is bij Instant en live maximaal 99.

Bij een strafschop kiest de motor eerst de nemer. De aankondiging en de uitkomst staan in die volgorde in het log en verwijzen naar dezelfde speler. Ook bij corners en vrije trappen telt de keuze in Team Talk mee. Als de gekozen speler niet beschikbaar is, kiest de motor een actieve vervanger. Bij een vrije trap blijven de benadeelde speler en de nemer apart geregistreerd.

Versneld spelen stopt op minuut 45 en 90 om openstaande acties te tonen. Na maximaal twaalf klokstappen van 650 ms gaat het spel verder als de animatie stilstaat. Bij die noodgrens kunnen beelden worden overgeslagen. Balbanen en spelersbewegingen zijn een visuele benadering. De kans op een benutte strafschop in de reguliere speeltijd blijft de bestaande schatting van 68%. De selectie van een vervanger is niet in DOS geverifieerd.

## Controle

Gebruik vanuit de projectmap `node .dev/re/tools/test_setpieces.cjs .`. De 640 simulaties controleren thuis en uit de statistieken en de aansturing van de veldweergave. Bij de bestuurde club kwamen 404 corners, 1.243 vrije trappen en 35 strafschoppen voor. Daarvan werden 32 strafschoppen benut en 3 gestopt. De aantallen dienen als testdekking. De kloktest controleert bij beide fluitsignalen de wachtrij en een schot dat nog onderweg is.

De herhaalde vergelijking van 128 wedstrijdparen uit build 237 gaf in deze versie 64 verschillende gebeurtenissenlijsten en 39 verschillende eindstanden. De eerste helften bleven gelijk. De nieuwe loting voor vervangende nemers verandert de reeks toevalsgetallen.
