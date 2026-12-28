"""Regressietests voor de twee lokale v1.07-bestanden."""
import unittest
from unittest.mock import Mock
import inspect_savegame as sg


class SaveTest(unittest.TestCase):
    def setUp(self):
        self.data = sg.read(sg.GAME / 'USME0000.SVE')
        self.blocks = sg.layout()

    def test_indeling(self):
        pos = 0
        for row in self.blocks:
            self.assertEqual(row['start'], pos)
            pos = row['einde']
        self.assertEqual((len(self.blocks), pos), (195, len(self.data)))
        self.assertEqual(self.data[1347632:], bytes.fromhex('78563412'))

    def test_database(self):
        report = sg.inspect(self.data, self.blocks)
        self.assertEqual(report['gegevens']['kop'][0], dict(
            savenaam='SEMI', taal='en', club='Arsenal', kopbytes=[1]+[0]*7+[1, 0],
            slotbyte=0, restbytes=[0, 0, 0]))
        self.assertEqual([r['gelijke_records'] for r in report['blokken']
                          if r['blok'] in sg.DB], [4500, 226, 100])

    def test_arsenal(self):
        folder = sg.DEV / 're/build/ronde210'
        if not (folder / '5.SVE').exists():
            self.skipTest('Lokale DOSBox-metingen ontbreken')
        previous = None
        for slot, league, cup in [(2, 18, 24), (3, 18, 24), (4, 19, 24), (5, 19, 25)]:
            data = sg.read(folder / f'{slot}.SVE')
            rows = sg.inspect(data, self.blocks)['gegevens']
            self.assertEqual(rows['kop'][0]['savenaam'], str(121+slot))
            self.assertEqual(rows['kop'][0]['slotbyte'], slot)
            manager = rows['manager_0'][0]
            self.assertEqual(manager['overdekt_zit_competitie'], league)
            self.assertEqual(manager['overdekt_zit_beker'], cup)
            if previous:
                changes = [r['positie'] for r in sg.differences(previous, data, self.blocks)
                           if 648056 <= r['positie'] < 648056+54000]
                self.assertEqual(changes, {3: [], 4: [649379], 5: [649383]}[slot])
            previous = data

    def test_prijsindeling(self):
        # Controleer de indeling ook als de lokale DOSBox-metingen ontbreken.
        record = bytearray(64735)
        for start, prijs in [(63, 12), (483, 14), (903, 16), (1323, 18), (1743, 50)]:
            for i, waarde in enumerate((prijs, prijs*4//3, prijs*15)):
                pos = start + i*4
                record[pos:pos+4] = waarde.to_bytes(4, 'little')
        manager = sg.decode('manager_2', record)
        self.assertEqual(len(sg.PRIJZEN), 15)
        self.assertEqual(manager['staan_competitie'], 12)
        self.assertEqual(manager['overdekt_staan_seizoen'], 210)
        self.assertEqual(manager['zit_beker'], 21)
        self.assertEqual(manager['overdekt_zit_competitie'], 18)
        self.assertEqual(manager['loge_seizoen'], 750)

    def test_ticketprijzen_dosbox(self):
        build = sg.DEV / 're/build'
        folder = build / 'ronde211'
        if not folder.exists():
            self.skipTest('Lokale ticketmetingen ontbreken')
        previous = sg.read(build / 'ronde210/5.SVE')
        for slot, seizoen, loges, school, veranderd in [
            (6, 280, (50, 66, 750), 1000, {'overdekt_zit_seizoen'}),
            (7, 280, (60, 56, 850), 1000, {'loge_competitie', 'loge_beker', 'loge_seizoen'}),
            (8, 280, (60, 56, 850), 1100, {'gratis_schoolkaarten'}),
        ]:
            with self.subTest(slot=slot):
                data = sg.read(folder / f'{slot}.SVE')
                rows = sg.inspect(data, self.blocks)['gegevens']
                self.assertEqual(rows['kop'][0]['slotbyte'], slot)
                manager = rows['manager_0'][0]
                self.assertEqual([manager[key] for _, _, _, key in sg.PRIJZEN],
                                 [12, 16, 180, 14, 18, 210, 16, 21, 240,
                                  19, 25, seizoen, *loges])
                self.assertEqual(manager['gratis_schoolkaarten'], school)
                self.assertEqual({r['veld'] for r in sg.differences(previous, data, self.blocks)
                                  if r['blok'] == 'manager_0' and 63 <= r['relatief'] < 2359},
                                 veranderd)
            previous = data

    def test_identiek(self):
        other = sg.read(sg.GAME / 'USME0001.SVE')
        self.assertEqual(list(sg.differences(self.data, other, self.blocks)), [])

    def test_velden(self):
        copy = bytearray(self.data)
        for pos in (48+144+14, 648056+64735+0xddb+3, 1244735+65+7, 1347631):
            copy[pos] ^= 1
        self.assertEqual([(r['blok'], r['record'], r['veld'])
                          for r in sg.differences(self.data, copy, self.blocks)],
                         [('spelers', 1, 'achternaam'), ('manager_1', 0, 'capaciteit[1]'),
                          ('wedstrijdstats', 1, 'corners'), ('tabel_191', 0, 'tabel_191')])
        self.assertEqual(sg.inspect(copy, self.blocks)['gegevens']['manager_1'][0]['capaciteit'][1], 256)

    def test_ongeldig(self):
        for raw in (self.data[:-1], self.data[:-1]+b'X'):
            path = Mock()
            path.read_bytes.return_value = raw
            with self.assertRaises(ValueError):
                sg.read(path)


if __name__ == '__main__':
    unittest.main()
