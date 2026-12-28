# USM2 gameplay and interface notes · Build 244

[Negotiating a sale](bediening244.md) explains the two rejection buttons, improved bids and saved offers.

[DOS transfer and career research](market243.md) explains bidding, repeat offers, squad limits and the manager contract flow.

[Incoming transfer offers](bediening243.md) covers the fax inbox, competing bids, counteroffers and sale deadlines.

Zie [Bouwplaatsen](bediening242.md) voor de bouwduur, oplevering, omzet en sloop.

Zie [Verlenging en strafschoppen](bediening241.md) voor beslissende bekerwedstrijden.

Zie [Ingooien](bediening240.md) voor uitballen, korte en lange ingooien en de statistieken.

Zie [Balbezit en onderscheppingen](bediening239.md) voor de passkeuze, keepers en wedstrijdrapporten.

Zie [Wedstrijdmotor en standaardsituaties](bediening238.md) voor de koppeling tussen wedstrijdlog, nemers en veldweergave.

Zie [Livewedstrijden](bediening237.md) voor de wedstrijdklok, tactische ingrepen en wissels.

Zie [Telefoon en clubkas](bediening236.md) voor de quoteringen, afrekening en beperkingen van Rigging.

Zie [Team Talk en winstpremies](bediening235.md) voor de spelerinstructies en boekhouding.

Zie [Tactiekbord](bediening234.md) voor de opdrachten, wedstrijdsimulatie en beperkingen.

Zie [Oefenwedstrijden](bediening233.md) voor de fax, kalender en wedstrijdafhandeling.

Zie [Aanvullende klikcontrole](bediening232.md) voor de 108 acties en de correcties aan het bank- en uitslagenscherm.

Zie [Scouting en klikcontrole](bediening231.md) voor de vergelijking van build 231.

Zie [Kleedkamer, kantoor en SERRATEXT](bediening229.md) voor de wijzigingen, kliktests en afwijkingen van build 229.

Zie [Kleedkamer en aftrap](bediening228.md) voor de wijzigingen en kliktests van build 228.

Vergelijk met de Engelse DOS-opnamen in [audit_menu](screens/audit_menu/) en de [knoppeninventaris](screens/menu_button_audit.md). De inventaris beschrijft een eerdere webversie. De referentie komt uit UltSocM2. Controleer verschillen tussen DOS-versies voordat je een afwijking als fout aanmerkt.

## Testmethode

Voer vanuit de projectmap `sh .dev/re/tools/test_startup.sh` en `sh .dev/re/tools/test_menu.sh` uit. De tests gebruiken een eigen browserprofiel. De eerste test doorloopt de startschermen op 640 × 480, maakt een carrière bij Aston Villa, herlaadt die en klikt de werkbalk aan. Afbeeldingen staan in de per run gemelde map. De tweede test controleert de Engelse weblauncher en media.

**Getest** betekent dat de genoemde handeling in Chrome is gecontroleerd. De schermnaam alleen bewijst geen overeenkomst van de vormgeving of alle onderliggende functies. **Deels** geeft een bekende beperking aan. **Open** betekent dat referentie en webversie nog naast elkaar beoordeeld moeten worden.

## Starten en laden · build 215

| DOS-opname | Getest | Resterend |
| --- | --- | --- |
| start_02–04 | Twee startknoppen, leeg laadvenster, afsluitvraag, laden en verwijderen annuleren | Deels. Eén lokale carrière, geen DOS-savebestanden |
| start_05–06 | Keuze 1–8, naam invoeren en hergebruiken | Deels. De simulatie ondersteunt één manager |
| start_07 | 114 clubs, bladeren, Aston Villa kiezen | Open. Volledige volgorde vergelijken |
| start_08–09 | Stadion en tackling aanpassen, dataset opslaan, standaard herstellen en opnieuw laden | Deels. Character en Nationality zijn uitgeschakeld. Bestanden blijven in de browser |
| start_10–11 | Zes bedragen, £1 miljoen kiezen, Rigging schakelen en stadion openen | Open. Effect van elke optie afzonderlijk testen |
| ground_00 | Stadion en 24 klikgebieden | Zie de controles voor build 217 |

