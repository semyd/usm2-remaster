"""Engelse USM2 v1.07-historie uitpakken of wedstrijdrecords als JSON tonen."""
import argparse
import json
from pathlib import Path
import struct
import sys

SIZES = {'.MCH': 1410240, '.PHS': 3604500, '.THS': 45600}


def unpack(data, expected):
    """Elke bloklengte omvat beide lengtewoorden en de twee herhaalbytes."""
    if len(data) < 4 or int.from_bytes(data[:4], 'little') != expected:
        raise ValueError('Onjuiste uitgepakte bestandsgrootte')
    out = bytearray()
    pos = 4
    while pos < len(data):
        if pos + 10 > len(data):
            raise ValueError('Onvolledige blokkop')
        size, packed, first, second = struct.unpack_from('<IIBB', data, pos)
        end = pos + packed
        limit = len(out) + size
        if not 0 < size <= 200000 or limit > expected or packed < 11 or end > len(data):
            raise ValueError(f'Ongeldige bloklengte bij {pos}')
        pos += 10
        while pos < end:
            kind, length = divmod(data[pos], 64)
            pos += 1
            length += 1
            needed = (1, 0, 0, length)[kind]
            if pos + needed > end or len(out) + length > limit:
                raise ValueError(f'Reeks buiten blok bij {pos-1}')
            if kind == 3:
                out.extend(data[pos:pos+length])
            else:
                value = data[pos] if kind == 0 else (first if kind == 1 else second)
                out.extend(bytes([value]) * length)
            pos += needed
        if len(out) != limit:
            raise ValueError('Onvolledig uitgepakt blok')
    if len(out) != expected:
        raise ValueError('Onvolledig uitgepakt bestand')
    return bytes(out)


def matches(raw):
    for offset in range(0, len(raw), 65):
        row = raw[offset:offset+65]
        if not any(row):
            continue
        period, club = divmod(offset // 65, 226)
        opponent = int.from_bytes(row[:2], 'little', signed=True)
        yield dict(blok=period, clubindex=club, tegenstandercode=opponent,
                   tegenstander=opponent if opponent >= 0 else -1-opponent,
                   clubbyte=row[2], goals=row[3], schoten=row[4]+row[5],
                   naast=row[4], op_doel=row[5], vrije_trappen=row[6],
                   corners=row[7], balbezit=row[8])


def player_history(raw):
    """Alleen de eerste vermelding is getoetst aan de gemeten transfers."""
    for index in range(4500):
        row = raw[index*801:(index+1)*801]
        if any(row):
            yield dict(spelerindex=index, tellerbyte=row[0], eerste_clubindex=row[721],
                       mogelijk_bedrag=int.from_bytes(row[561:565], 'little'))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('bestand', type=Path)
    parser.add_argument('--raw', action='store_true', help='Geef binaire inhoud op stdout')
    args = parser.parse_args()
    ext = args.bestand.suffix.upper()
    if ext not in SIZES:
        parser.error('Verwacht .MCH, .PHS of .THS')
    try:
        raw = unpack(args.bestand.read_bytes(), SIZES[ext])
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
