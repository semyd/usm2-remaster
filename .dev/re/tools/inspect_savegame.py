"""Inspect English USM2 v1.07 saves. Write results to standard output only."""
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
DB = {'players': ('PLAYERN', 28), 'clubs': ('TEAMN', 20), 'advertising': ('ADVERT', 14)}
NAMES = {0: 'manager_count', 1: 'manager_index', 10: 'clubs',
         48: 'advertising', 52: 'match_stats'}
# Five price groups at 420-byte intervals.
STANDS = ('terrace', 'covered_terrace', 'seating', 'covered_seating', 'box')
PRICES = [
    (63 + 420 * group + 4 * column, 1, 4, f'{stand}_{rate}')
    for group, stand in enumerate(STANDS)
    for column, rate in enumerate(('league', 'cup', 'season'))
]

# First visible home fixture. Later entries in these series
# still need to be checked against subsequent home games.
STAND_DATA = [
    (63 + 420 * group + extra, 1, 4, f'{stand}_{field}')
    for group, stand in enumerate(STANDS)
    for extra, field in [(12, 'season_tickets_sold'), (36, 'attendance_0'),
                         (228, 'gate_receipts_0')]
]

# Verified entries from Arsenal's weekly and seasonal accounts.
ACCOUNTS = {0xaf9c: 'gate_receipts', 0xafa4: 'player_wages', 0xafbc: 'other_costs',
          0xaffc: 'stadium_costs', 0xb00c: 'season_tickets', 0xb024: 'other_wages'}
ENTRIES = [(pos + extra, 1, 4, f'{name}_{period}')
             for pos, name in ACCOUNTS.items()
             for extra, period in [(0, 'week'), (4, 'season')]]
EXERCISES = ('corners', 'five_a_side', 'penalties', 'offside', 'passing',
              'defending', 'patterns', 'rest', 'free_kicks', 'fitness',
              'ball_skills', 'solo_runs', 'long_ball', 'attack',
              'set_pieces', 'individual')
TARGETS = ('none', 'KP', 'TA', 'PS', 'SH', 'PC', None, 'TH', 'ST', None, 'BC')
INTENSITY = ('low', 'normal', 'high')

# Relative offset, count, width and field name.
FIELDS = {
    'header': [(0, 1, 11, 'save_name'), (11, 1, 3, 'language'), (16, 1, 18, 'club'),
            (34, 10, 1, 'header_bytes'), (44, 1, 1, 'slot_byte'), (45, 3, 1, 'remaining_bytes')],
    'players': [(0, 1, 14, 'first_name'), (14, 1, 14, 'surname'),
                (28, 1, 1, 'age'), (32, 1, 2, 'club_code'),
                (36, 1, 4, 'weekly_wage'), (40, 1, 2, 'contract_weeks'),
                (62, 1, 1, 'form')] + [
        (123+i, 1, 1, label) for i, label in enumerate(
            ('KP', 'TA', 'PS', 'SH', 'PC', 'FT', 'TH', 'ST', 'value_131', 'BC', 'value_133'))],
    'clubs': [(0, 1, 20, 'club'), (20, 1, 20, 'manager'), (60, 1, 20, 'stadium')],
    'advertising': [(0, 1, 14, 'company')],
    'manager': PRICES + STAND_DATA + ENTRIES + [
        (27, 1, 4, 'current_account'), (35, 1, 4, 'savings_account'),
        (39, 1, 4, 'overdraft_limit'), (0xb0b0, 1, 4, 'loan'),
        (0xb0bc, 28, 1, 'training_target'), (0xb260, 28, 1, 'intensity'),
        (0xb557, 42, 1, 'training_schedule'), (0xb581, 16, 1, 'training_scores'),
        (2355, 1, 4, 'free_school_tickets'),
        (0xdc9, 10, 1, 'facilities'), (0xdd3, 8, 1, 'stand_flags'),
        (0xddb, 8, 2, 'capacity'), (0xdeb, 8, 2, 'construction_weeks')],
    'match_stats': [(i, 1, 1, key) for i, key in enumerate(
        ['off_target', 'on_target', 'free_kicks', 'corners', 'possession'], 4)]
}


def layout():
    elf = ELF.read_bytes()
    if hashlib.sha256(elf).hexdigest() != HASH:
        raise ValueError('Unknown ELF version')
    rows = [('header', 48, 1, None), ('players', 144, 4500, None)]
    for i in range(193):
        addr, width, count = struct.unpack_from('<III', elf, 0xd7e44 + 12*i)
        if addr == 0xffffffff:
            break
        name = f'manager_{i-2}' if 2 <= i <= 9 else NAMES.get(i, f'table_{i}')
        rows.append((name, width, count, hex(addr)))
    rows.append(('end_marker', 4, 1, None))
    pos = 0
    blocks = []
    for name, width, count, addr in rows:
        end = pos + width*count
        blocks.append(dict(block=name, start=pos, end=end, width=width,
                           count=count, address=addr))
        pos = end
    if i != 192 or pos != SIZE:
        raise ValueError('Inconsistent save layout')
    return blocks