## Werkbalk · build 216

Nummering begint links bij 0, zoals in de bestandsnamen tool_00 tot en met tool_23. Alle onderstaande bestemmingen zijn in de testbuild aangeklikt.

| Nr. | Geteste bestemming of actie | Volgende controle |
| --- | --- | --- |
| 0 | Kantoor naar stadion | Bovenbalk met manager, club en datum |
| 1 | Tribunes, tien bouwopties, statistieken, plaatsen, annuleren en slopen | Loges en combinaties van aanpassingen |
| 2 | Kantoor | Zie build 218 |
| 3 | SERRATEXT P300 | Paginanummers en terug |
| 4 | Spelersdossier boven het kantoor | Zie build 218 |
| 5 | Fax Business Rates zonder volgende fax | Meerdere faxen |
| 6 | Leeg prikbord blijft dicht | Eerste echte melding |
| 7 | Lege dag, bureau, werkbalk, uitslag en Exit | Zie build 220 |
| 8 | Transfers, filter, speler bekijken, bod annuleren, tegenbod en tekenen | Verkoop en DOS-regels voor onderhandelingen |
| 9 | Wedstrijden | Bladeren en team kiezen |
| 10 | Voorzitter en shirtsponsor | Gesprekken en aanbodberekening |
| 11 | Kaartprijzen | Vakken, grafieken en bedragen |
| 12 | Reclame, tekenen, weekopbrengst en einde contract | Assistent vergelijken met DOS |
| 13 | Kleedkamer, EHBO en kantoordeur | Overige klikgebieden |
| 14 | Tactiek, tabbladen, slepen en ongedaan maken | Spelpatronen |
| 15 | Training, focus en assistent met en zonder coach | Intensiteit |
| 16 | Opstelling, sorteren, wisselen, bekijken en teamgesprek | Afdrukken en starten vanuit opstelling |
| 17 | Lege blessuremelding en terug naar kleedkamer | Geblesseerde en vermoeide spelers |
| 18 | Selecteren, criteria, aanbeveling, speler bekijken, volgen en terug | Wedstrijdobservaties en buitenlandse spelers |
| 19 | Bank | Boeken, lening en krediet |
| 20 | Rekeningen, week en jaar wisselen, details | Volledige financiële simulatie |
| 21 | Wedstrijdscherm | Wedstrijdgegevens en aftrap apart vergelijken |
| 22 | Stadion blijft staan. Spelers en transfers via kantoor terug | Andere submenu’s en modale vensters |
| 23 | Opslaan | Deels. Meerdere slots, opnieuw starten en afsluiten vergelijken |

## Bovenbalk en terugknoppen · build 217

- Vergelijk de opnamen tool_06, tool_07 en tool_20 met de webopnamen ground, notice-hover en injuries. De naam van een knop verschijnt rechtsboven in het datumveld. De test controleert de tekst en positie bij de knoppen 1, 6, 7, 20 en 23 en controleert dat de hulp verdwijnt als de muis weggaat.
- Getest met A Test en Aston Villa. De webversie gebruikt de eerstvolgende wedstrijddatum uit de carrière. Dit is bij deze test 17 augustus 1996. De DOS-opname van Arsenal toont 3 augustus 1996. De startkalender blijft open voor onderzoek.
- Escape en knop 22 sluiten eerst het bouwpaneel of de fax. Vanuit het kantoor brengen beide je naar het stadion. Op het stadion zelf doet knop 22 niets en opent Escape de afsluitvraag. De terugweg vanuit het bouwpaneel en de fax is getest in Chrome. Controleer die nog in DOSBox.
- De werkbalk gebruikt de meegeleverde bitmapletters. De stadionweergave stopt bij de onderrand van de werkbalk. De timing van de knopnamen en de teksten van de overige knoppen moeten nog per scherm worden vergeleken.

