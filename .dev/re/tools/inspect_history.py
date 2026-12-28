"""Unpack English USM2 v1.07 history or display match records as JSON."""
import argparse
import json
from pathlib import Path
import struct
import sys

SIZES = {'.MCH': 1410240, '.PHS': 3604500, '.THS': 45600}


def unpack(data, expected):
    """Each block length includes both length words and the two repeat bytes."""
    if len(data) < 4 or int.from_bytes(data[:4], 'little') != expected:
        raise ValueError('Incorrect uncompressed file size')
    out = bytearray()
    pos = 4
    while pos < len(data):
        if pos + 10 > len(data):
            raise ValueError('Incomplete block header')
        size, packed, first, second = struct.unpack_from('<IIBB', data, pos)
        end = pos + packed
        limit = len(out) + size
        if not 0 < size <= 200000 or limit > expected or packed < 11 or end > len(data):
            raise ValueError(f'Invalid block length at {pos}')
        pos += 10
        while pos < end:
            kind, length = divmod(data[pos], 64)
            pos += 1
            length += 1
            needed = (1, 0, 0, length)[kind]
            if pos + needed > end or len(out) + length > limit:
                raise ValueError(f'Run outside block at {pos-1}')
            if kind == 3:
                out.extend(data[pos:pos+length])
            else:
                value = data[pos] if kind == 0 else (first if kind == 1 else second)
                out.extend(bytes([value]) * length)
            pos += needed
        if len(out) != limit:
            raise ValueError('Incomplete decompressed block')
    if len(out) != expected:
        raise ValueError('Incomplete decompressed file')
    return bytes(out)


def matches(raw):
    for offset in range(0, len(raw), 65):
        row = raw[offset:offset+65]
        if not any(row):
            continue
        period, club = divmod(offset // 65, 226)
        opponent = int.from_bytes(row[:2], 'little', signed=True)
        yield dict(block=period, club_index=club, opponent_code=opponent,
                   opponent=opponent if opponent >= 0 else -1-opponent,
                   club_byte=row[2], goals=row[3], shots=row[4]+row[5],
                   off_target=row[4], on_target=row[5], free_kicks=row[6],
                   corners=row[7], possession=row[8])


def player_history(raw):
    """Only the first entry has been checked against observed transfers."""
    for index in range(4500):
        row = raw[index*801:(index+1)*801]
        if any(row):
            yield dict(player_index=index, count_byte=row[0], first_club_index=row[721],
                       possible_amount=int.from_bytes(row[561:565], 'little'))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('file', type=Path)
    parser.add_argument('--raw', action='store_true', help='Write binary data to standard output')
    args = parser.parse_args()
    ext = args.file.suffix.upper()
    if ext not in SIZES:
        parser.error('Expected .MCH, .PHS or .THS')
    try:
        raw = unpack(args.file.read_bytes(), SIZES[ext])
    except (ValueError, OSError) as exc:
        parser.error(str(exc))
    if args.raw:
        sys.stdout.buffer.write(raw)
    else:
        info = dict(type=ext, bytes=len(raw))
        if ext == '.MCH':
            info['records'] = list(matches(raw))
        elif ext == '.PHS':
            info['records'] = list(player_history(raw))
        print(json.dumps(info, indent=2))


if __name__ == '__main__':
    main()
