"""Compare build 212 DOSBox captures with unpacked history."""
import struct
import unittest

import inspect_history as history
import inspect_savegame as sg

ROOT = sg.DEV / 're/build/ronde212'


class Compression(unittest.TestCase):
    def test_all_runs(self):
        block = struct.pack('<IIBB', 9, 17, 0, 1) + bytes.fromhex('41 82 01 aa c1 02 03')
        source = struct.pack('<I', 18) + block*2
        expected = bytes.fromhex('00 00 01 01 01 aa aa 02 03')*2
        self.assertEqual(history.unpack(source, 18), expected)
        for invalid in [source[:-1], source+b'x', source[:4], source[:14]+b'\xff'+source[15:],
                        source[:8]+bytes(4)+source[12:]]:
            with self.assertRaises(ValueError):
                history.unpack(invalid, 18)


@unittest.skipUnless(ROOT.exists(), 'Local captures unavailable')
class Measurements(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        blocks = sg.layout()
        cls.saves = {}
        for n in range(8, 16):
            path = ROOT / f'{n}.SVE' if n > 8 else ROOT.parent/'ronde211/8.SVE'
            cls.saves[n] = sg.inspect(sg.read(path), blocks)['data']
        cls.raw = {ext: history.unpack((ROOT/f'USME0013{ext}').read_bytes(), size)
                   for ext, size in history.SIZES.items()}

    def test_temporary_files(self):
        for ext, data in self.raw.items():
            self.assertEqual(data, (ROOT/f'USMETEMP{ext}').read_bytes())

    def test_finances(self):
        m = {n: rows['manager_0'][0] for n, rows in self.saves.items()}
        for n, bank, deposit in [(8, 1512211, 0), (9, 1499866, 12345), (12, 1563696, 12391)]:
            self.assertEqual((m[n]['current_account'], m[n]['savings_account']), (bank, deposit))
        for period, expected in [('week', (62100, 91715, 158, 438230, 17131)),
                                  ('season', (124200, 435141, 316, 1169960, 34262))]:
            self.assertEqual(tuple(m[12][k+'_'+period] for k in (
                'player_wages', 'other_costs', 'stadium_costs', 'season_tickets',
                'other_wages')), expected)
        self.assertEqual(m[13]['gate_receipts_week'], 511970)
        self.assertEqual(m[13]['current_account']-m[12]['current_account'], 316493)

    def test_training_control(self):
        for start, end in [(9, 14), (10, 15)]:
            before = self.saves[start]
            after = self.saves[end]
            self.assertEqual(after['header'][0]['header_bytes'][2], 19)
            self.assertEqual(after['manager_0'][0]['training_schedule'], [7]*42)
            self.assertEqual(after['manager_0'][0]['training_target'],
                             before['manager_0'][0]['training_target'])
            for index, key in enumerate(['TA','PS','SH','PC','TH','ST','BC','KP'], 53):
                self.assertEqual(after['players'][index][key], before['players'][index][key])

    def test_stands(self):
        managers = {n: rows['manager_0'][0] for n, rows in self.saves.items()}
        for old, new in [(11, 12), (12, 13)]:
            before, after = managers[old], managers[new]
            revenue = sum((after[t+'_season_tickets_sold'] - before[t+'_season_tickets_sold'])
                        * before[t+'_season'] for t in sg.STANDS)
            self.assertEqual(revenue, after['season_tickets_week'])
        match = managers[13]
        self.assertEqual(sum(match[t+'_attendance_0'] for t in sg.STANDS), 30994)
        self.assertEqual(sum(match[t+'_gate_receipts_0'] for t in sg.STANDS), match['gate_receipts_week'])

    def test_training(self):
        manager = self.saves[11]['manager_0'][0]
        self.assertEqual(manager['workload'][:3], ['high', 'low', 'normal'])
        self.assertEqual(manager['training_schedule'][:18],
                         [0,9,4,15,15,15,8,1,2,10,3,11,12,5,13,6,14,7])
        self.assertEqual(manager['weekly_schedule'][0],
                         ['corners','fitness','passing']+['individual']*3)
        self.assertEqual(self.saves[9]['players'], self.saves[11]['players'])
        for index, key in enumerate(['TA','PS','SH','PC','TH','ST','BC','KP'], 53):
            self.assertEqual(manager['targets'][index-51], key)
            values = [self.saves[n]['players'][index][key] for n in (11,12,13)]
            self.assertEqual([x-values[0] for x in values], [0,0,0] if key=='BC' else [0,2,3])

    def test_match(self):
        rows = list(history.matches(self.raw['.MCH']))
        teams = {r['club_index']: r for r in rows}
        self.assertEqual(len(rows), 114)
        for r in rows:
            other = teams[r['opponent']]
            self.assertEqual(r['club_index'], other['opponent'])
            self.assertEqual(r['possession']+other['possession'], 100)
        for club, expected in [(1,(0,6,2,1,1,35)), (61,(1,2,1,2,6,65))]:
            self.assertEqual(tuple(teams[club][k] for k in
                ('goals','shots','on_target','free_kicks','corners','possession')), expected)

    def test_transfers(self):
        before, after = [self.saves[n]['players'] for n in (11,13)]
        moves = {i: p['club_code']-1 for i,p in enumerate(after)
                 if p['club_code'] != before[i]['club_code']}
        self.assertEqual(len(moves), 97)
        self.assertEqual(moves, {r['player_index']: r['first_club_index']
                                 for r in history.player_history(self.raw['.PHS'])})


if __name__ == '__main__':
    unittest.main()
