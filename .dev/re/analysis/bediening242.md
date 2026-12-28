# Bouwplaatsen op het stadionterrein · build 242

Open Ground Improvements, kies een gebouw en klik op een vrije plek. Druk op Escape om het plaatsen te beëindigen. Klik op de bouwplaats om de resterende tijd te bekijken. Na oplevering opent een klik op een winkel de prijslijst.

De [DOS-opname](screens/routes227/aTqq8YzE.png) toont een tijdelijke bouwplaats. De webversie gebruikt de tegels met nummers 129 tot en met 138 uit de grondatlas. De indeling van de tegels en de bouwduur zijn benaderingen. Per gespeelde competitieronde gaat er één week af, net als bij de tribunes. Bekerduels en oefenwedstrijden tellen niet mee.

| Gebouw | Competitierondes |
| --- | ---: |
| Road | 0 |
| Programmes, Stalls, Burger Bars | 1 |
| Cafes, Carpark | 2 |
| Small Shops, Bars | 3 |
| Large Shops, Restaurants | 4 |

De club betaalt bij plaatsing. Een bouwplaats telt mee voor de bouwlimiet en houdt het terrein bezet. Bij sloop vervalt de oplevering en krijgt de club geen geld terug. De krant meldt de oplevering. Vanaf de volgende thuiswedstrijd in de competitie levert het gebouw inkomsten op. Bestaande gebouwen in oudere opgeslagen carrières blijven geopend.

De regeltest `node .dev/re/tools/test_building_rules.cjs .` controleert alle tien typen, tussentijds bewaren, inkomsten, dubbele plaatsing, parallelle bouw en sloop. De browsertest `sh .dev/re/tools/test_rooms_ui.sh` plaatst een winkel en controleert de resterende tijd. De test laat drie bouwweken verstrijken via de spelfunctie voor bouwvoortgang, laadt de carrière en wijzigt de prijs van een artikel.

[Bouwplaats](../build/setup-OtIephaE/remaining.png) · [Winkel na oplevering](../build/setup-OtIephaE/shop.png)
