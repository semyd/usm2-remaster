"""Onderzoek Engelse USM2 v1.07-saves. Schrijft uitsluitend naar stdout."""
import argparse
import csv
import hashlib
import json
from pathlib import Path
import struct
import sys

DEV = Path(__file__).resolve().parents[2]
GAME = DEV / 'game'
ELF = DEV / 're/build/usm2e_full_flat.elf'
HASH = 'defb28e1fc61b8ffcd0c4c6a8803e50d67e8dafe597dd9d5edaf06760b805ef7'
SIZE = 1347636
DB = {'spelers': ('PLAYERN', 28), 'clubs': ('TEAMN', 20), 'reclame': ('ADVERT', 14)}
NAMES = {0: 'aantal_managers', 1: 'managerindex', 10: 'clubs',
         48: 'reclame', 52: 'wedstrijdstats'}
# Vijf prijsgroepen met een afstand van 420 bytes, zie savegames_round211.md.
TRIBUNES = ('staan', 'overdekt_staan', 'zit', 'overdekt_zit', 'loge')
PRIJZEN = [
    (63 + 420 * groep + 4 * kolom, 1, 4, f'{tribune}_{tarief}')
    for groep, tribune in enumerate(TRIBUNES)
    for kolom, tarief in enumerate(('competitie', 'beker', 'seizoen'))
]

# Eerste zichtbare thuiswedstrijd. De andere posities in de tijdreeksen
# zijn nog niet getoetst aan volgende thuiswedstrijden.
TRIBUNEGEGEVENS = [
    (63 + 420 * groep + extra, 1, 4, f'{tribune}_{veld}')
    for groep, tribune in enumerate(TRIBUNES)
    for extra, veld in [(12, 'seizoenkaarten_verkocht'), (36, 'bezoekers_0'),
                         (228, 'entree_0')]
]

# Gecontroleerde posten uit de week- en seizoensoverzichten van Arsenal.
POSTEN = {0xaf9c: 'entree', 0xafa4: 'spelerslonen', 0xafbc: 'overige_kosten',
          0xaffc: 'stadionkosten', 0xb00c: 'seizoenkaarten', 0xb024: 'overige_lonen'}
BOEKINGEN = [(pos + extra, 1, 4, f'{naam}_{periode}')
             for pos, naam in POSTEN.items()
             for extra, periode in [(0, 'week'), (4, 'seizoen')]]
OEFENINGEN = ('corners', 'vijf_tegen_vijf', 'penaltys', 'buitenspel', 'passen',
              'verdedigen', 'patronen', 'vrij', 'vrije_trappen', 'conditie',
              'balvaardigheid', 'soloacties', 'lange_bal', 'aanvallen',
              'spelhervattingen', 'individueel')
DOELEN = ('geen', 'KP', 'TA', 'PS', 'SH', 'PC', None, 'TH', 'ST', None, 'BC')
INTENSITEIT = ('laag', 'normaal', 'hoog')

# Relatieve offset, aantal waarden, breedte en veldnaam.
FIELDS = {
    'kop': [(0, 1, 11, 'savenaam'), (11, 1, 3, 'taal'), (16, 1, 18, 'club'),
            (34, 10, 1, 'kopbytes'), (44, 1, 1, 'slotbyte'), (45, 3, 1, 'restbytes')],
    'spelers': [(0, 1, 14, 'voornaam'), (14, 1, 14, 'achternaam'),
                (28, 1, 1, 'leeftijd'), (32, 1, 2, 'clubcode'),
                (36, 1, 4, 'weekloon'), (40, 1, 2, 'contractweken'),
                (62, 1, 1, 'vorm')] + [
        (123+i, 1, 1, label) for i, label in enumerate(
            ('KP', 'TA', 'PS', 'SH', 'PC', 'FT', 'TH', 'ST', 'waarde_131', 'BC', 'waarde_133'))],
    'clubs': [(0, 1, 20, 'club'), (20, 1, 20, 'trainer'), (60, 1, 20, 'stadion')],
    'reclame': [(0, 1, 14, 'bedrijf')],
    'manager': PRIJZEN + TRIBUNEGEGEVENS + BOEKINGEN + [
        (27, 1, 4, 'betaalrekening'), (35, 1, 4, 'spaarrekening'),
        (39, 1, 4, 'roodstandlimiet'), (0xb0b0, 1, 4, 'lening'),
        (0xb0bc, 28, 1, 'trainingsdoel'), (0xb260, 28, 1, 'intensiteit'),
        (0xb557, 42, 1, 'trainingsschema'), (0xb581, 16, 1, 'trainingsscores'),
        (2355, 1, 4, 'gratis_schoolkaarten'),
        (0xdc9, 10, 1, 'voorzieningen'), (0xdd3, 8, 1, 'tribunevlaggen'),
        (0xddb, 8, 2, 'capaciteit'), (0xdeb, 8, 2, 'bouwweken')],
    'wedstrijdstats': [(i, 1, 1, key) for i, key in enumerate(
        ['naast', 'op_doel', 'vrije_trappen', 'corners', 'balbezit'], 4)]
}


