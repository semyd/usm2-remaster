# Kleedkamer, kantoor en SERRATEXT · build 229

De DOS-vergelijking gebruikt het originele spel in de lokale DOSBox, de [schermcatalogus](screens/dosbox_core_catalogue.md) en de [spelerskaart](screens/core/35_player_detail_transfer.png). De referentie van het klembord staat in `../build/ronde228/image0184-raw.png`. Tijdens deze ronde is in DOS met Arsenal gespeeld. De webtests gebruiken onder meer Altrincham.

## Klikroutes

| Begin | Handeling | Verwachte uitkomst |
|---|---|---|
| Ground | Klik op de grasmat buiten de bouwmodus | De kleedkamer opent |
| Team Selection | Rechtsklik op een naam, beweeg de muis en klik links op een tweede speler | De naam volgt de muis en de spelers wisselen. Escape of een tweede rechtsklik annuleert |
| Scouts | Klik tweemaal op dezelfde scout | De gekozen rij blijft zichtbaar. De andere rijen zijn donker. New Search opent de criteria |
| Kleedkamer | Open het klembord linksonder | Existing Staff en Available Staff verschijnen boven elkaar. Exit gaat terug naar de kleedkamer |
| Existing Staff | Kies een medewerker en klik Wages of Contract | Loonbod aanpassen of contractvoorstel accepteren en afwijzen |
| Transfer List | Kies speler, View, Approach Player, View, Escape, Escape | Vanuit de bieding via de speler terug naar de bieding en vervolgens de eerste spelerskaart |
| Telefoon | Place Bet | Op een wedstrijddag verschijnen de drie uitkomsten voor de eigen club met inzetveld. Op een vrije dag verschijnt You have no game today |
| SERRATEXT | P300, alle rubrieken, afdelingen en Football Extra | Vier sneltoetsen, paginanummers, speelronden en doorklikbare regels |

## Controle

Gebruik vanuit de projectmap `sh .dev/re/tools/test_routes229.sh` en `sh .dev/re/tools/test_serra.sh`. Met argument `stage` gebruiken ze de testkopie. Alle tests werken met een eigen browserprofiel. De tweede test bezoekt 60 unieke nummers inclusief de zes bekerverwijzingen. Hij herhaalt de routes naar uitslagen, topscorers, spelers en prijzen na vijf speelronden. In de vrije-dagtest is het wedstrijdprogramma afgelopen. De test voor transfers en personeel controleert ook opslaan en laden. De bestaande opstarttest controleert onder meer zoekcriteria, scoutopdrachten en de wisselknop.

## Afwijkingen die nog openstaan

- Het personeelsbestand bevat geen volledige contracthistorie. Onbekende waarden staan als streepjes in beeld. De looneisen en termijnen zijn benaderingen. Wages en Contract bewaren afspraken. De bestaande boekhouding verwerkt nog geen afzonderlijke personeelslasten. Aannemen vraagt in de webversie een bevestiging.
- Place Bet gebruikt de drie quoteringen en de stap van 10.000 uit de waargenomen DOS-wedstrijd. De webversie slaat het formulier bij de carrière op. De oorspronkelijke berekening van quoteringen en de uitbetaling zijn nog niet gereconstrueerd.
- Teletekst gebruikt de bekerweergave van de webversie. De prijzen zijn afgeleid van de punten per periode. P316 en de nationale selecties hebben alleen een lege toestand. P440 bladert door geregistreerde transfers. Eerdere opgeslagen doelpunten zijn niet met terugwerkende kracht per competitie gesplitst.
- Ontbrekende nationaliteit en contractgegevens op de spelerskaart blijven leeg. De weergave van het eigen elftal heeft zijn bestaande extra acties behouden.
