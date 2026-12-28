"""Regression tests for the two local v1.07 files."""
import unittest
from unittest.mock import Mock
import inspect_savegame as sg


class SaveTest(unittest.TestCase):
    def setUp(self):
        self.data = sg.read(sg.GAME / 'USME0000.SVE')
        self.blocks = sg.layout()

    def test_layout(self):
        pos = 0
        for row in self.blocks:
            self.assertEqual(row['start'], pos)
            pos = row['end']
        self.assertEqual((len(self.blocks), pos), (195, len(self.data)))
        self.assertEqual(self.data[1347632:], bytes.fromhex('78563412'))

    def test_database(self):
        report = sg.inspect(self.data, self.blocks)
        self.assertEqual(report['data']['header'][0], dict(
            save_name='SEMI', language='en', club='Arsenal', header_bytes=[1]+[0]*7+[1, 0],
            slot_byte=0, remaining_bytes=[0, 0, 0]))
        self.assertEqual([r['matching_records'] for r in report['blocks']
                          if r['block'] in sg.DB], [4500, 226, 100])

    def test_arsenal(self):
        folder = sg.DEV / 're/build/ronde210'
        if not (folder / '5.SVE').exists():
            self.skipTest('Local DOSBox captures unavailable')
        previous = None
        for slot, league, cup in [(2, 18, 24), (3, 18, 24), (4, 19, 24), (5, 19, 25)]:
            data = sg.read(folder / f'{slot}.SVE')
            rows = sg.inspect(data, self.blocks)['data']
            self.assertEqual(rows['header'][0]['save_name'], str(121+slot))
            self.assertEqual(rows['header'][0]['slot_byte'], slot)
            manager = rows['manager_0'][0]
            self.assertEqual(manager['covered_seating_league'], league)
            self.assertEqual(manager['covered_seating_cup'], cup)
            if previous:
                changes = [r['position'] for r in sg.differences(previous, data, self.blocks)
                           if 648056 <= r['position'] < 648056+54000]
                self.assertEqual(changes, {3: [], 4: [649379], 5: [649383]}[slot])
            previous = data

    def test_price_layout(self):
        # Check the layout even without local DOSBox captures.
        record = bytearray(64735)
        for start, price in [(63, 12), (483, 14), (903, 16), (1323, 18), (1743, 50)]:
            for i, value in enumerate((price, price*4//3, price*15)):
                pos = start + i*4
                record[pos:pos+4] = value.to_bytes(4, 'little')
        manager = sg.decode('manager_2', record)
        self.assertEqual(len(sg.PRICES), 15)
        self.assertEqual(manager['terrace_league'], 12)
        self.assertEqual(manager['covered_terrace_season'], 210)
        self.assertEqual(manager['seating_cup'], 21)
        self.assertEqual(manager['covered_seating_league'], 18)
        self.assertEqual(manager['box_season'], 750)

    def test_ticket_prices_dosbox(self):
        build = sg.DEV / 're/build'
        folder = build / 'ronde211'
        if not folder.exists():
            self.skipTest('Local ticket price captures unavailable')
        previous = sg.read(build / 'ronde210/5.SVE')
        for slot, season, boxes, school, changed in [
            (6, 280, (50, 66, 750), 1000, {'covered_seating_season'}),
            (7, 280, (60, 56, 850), 1000, {'box_league', 'box_cup', 'box_season'}),
            (8, 280, (60, 56, 850), 1100, {'free_school_tickets'}),
        ]:
            with self.subTest(slot=slot):
                data = sg.read(folder / f'{slot}.SVE')
                rows = sg.inspect(data, self.blocks)['data']
                self.assertEqual(rows['header'][0]['slot_byte'], slot)
                manager = rows['manager_0'][0]
                self.assertEqual([manager[key] for _, _, _, key in sg.PRICES],
                                 [12, 16, 180, 14, 18, 210, 16, 21, 240,
                                  19, 25, season, *boxes])
                self.assertEqual(manager['free_school_tickets'], school)
                self.assertEqual({r['field'] for r in sg.differences(previous, data, self.blocks)
                                  if r['block'] == 'manager_0' and 63 <= r['relative'] < 2359},
                                 changed)
            previous = data

    def test_identical(self):
        other = sg.read(sg.GAME / 'USME0001.SVE')
        self.assertEqual(list(sg.differences(self.data, other, self.blocks)), [])

    def test_fields(self):
        copy = bytearray(self.data)
        for pos in (48+144+14, 648056+64735+0xddb+3, 1244735+65+7, 1347631):
            copy[pos] ^= 1
        self.assertEqual([(r['block'], r['record'], r['field'])
                          for r in sg.differences(self.data, copy, self.blocks)],
                         [('players', 1, 'surname'), ('manager_1', 0, 'capacity[1]'),
                          ('match_stats', 1, 'corners'), ('table_191', 0, 'table_191')])
        self.assertEqual(sg.inspect(copy, self.blocks)['data']['manager_1'][0]['capacity'][1], 256)

    def test_invalid(self):
        for raw in (self.data[:-1], self.data[:-1]+b'X'):
            path = Mock()
            path.read_bytes.return_value = raw
            with self.assertRaises(ValueError):
                sg.read(path)


if __name__ == '__main__':
    unittest.main()