def read(path):
    data = path.read_bytes()
    if len(data) != SIZE or data[-4:] != bytes.fromhex('78563412'):
        raise ValueError(f'{path}: invalid length or end marker')
    return data


def fields(name, width):
    key = 'manager' if name.removeprefix('manager_').isdigit() else name
    return FIELDS.get(key, [(0, 1, width, name)] if width <= 4 else [])


def decode(name, record):
    result = {}
    for offset, n, size, key in fields(name, len(record)):
        raw = record[offset:offset+n*size]
        if size > 4 or key == 'language':
            result[key] = raw.split(b'\0')[0].decode('cp850')
        else:
            values = [int.from_bytes(raw[i:i+size], 'little',
                                     signed=key in ('current_account', 'contract_weeks', 'club_code')) for i in range(0, len(raw), size)]
            result[key] = values if n > 1 else values[0]
    if name.removeprefix('manager_').isdigit() and any(record):
        result['targets'] = [TARGETS[x & 15] if (x & 15) < len(TARGETS) else None
                            for x in result['training_target']]
        result['workload'] = [INTENSITY[x] if x < 3 else None for x in result['intensity']]
        schema = [EXERCISES[x] if x < 16 else None for x in result['training_schedule']]
        result['weekly_schedule'] = [schema[i:i+6] for i in range(0, 42, 6)]
    return result


def inspect(data, blocks):
    report = {'sha256': hashlib.sha256(data).hexdigest(), 'blocks': [], 'data': {}}
    for block in blocks:
        name, width = block['block'], block['width']
        raw = data[block['start']:block['end']]
        row = dict(block, nonzero=len(raw)-raw.count(0))
        if name in DB:
            file, length = DB[name]
            ref = (GAME / (file+'.DAT')).read_bytes()
            if len(ref) != len(raw):
                raise ValueError(f'Unexpected size of {file}.DAT')
            row['matching_names'] = sum(raw[i:i+length] == ref[i:i+length]
                                      for i in range(0, len(raw), width))
            row['matching_records'] = sum(raw[i:i+width] == ref[i:i+width]
                                        for i in range(0, len(raw), width))
        if name in FIELDS or name.removeprefix('manager_').isdigit() or name in ('manager_index', 'manager_count'):
            report['data'][name] = [decode(name, raw[i:i+width])
                                        for i in range(0, len(raw), width)]
        report['blocks'].append(row)
    return report


def differences(a, b, blocks):
    for block in blocks:
        name, start, end, width = (block[k] for k in ('block', 'start', 'end', 'width'))
        if a[start:end] == b[start:end]:
            continue
        for pos in range(start, end):
            if a[pos] == b[pos]:
                continue
            index, rel = divmod(pos-start, width)
            label = 'unknown'
            for off, count, size, key in fields(name, width):
                if off <= rel < off+size*count:
                    label = key if count == 1 else f'{key}[{(rel-off)//size}]'
                    break
            yield dict(block=name, record=index, field=label, relative=rel,
                       position=pos, old=a[pos], new=b[pos])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('save', type=Path)
    parser.add_argument('other', type=Path, nargs='?')
    parser.add_argument('--format', choices=['text', 'json', 'csv'], default='text')
    args = parser.parse_args()
    try:
        blocks = layout()
        a = read(args.save)
        if args.other:
            rows = list(differences(a, read(args.other), blocks))
            report = {'differences': rows}
            keys = 'block record field relative position old new'
        else:
            report = inspect(a, blocks)
            rows = report['blocks']
            keys = 'block start end width count address nonzero matching_names matching_records'
    except (OSError, ValueError) as error:
        parser.error(str(error))
    if args.format == 'json':
        json.dump(report, sys.stdout, ensure_ascii=False, indent=2)
        print()
    elif args.format == 'csv':
        writer = csv.DictWriter(sys.stdout, fieldnames=keys.split())
        writer.writeheader()
        writer.writerows(rows)
    elif args.other:
        print(len(rows), 'different bytes')
        for row in rows[:50]:
            print(row)
    else:
        print(report['data']['header'][0])
        print(len(rows), 'blocks,', SIZE, 'bytes')
        for row in rows:
            if row['block'] in DB:
                print(row)
        print('Managers:', report['data']['manager_count'][0]['manager_count'])


if __name__ == '__main__':
    main()
