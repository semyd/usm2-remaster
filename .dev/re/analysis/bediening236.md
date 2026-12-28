# Telefoon en clubkas · build 236

Via Manager's Office → telefoon → Place Bet kiest de speler de uitslag vanuit het eigen team. Per competitieduel of bekerwedstrijd is één inzet mogelijk. Bij een vrije ronde of oefenwedstrijd wordt de inzet geweigerd. Oude gegevens zonder betaalstatus leveren geen uitbetaling op.

De dertien rijen met breuken staan in usm2e_flat.elf op virtueel adres 0xf1d8c. De webversie schat de sterkte uit divisie, stand en de laatste zes competitieresultaten. De inzetlimiet begint op £300.000 en stijgt met de seizoensfactor. De quotering blijft vast na betaling. Bij winst ontvangt de club de inzet plus de naar beneden afgeronde winst volgens de breuk (0x1f254). In de beker telt de stand na eventuele verlenging, zonder strafschoppen. Die bekerregel is een interpretatie.

De kas en Miscellaneous verwerken de inzet direct. De afrekening gaat bij competitieduels in de weekafsluiting en bij bekerduels in de lopende boekingen. Het resultaat staat in het wedstrijdbericht en de clubnieuwtjes.

## Rigging

De instelling bij het starten blijft bewaard in de carrière. Zonder opgeslagen instelling staat Rigging uit. Alleen geaccepteerde biedingen kosten geld.

- Rig Match geldt voor het gekozen duel. Bij Instant daalt de scorecategorie van de tegenstander één stap. Bij nul stijgt de eigen categorie tot maximaal vier. Een vooraf ingepland oefenduel verbruikt de afspraak niet.
- Offer 'Bung' opent de clubkeuze voor een voorkeursbehandeling op de transfermarkt. Het voordeel vervalt bij de eerste geslaagde aankoop bij die club of aan het einde van het seizoen.

De acceptatiegrens op basis van clubsterkte en spelzaad, 35% minder aanvalsgelegenheden in de liveberekening en 10% lagere vraagprijs zijn voorlopige spelregels. De precieze DOS-controles op bereidheid, ranglijst en corruptievlaggen en het effect op onderhandelingen vergen verder onderzoek. Een omgekochte wedstrijd garandeert geen overwinning.

## Controle

Gebruik vanaf de projectmap `node .dev/re/tools/test_phone_rules.cjs .` en `sh .dev/re/tools/test_phone.sh`. De browsertest start nieuwe carrières met Rigging uit en aan en controleert het saldo na opslaan, laden en spelen. De DOS-beelden en disassemblage staan lokaal in `.dev/re/build/ronde236`.