def layout():
    elf = ELF.read_bytes()
    if hashlib.sha256(elf).hexdigest() != HASH:
        raise ValueError('Onbekende ELF-versie')
    rows = [('kop', 48, 1, None), ('spelers', 144, 4500, None)]
    for i in range(193):
        addr, width, count = struct.unpack_from('<III', elf, 0xd7e44 + 12*i)
        if addr == 0xffffffff:
            break
        name = f'manager_{i-2}' if 2 <= i <= 9 else NAMES.get(i, f'tabel_{i}')
        rows.append((name, width, count, hex(addr)))
    rows.append(('slotcode', 4, 1, None))
    pos = 0
    blocks = []
    for name, width, count, addr in rows:
        end = pos + width*count
        blocks.append(dict(blok=name, start=pos, einde=end, breedte=width,
                           aantal=count, adres=addr))
        pos = end
    if i != 192 or pos != SIZE:
        raise ValueError('Inconsistente opslagtabel')
    return blocks


def read(path):
    data = path.read_bytes()
    if len(data) != SIZE or data[-4:] != bytes.fromhex('78563412'):
        raise ValueError(f'{path}: ongeldige lengte of slotcode')
    return data


def fields(name, width):
    key = 'manager' if name.startswith('manager_') else name
    return FIELDS.get(key, [(0, 1, width, name)] if width <= 4 else [])


def decode(name, record):
    result = {}
    for offset, n, size, key in fields(name, len(record)):
        raw = record[offset:offset+n*size]
        if size > 4 or key == 'taal':
            result[key] = raw.split(b'\0')[0].decode('cp850')
        else:
            values = [int.from_bytes(raw[i:i+size], 'little',
                                     signed=key in ('betaalrekening', 'contractweken', 'clubcode')) for i in range(0, len(raw), size)]
            result[key] = values if n > 1 else values[0]
    if name.startswith('manager_') and any(record):
        result['doelen'] = [DOELEN[x & 15] if (x & 15) < len(DOELEN) else None
                            for x in result['trainingsdoel']]
        result['belasting'] = [INTENSITEIT[x] if x < 3 else None for x in result['intensiteit']]
        schema = [OEFENINGEN[x] if x < 16 else None for x in result['trainingsschema']]
        result['weekprogramma'] = [schema[i:i+6] for i in range(0, 42, 6)]
    return result


def inspect(data, blocks):
    report = {'sha256': hashlib.sha256(data).hexdigest(), 'blokken': [], 'gegevens': {}}
    for block in blocks:
        name, width = block['blok'], block['breedte']
        raw = data[block['start']:block['einde']]
        row = dict(block, niet_nul=len(raw)-raw.count(0))
        if name in DB:
            file, length = DB[name]
            ref = (GAME / (file+'.DAT')).read_bytes()
            if len(ref) != len(raw):
                raise ValueError(f'Onverwachte grootte van {file}.DAT')
            row['gelijke_namen'] = sum(raw[i:i+length] == ref[i:i+length]
                                      for i in range(0, len(raw), width))
            row['gelijke_records'] = sum(raw[i:i+width] == ref[i:i+width]
                                        for i in range(0, len(raw), width))
        if name in FIELDS or name.startswith('manager_') or name in ('managerindex', 'aantal_managers'):
            report['gegevens'][name] = [decode(name, raw[i:i+width])
                                        for i in range(0, len(raw), width)]
        report['blokken'].append(row)
    return report


def differences(a, b, blocks):
    for block in blocks:
        name, start, end, width = (block[k] for k in ('blok', 'start', 'einde', 'breedte'))
        if a[start:end] == b[start:end]:
            continue
        for pos in range(start, end):
            if a[pos] == b[pos]:
                continue
            index, rel = divmod(pos-start, width)
            label = 'onbekend'
            for off, count, size, key in fields(name, width):
                if off <= rel < off+size*count:
                    label = key if count == 1 else f'{key}[{(rel-off)//size}]'
                    break
            yield dict(blok=name, record=index, veld=label, relatief=rel,
                       positie=pos, oud=a[pos], nieuw=b[pos])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('save', type=Path)
    parser.add_argument('andere', type=Path, nargs='?')
    parser.add_argument('--format', choices=['tekst', 'json', 'csv'], default='tekst')
    args = parser.parse_args()
    try:
        blocks = layout()
        a = read(args.save)
        if args.andere:
            rows = list(differences(a, read(args.andere), blocks))
            report = {'verschillen': rows}
            keys = 'blok record veld relatief positie oud nieuw'
        else:
            report = inspect(a, blocks)
            rows = report['blokken']
            keys = 'blok start einde breedte aantal adres niet_nul gelijke_namen gelijke_records'
    except (OSError, ValueError) as error:
        parser.error(str(error))
    if args.format == 'json':
        json.dump(report, sys.stdout, ensure_ascii=False, indent=2)
        print()
    elif args.format == 'csv':
        writer = csv.DictWriter(sys.stdout, fieldnames=keys.split())
        writer.writeheader()
        writer.writerows(rows)
    elif args.andere:
        print(len(rows), 'afwijkende bytes')
        for row in rows[:50]:
            print(row)
    else:
        print(report['gegevens']['kop'][0])
        print(len(rows), 'blokken,', SIZE, 'bytes')
        for row in rows:
            if row['blok'] in DB:
                print(row)
        print('Managers:', report['gegevens']['aantal_managers'][0]['aantal_managers'])


if __name__ == '__main__':
    main()