## Managerskantoor · build 218

De test opent het kantoor met Aston Villa. Vergelijk office, fax, telephone, answerphone, drawer-0 t/m drawer-3 en details met de afbeeldingen office_01 t/m office_07 en tool_04 in audit_menu.

| Onderdeel | Getest in Chrome | Open |
| --- | --- | --- |
| Kantoor | Fax Machine vervangt de datum bij aanwijzen. De plant opent geen venster. Een leeg prikbord toont No Messages Received | De clubkleuren van de teamfoto volgen de wedstrijdweergave en zijn voor een deel van de clubs benaderingen |
| Fax | Machine opent het keuzemenu. Werkbalk opent het ongelezen bericht. Na lezen wordt de knop grijs en toont View Faxes de lege melding | Meerdere gelijktijdige berichten |
| Telefoon | Vijf knoppen. Place Bet opent het scherm. Answerphone zonder Rigging toont No Phone Calls Received | Rig Match en Offer 'Bung' zijn uitgeschakeld. De webversie gebruikt met Rigging nog de bestaande berichten van Bill |
| Dossierkast | Vier laden, tabvolgorde Players, Club, Manager, Misc. Werkbalkknop 4 opent hetzelfde spelersdossier als lade 1 | Voor Manager en Misc gelden de afzonderlijke DOS-opnamen 31 en 32. Zie build 223 |
| Spelers | Wages, Stats, Apprs, Morale, speler openen, op transferlijst zetten en weer verwijderen | Alleen het loonoverzicht heeft een directe referentie. Positie is een schatting uit de simulatie. Ontbrekende nationaliteit en contractduur staan als streepje. Zonder opgeslagen loon toont het overzicht de looneis |

## Kleedkamer, tactiek en training · build 219

De browsertest gebruikt hetzelfde tijdelijke profiel voor alle onderstaande acties. De live carrière van de gebruiker blijft buiten de test. Vergelijk tactics, training en selection met tool_14, tool_15 en tool_16.

- Kleedkamer. De EHBO-kast opent het blessureoverzicht. De kantoordeur opent het managerskantoor. De extra balk met webknoppen is verwijderd.
- Tactiek. De vier modusknoppen openen hun eigen venster. De test selecteert rugnummer 4, opent het opslagvenster en verlaat het scherm. De formatielijst scrolt onafhankelijk van de onderste knoppen. De stapsgewijze DOS-editor met slepen, looplijnen en spelhervattingen is nog niet gereconstrueerd.
- Training. Alle spelers uit de tabel zijn selecteerbaar. Getest met Fitness voor de tweede speler, het openen van Team en terugkeren naar de kleedkamer. De kolom Focus gebruikt de bestaande trainingskeuzes van de simulatie. De oorspronkelijke DOS-kolom Int en de effecten van intensiteit blijven open.
- Opstelling. De test sorteert op naam en vergelijkt de koppeling tussen spelers en rugnummers, opent View, bevestigt een wissel en controleert dat de nummers zijn gewijzigd. Team Talk opent. De test controleert geen volledige wedstrijd vanuit dit scherm.
- Regressie. De eerste test van deze ronde vond ontbrekende regiolijsten in Scouts. De lijsten zijn hersteld en de volledige werkbalktest is opnieuw uitgevoerd.

## Krant in het managerskantoor · build 220

