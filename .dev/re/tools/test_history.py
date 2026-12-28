"""Vergelijk de DOSBox-metingen van ronde 212 met de uitgepakte historie."""
import struct
import unittest

import inspect_history as history
import inspect_savegame as sg

ROOT = sg.DEV / 're/build/ronde212'


class Compressie(unittest.TestCase):
    def test_alle_reeksen(self):
        block = struct.pack('<IIBB', 9, 17, 0, 1) + bytes.fromhex('41 82 01 aa c1 02 03')
        source = struct.pack('<I', 18) + block*2
        expected = bytes.fromhex('00 00 01 01 01 aa aa 02 03')*2
        self.assertEqual(history.unpack(source, 18), expected)
        for invalid in [source[:-1], source+b'x', source[:4], source[:14]+b'\xff'+source[15:],
                        source[:8]+bytes(4)+source[12:]]:
            with self.assertRaises(ValueError):
                history.unpack(invalid, 18)


@unittest.skipUnless(ROOT.exists(), 'Lokale meetreeks ontbreekt')
class Metingen(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        blocks = sg.layout()
        cls.saves = {}
        for n in range(8, 16):
            path = ROOT / f'{n}.SVE' if n > 8 else ROOT.parent/'ronde211/8.SVE'
            cls.saves[n] = sg.inspect(sg.read(path), blocks)['gegevens']
        cls.raw = {ext: history.unpack((ROOT/f'USME0013{ext}').read_bytes(), size)
                   for ext, size in history.SIZES.items()}

    def test_werkbestanden(self):
        for ext, data in self.raw.items():
            self.assertEqual(data, (ROOT/f'USMETEMP{ext}').read_bytes())

    def test_financien(self):
        m = {n: rows['manager_0'][0] for n, rows in self.saves.items()}
        for n, bank, deposit in [(8, 1512211, 0), (9, 1499866, 12345), (12, 1563696, 12391)]:
            self.assertEqual((m[n]['betaalrekening'], m[n]['spaarrekening']), (bank, deposit))
        for periode, expected in [('week', (62100, 91715, 158, 438230, 17131)),
                                  ('seizoen', (124200, 435141, 316, 1169960, 34262))]:
            self.assertEqual(tuple(m[12][k+'_'+periode] for k in (
                'spelerslonen', 'overige_kosten', 'stadionkosten', 'seizoenkaarten',
                'overige_lonen')), expected)
        self.assertEqual(m[13]['entree_week'], 511970)
        self.assertEqual(m[13]['betaalrekening']-m[12]['betaalrekening'], 316493)

    def test_controletraining(self):
        for start, einde in [(9, 14), (10, 15)]:
            voor = self.saves[start]
            na = self.saves[einde]
            self.assertEqual(na['kop'][0]['kopbytes'][2], 19)
            self.assertEqual(na['manager_0'][0]['trainingsschema'], [7]*42)
            self.assertEqual(na['manager_0'][0]['trainingsdoel'],
                             voor['manager_0'][0]['trainingsdoel'])
            for index, key in enumerate(['TA','PS','SH','PC','TH','ST','BC','KP'], 53):
                self.assertEqual(na['spelers'][index][key], voor['spelers'][index][key])

    def test_tribunes(self):
        managers = {n: rows['manager_0'][0] for n, rows in self.saves.items()}
        for old, new in [(11, 12), (12, 13)]:
            voor, na = managers[old], managers[new]
            omzet = sum((na[t+'_seizoenkaarten_verkocht'] - voor[t+'_seizoenkaarten_verkocht'])
                        * voor[t+'_seizoen'] for t in sg.TRIBUNES)
            self.assertEqual(omzet, na['seizoenkaarten_week'])
        match = managers[13]
        self.assertEqual(sum(match[t+'_bezoekers_0'] for t in sg.TRIBUNES), 30994)
        self.assertEqual(sum(match[t+'_entree_0'] for t in sg.TRIBUNES), match['entree_week'])

    def test_training(self):
        manager = self.saves[11]['manager_0'][0]
        self.assertEqual(manager['belasting'][:3], ['hoog', 'laag', 'normaal'])
        self.assertEqual(manager['trainingsschema'][:18],
                         [0,9,4,15,15,15,8,1,2,10,3,11,12,5,13,6,14,7])
        self.assertEqual(manager['weekprogramma'][0],
                         ['corners','conditie','passen']+['individueel']*3)
        self.assertEqual(self.saves[9]['spelers'], self.saves[11]['spelers'])
        for index, key in enumerate(['TA','PS','SH','PC','TH','ST','BC','KP'], 53):
            self.assertEqual(manager['doelen'][index-51], key)
            values = [self.saves[n]['spelers'][index][key] for n in (11,12,13)]
            self.assertEqual([x-values[0] for x in values], [0,0,0] if key=='BC' else [0,2,3])

    def test_wedstrijd(self):
        rows = list(history.matches(self.raw['.MCH']))
        teams = {r['clubindex']: r for r in rows}
        self.assertEqual(len(rows), 114)
        for r in rows:
            other = teams[r['tegenstander']]
            self.assertEqual(r['clubindex'], other['tegenstander'])
            self.assertEqual(r['balbezit']+other['balbezit'], 100)
        for club, expected in [(1,(0,6,2,1,1,35)), (61,(1,2,1,2,6,65))]:
            self.assertEqual(tuple(teams[club][k] for k in
                ('goals','schoten','op_doel','vrije_trappen','corners','balbezit')), expected)

    def test_transfers(self):
        before, after = [self.saves[n]['spelers'] for n in (11,13)]
        moves = {i: p['clubcode']-1 for i,p in enumerate(after)
                 if p['clubcode'] != before[i]['clubcode']}
        self.assertEqual(len(moves), 97)
        self.assertEqual(moves, {r['spelerindex']: r['eerste_clubindex']
                                 for r in history.player_history(self.raw['.PHS'])})


if __name__ == '__main__':
    unittest.main()
