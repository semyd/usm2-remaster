# Oefenwedstrijden · build 233

Open in het kantoor Fax en kies Arrange Friendlies. Selecteer een club en Home of Away. De datum staat onder de lijst. Met Arrange komt het duel in Fixtures. Sla de carrière op om de afspraak te bewaren. Match Day opent het eerstvolgende duel. Een afgebroken aftrap laat de afspraak staan. Na Instant of de livewedstrijd en het interview opent de kalender bij het resultaat.

De webversie bewaart oefenduels apart van de competitierondes. Een afgeronde wedstrijd verwerkt de conditie van de eigen deelnemers, een nieuwsbericht en thuis de kaartverkoop. De uitslag verhoogt geen officiële wedstrijd-, kaart- of doelpuntentellers. De oefenwedstrijd veroorzaakt geen extra week aan lonen, huur of contractverloop. Een nieuwe jaargang begint met een lege lijst. In oudere saves ontbraken de afspraken en die zijn niet terug te halen.

## Aannames

De huidige kalender zoekt vanaf één week voor de competitie of drie dagen na het laatste gespeelde of geplande eigen duel. Er moeten nog drie dagen overblijven voor de eerstvolgende officiële wedstrijd. De tegenstander mag die dag geen bekende competitie- of bekerwedstrijd hebben. Een tweede open afspraak met dezelfde club wordt geweigerd. De opkomst gebruikt capaciteit, supportersmoraal en ticketprijs. De planningsregels, opkomst en conditieberekening zijn schattingen. De oorspronkelijke DOS-formules zijn nog niet bevestigd.

## Controles

- Vanuit de projectmap controleert `node .dev/re/tools/test_friendly_rules.cjs .` onder meer oude saves, dubbele boekingen, clubnummer nul, competitie, bekers, grootboek en jaarwisseling.
- `sh .dev/re/tools/test_friendlies.sh` speelt in een tijdelijk Chrome-profiel een thuiswedstrijd via Instant, een live uitwedstrijd en de eerste competitiewedstrijd. Zie de [kalender](../build/setup-SWUhVkNA/calendar.png) en [uitslag](../build/setup-SWUhVkNA/played.png).