- Bronbeelden zijn NEWS.PIC met palet 4 uit ALL.PAL, de bureaulaag uit MANAICON.ANM en de bovenste twee beelden links in [storyboard 14](../reference/video_storyboards/storyboard_3_14.jpg). De bureauafbeelding staat op x 46 en y 386 en is 252 bij 92 pixels.
- De test gebruikt een kopie van een tijdelijke webcarrière, simuleert twee rondes en opent de krant via het bureau en via knop 7. De uitslag wordt vergeleken met de laatste wedstrijd. Exit en Escape leiden terug naar het kantoor.
- De controle in `test_newspaper.py` decodeert NEWS.PIC opnieuw en vergelijkt alle pixels van de achtergrondafbeelding en de zichtbare delen met de rode kop en de stadionfoto op de browseropname. Hiervoor zijn Python en Pillow nodig.
- De uitslag en artikeltekst komen uit de websimulatie. De tekstposities zijn afgeleid van de opname. Een wedstrijduitgave krijgt de datum van de volgende ochtend. Bladeren met de pijltoetsen is een webfunctie. De beschikbaarheid is nog gekoppeld aan de nieuwsberichten van de webgame.

## Terugroutes · build 221

De aparte DOSBox-sessie met Arsenal leverde [nieuwe schermafbeeldingen](screens/routes221/) op. De webtest gebruikt Aston Villa en volgt iedere route zonder tussentijds de knop Main Screen te gebruiken. De nummers beginnen links bij 0.

| Start | Actie | Bestemming | Referentie |
| --- | --- | --- | --- |
| Transfer List | Exit | BOSS | transfer-exit |
| Team Selection | Exit of werkbalk 22 | Kleedkamer | selection-exit en selection-tool22 |
| Kleedkamer | Werkbalk 22 | Stadion | changing-room-tool22 |
| Advertising | Werkbalk 22 | Voorzitter | advertising-tool22 |
| Voorzitter | Werkbalk 22 | Stadion | chairman-tool22 |
| Accounts | OK of werkbalk 22 | Bank | weekly-ok en accounts-tool22 |

De test controleert ook dat het kantoor na laden en na Transfers dezelfde muisacties en Escape-route gebruikt als via BOSS. Bij een bod of een huuraanvraag hoort de spelerkaart terug te gaan naar het geopende venster. Een nieuwe lijst mag geen speler buiten de zichtbare rijen geselecteerd houden. Het menu van de huurlijst en het scherm voor een bod worden in een tijdelijk profiel getest zonder een bod te versturen.

De webversie gebruikt dezelfde terugroute voor Escape en de werkbalk bij de meeste vensters. De volledige DOS-toetsenbediening per venster is nog niet bevestigd. Hetzelfde geldt voor de specifieke routes vanuit Training, Tactics en Physio. De transacties, spelerswaarden en bedragen komen uit de websimulatie.

## Scouts en stadion · build 222

De DOS-opnamen gebruiken Arsenal. De browsertest gebruikt Aston Villa. Vergelijk de bediening en de indeling afzonderlijk van de namen, bedragen en capaciteit.

| Actie | Waarneming in DOS | Webcontrole |
| --- | --- | --- |
| [Scout kiezen](screens/routes222/usm2-UqgmxVYv.png) | New Search wordt beschikbaar | Eerst uitgeschakeld, daarna actief |
| [New Search](screens/routes222/usm2-hdgcWTQs.png) | Criteria in de gekozen rij | Positie wisselen, met Escape of Cancel terug naar de gekozen scout |
| [Defender](screens/routes222/usm2-xuahifCk.png) | TA, PS en ST | Prioriteiten veranderen met de positie |
| [Search](screens/routes222/usm2-032gM9tr.png) | Aanbeveling, View Player en Watch | Spelerskaart sluiten en terug naar dezelfde aanbeveling |
| [Watch](screens/routes222/usm2-bwTcTT3E.png) | Nog geen observatie | Tweede scout kan een eigen zoekopdracht uitvoeren |
| [Exit](screens/routes222/scouts-exit.png) | Kleedkamer | Ook via Escape en werkbalk 22 |
| [Ground Improvements](screens/core/40_ground_improvements.png) | Tribune en tien bouwopties | Van tribune wisselen, voorstel annuleren en plaatsing met Escape of rechtsklik afbreken |
| [Stats](screens/core/41_ground_building_stats.png) | Aantallen en prijzen | Exit keert terug naar het bouwvenster |

