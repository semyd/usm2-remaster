"""Read-only cross-checks for the local English v1.07 analysis image and DOSBox saves."""
from collections import Counter
import struct
import inspect_savegame as sg

# layout() verifies the full image hash before we interpret fixed addresses.
blocks = sg.layout()
elf = sg.ELF.read_bytes()


def field(data, address):
    for block in blocks:
        if not block['adres']:
            continue
        start = block['start']
        offset = address - int(block['adres'], 16)
        if 0 <= offset < block['einde'] - start:
            return memoryview(data)[start + offset:block['einde']]
    raise ValueError(f'No save block for {address:#x}')


def words(data, address, count):
    return struct.unpack_from(f'<{count}i', field(data, address))


def code(address):
    return address - 0x10000 + 0x1000


def check_executable():
    thresholds = struct.unpack_from('<5i', elf, 0xb5000 + 0xc530)
    assert thresholds == (100, 90, 70, 50, 20)
    assert struct.unpack_from('<4I', elf, code(0x2c4b0)) == (0x2c9fe, 0x2cb0f, 0x2cba5, 0x2cd80)
    for address in (0x2ca3e, 0x6984b, 0x6fd34):
        # Compare the signed squad count to 16, then branch if greater.
        assert elf[code(address):code(address)+4] == bytes((131, 248, 16, 127)), hex(address)
    print("Three squad checks passed. Repeat bid thresholds:", thresholds[1:])


def check_saves():
    records = {}
    fixtures = sorted((sg.DEV / 're/build').glob('ronde21[012]/*.SVE'))
    if not fixtures:
        raise FileNotFoundError('Local DOSBox research saves from rounds 210–212 are required')
    comparisons = 0
    for path in fixtures:
        data = sg.read(path)
        clubs = field(data, 0x1c3810)
        counts = Counter(struct.unpack_from('<H', data, 48 + 144*i + 32)[0]-1 for i in range(4500))
        for club in range(114):
            assert counts[club] == clubs[246*club + 0xae], (path.name, club)
            comparisons += 1
        size, = words(data, 0x1c3668, 1)
        ids = words(data, 0x110d38, size)
        ages = field(data, 0x1132a0)[:size]
        assert len(set(ids)) == size and all(age <= 200 for age in ages)
        records[path.name] = dict(zip(ids, ages))
        if path.name == '15.SVE':
            print('Buyer caps in save 15:', words(data, 0x1c3590, 21))
    earlier, later = records['12.SVE'], records['13.SVE']
    kept = earlier.keys() & later.keys()
    assert kept and all(later[k] == min(200, earlier[k]+1) for k in kept)
    print(f'{comparisons} squad counts matched across {len(fixtures)} captures.')
    print(f'All {len(kept)} retained listings advanced by one tick between saves 12 and 13.')


if __name__ == '__main__':
    check_executable()
    check_saves()
