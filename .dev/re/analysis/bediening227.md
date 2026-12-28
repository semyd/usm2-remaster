# Bediening en spelregels · build 227

De DOS-controle gebruikt de meegeleverde Engelse versie in de Synology-testcontainer. De DOS-club is Arsenal. De webtest start met Aston Villa. Vergelijk bij verschillende clubs de bediening en het scherm apart van de clubgegevens.

| Onderdeel | Waarneming in DOS | Controle op de webserver |
| --- | --- | --- |
| Fax | [Bericht](screens/core/22_office_fax_viewer.png), [terug naar de fax](screens/routes227/KkZBnWsk.png), [lege fax](screens/audit_menu/office_02_fax_viewer.png) | [Bericht](../build/setup-HZrZwpeI/fax.png) en [na laden](../build/setup-HZrZwpeI/empty-fax.png). De werkbalkknop wordt grijs. De machine in het kantoor blijft bruikbaar. |
| Stadion | [Plaatsing](screens/routes227/h7x37YgB.png) blijft actief [na de eerste klik](screens/routes227/aTqq8YzE.png). Klikken op de tribune opent Ground Improvements. | [Winkel](../build/setup-HZrZwpeI/placed.png), [tribune](../build/setup-HZrZwpeI/stand.png). De test controleert dat een tweede klik op dezelfde plek geen extra gebouw maakt. |
| Verkoop | [Bar](screens/routes227/bar.png) met artikelen, prijzen en verkoopgrafieken | [Winkel](../build/setup-HZrZwpeI/shop.png) en [alle verkooppunten](../build/setup-HZrZwpeI/outlets.png). Een prijskeuze wordt per verkooppunt opgeslagen. |
| Wedstrijden | [22 regels met datum of uitslag](screens/core/64_fixtures_screen.png) | [Kalender](../build/setup-HZrZwpeI/fixtures.png). De knop Cups blijft een uitbreiding. De thuisverdeling geldt voor nieuw gegenereerde seizoenen. |
| Voorzitter | [Geen sponsor](screens/routes227/UjgYA2TS.png) en [geen bod](screens/routes227/CItdChw8.png) | [Geen bod](../build/setup-HZrZwpeI/no-offer.png), [aanbod](../build/setup-HZrZwpeI/shirt-offer.png), [contract](../build/setup-HZrZwpeI/shirt-deal.png) |
| Reclame | [Franks Motors](screens/routes227/isR9dd4D.png) bezet drie plaatsen voor zeven weken, £750 per bord per week. | [Dezelfde overeenkomst](../build/setup-HZrZwpeI/signed.png). Maximaal 24 borden. Oudere contracten waarvoor de webversie al vooruit betaalde krijgen geen tweede uitbetaling. |
| Tactiek | [Editor](screens/core/69_tactics_editor.png) | [Bord](../build/setup-HZrZwpeI/tactics.png). Test van klikken, slepen, terugdraaien en opslaan. |
| Training | [Geen coach](screens/routes227/rjAei7ei.png) of [voorstel](screens/core/74_team_training_assistant_prompt.png) | [Weekschema](../build/setup-HZrZwpeI/week.png). Het voorstel verandert het plan pas bij Yes. |
| Team Selection | [Selectie](screens/core/75_team_selection_full.png) en de door de gebruiker beschreven wissel | [Naam aan de muis](../build/setup-HZrZwpeI/swap.png). Klikken op de vervanger wisselt de posities. Escape of rechtsklikken annuleert. |

## Beperkingen

- De oorspronkelijke berekening van sponsoraanbiedingen is nog onbekend. Zonder lopend contract maakt de webversie om de zes competitierondes een aanbod dat drie rondes geldig is. De overeenkomst loopt 26 competitierondes. Het bedrag is vijf keer het bordtarief van een adverteerder. De reclameassistent probeert per ronde één passend contract te sluiten.
- De standaardprijzen en artikelen zijn deels overgenomen uit DOS. De verkoopaantallen, de invloed van prijzen op de vraag, het assortiment per type en de trainingswinst zijn benaderingen. De grafieken volgen maximaal veertig thuiswedstrijden in de competitie.
- Het tactiekbord bewaart zones en stappen. De wedstrijdweergave gebruikt de aangepaste aftrapposities. De simulatie voert de getekende acties nog niet stap voor stap uit. De selectie van tegenstanderformaties en het bewerken van spelpatronen zijn nog onvolledig.
- Een nieuw gebouw is meteen bruikbaar. De tijdelijke bouwplaats uit DOS is nog niet nagebouwd. Eerder opgeslagen verkeerd uitgelijnde gebouwen worden niet automatisch verplaatst.
- Bij een nieuw seizoen gebruikt de fax de begindatum van de webkalender en het voorbeeldbedrag uit de DOS-opname. De gemeentelijke heffing wordt nog niet afzonderlijk berekend per club.

## Herhalen

Gebruik vanuit de projectmap `node .dev/re/tools/test_rooms.cjs .` en `sh .dev/re/tools/test_rooms_ui.sh`. De tweede test start Chrome met eigen opslag. De volledige reeks staat in `sh .dev/re/tools/test_career.sh`. De twee duurtests van twintig seizoenen staan in [Altrincham](../build/ronde227/final0.log) en [Aston Villa](../build/ronde227/final2.log).