De webversie rangschikt kandidaten met gewichten 3, 2 en 1 voor de gekozen vaardigheden. De waardering van de scout en het vrijgeven van Approach Player na een speelronde zijn benaderingen. Buitenlandse spelers en individuele observaties per wedstrijd ontbreken. De opdracht staat in het opgeslagen spel per personeelsnummer. Oudere carrières beginnen zonder opdrachten.

De bouwlijst toont prijzen per tegel. De bevestiging vermeldt het totaal. Een gebruiker kan alleen zelf geplaatste gebouwen slopen. De bestaande simulatie ondersteunt één tribuneaanpassing per keer en geen losse wijziging van loges.

## Dossierkast · build 223

De vier laden en de tabknoppen openen dezelfde dossiers. De test vergelijkt de positie en afmetingen van de tabstrip bij elke overgang, ook bij teruggaan naar Players.

| DOS-opname | Bediening |
| --- | --- |
| [Club](screens/core/30_office_club_file.png) | Klik rechtsboven op 1/2 voor [pagina twee](screens/routes223/usm2-0h631YCv.png) en op 2/2 om terug te gaan. |
| [Select Club](screens/routes223/usm2-MkuVBrSN.png) | Pijlen wisselen van competitie. Een club kiezen verandert uitsluitend de weergave van Club Records. |
| [Graph](screens/routes223/usm2-30M4QScf.png) | De grafiek toont de positie per gespeelde ronde. Een klik brengt Club Records terug. |
| [Transfer History](screens/routes223/usm2-DQyYPFsr.png) | Exit gaat [terug naar de club](screens/routes223/usm2-gYUscFZ9.png). |
| [Manager](screens/core/31_office_manager_file.png) | De contractduur volgt het bestaande driejarige contract van de webversie. Exit sluit het dossier. |
| [Misc](screens/core/32_office_misc_file.png) | Klik op de informatie om [terug te keren naar kantoor](screens/routes223/usm2-X8l3TRrE.png). |

Sinds build 224 bewaart de simulatie de standen van vijf divisies en de transfers van de eigen club. De historische records zijn beperkt tot de in de carrière bewaarde wedstrijden. Ontbrekende gegevens blijven leeg of krijgen een streepje. De stadioncapaciteit is geen verkoopcijfer voor seizoenkaarten.

## Carrière · build 224

[De automatische duurtest](carriere224.md) controleert promotie, degradatie en de seizoensovergang. Na de laatste speelronde opent werkbalkknop 21 het seizoensoverzicht. Club en Manager tonen eerdere eindstanden in de dossierkast.

## Bekers · build 225

[De bekercontrole](bekers225.md) beschrijft de kalender, lotingen, uitslagen, groepsstanden en de terugweg vanaf een bekerwedstrijd. De nieuwe indeling van de speeldagen vervangt de kalender van build 224 voor nieuw gestarte seizoenen.

## Transfers · build 226

[De transfertest](transfers226.md) volgt een bod, huur en contractverlenging tot en met het opnieuw laden van de carrière. De precieze voorwaarden in DOS zijn nog open.

## Bediening · build 227

[Vergelijkingen met DOSBox en de resterende verschillen](bediening227.md) voor de fax, bouwmodus, verkoop, wedstrijden, sponsoring, training, tactiek en spelerswissels.

## Vervolg

1. Vergelijk de resterende knopnamen en de terugweg vanuit modale vensters in DOSBox. Leg per afwijking de uitgangssituatie, klik en verwachte uitkomst vast.
2. Controleer de DOS-editor voor spelpatronen en trainingsintensiteit. Test ook situaties met nieuws, transfers en blessures.
3. Vergelijk voor elk gewijzigd submenu dezelfde club, datum en selectie. Bewaar een schermafbeelding en voeg een gerichte test toe voordat de status verandert.
