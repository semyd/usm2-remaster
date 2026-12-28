#!/usr/bin/env python3
"""Reference decoder for the USM2 'PAK2' graphics container.

Derived from USM2E.EXE (Ghidra 12.2):
  FUN_0009fdb8  generic resource loader (checks 'P','A','K', reads version)
  FUN_0009fafc  PAK2 decoder
  FUN_0009fc10  buffered byte reader

Container layout (verified against USM2 graphics files):
  offset 0  : ASCII "PAK2"
  offset 4  : big-endian u32 total file size (equals len(file) in sample files)
  offset 8  : marker byte used by opcode class 1 (control bit pattern 01xxxxxx)
  offset 9  : marker byte used by opcode class 2 (control bit pattern 10xxxxxx)
  offset 10 : compressed stream, exactly (total_size - 10) bytes

Decoder (calls FUN_0009fafc with EAX=dest, EDX=10_000_000 output capacity):
  read control byte c; n = (c & 0x3f) + 1; op = c >> 6
    op == 0 (00xxxxxx): read one literal byte v; emit n copies of v
    op == 1 (01xxxxxx): emit n copies of marker40 (byte at offset 8)
    op == 2 (10xxxxxx): emit n copies of marker80 (byte at offset 9)
    op == 3 (11xxxxxx): copy n raw bytes from the stream to output
  Repeat until the compressed input is exhausted or output reaches 10,000,000
  bytes.  The progress callback FUN_0009cb5c is called every 2000 tokens in
  the original code and has no effect on decoded bytes.

Sample outputs:
  640x480 screens (.PIC) decode to exactly 307,200 bytes.
  TEXTFONT.BIT -> 224 bytes; POINTER.SPR -> 4,864 bytes; etc.
"""

from __future__ import annotations

import argparse
import struct
import sys
import zlib
from pathlib import Path

OUTPUT_CAPACITY = 10_000_000

# Per-screen palette indices into ALL.PAL (8 x 768-byte VGA palettes).
# Derived from the palette calls (FUN_000a1204, EAX = palette index) in
# USM2E.EXE and verified visually against the decoded frames:
#   mainscr  <- FUN_00037cf4 (state 1, EAX=3)
#   benchscr <- FUN_00051014 (state 2, EAX=1)
#   chairscr <- FUN_0004a10c (state 3, EAX=2)
#   manascr  <- FUN_00058ae0 (state 4, EAX=4)
#   bankscr  <- FUN_00034730 (state 5, EAX=0)
#   tv       <- FUN_000826c0 (state 6, EAX=4)
#   news     <- FUN_00010010 (state 7, EAX=4)
#   start    <- FUN_0007a454 (EAX=7)
#   title    <- startup screen (EAX=6 in FUN_00013640; verified visually)
#   match*   <- match screen setup (FUN_000892e0, EAX=5)
SCREEN_PALETTES = {
    "mainscr": 3,
    "benchscr": 1,
    "chairscr": 2,
    "manascr": 4,
    "bankscr": 0,
    "tv": 4,
    "news": 4,
    "start": 7,
    "title": 6,
    "matchscr": 5,
    "matchbar": 5,
    "matchice": 5,
    "matchmud": 5,
    "matchwet": 5,
}


class Pak2Error(Exception):
    pass


def decode_pak2(data: bytes, output_capacity: int = OUTPUT_CAPACITY) -> tuple[bytes, dict]:
    if len(data) < 10 or data[:4] != b"PAK2":
        raise Pak2Error("missing PAK2 magic or truncated header")
    total_size = int.from_bytes(data[4:8], "big")
    if total_size != len(data):
        raise Pak2Error(
            f"header size {total_size} does not equal file size {len(data)}"
        )
    marker40 = data[8]
    marker80 = data[9]
    remaining = total_size - 10
    pos = 10
    out = bytearray()
    tokens = 0
    truncated = False

    while remaining > 0:
        if len(out) >= output_capacity:
            truncated = True
            break
        control = data[pos]
        pos += 1
        remaining -= 1
        tokens += 1
        op = control >> 6
        count = (control & 0x3F) + 1

        if op == 3:  # literal copy
            if pos + count > len(data):
                raise Pak2Error("literal run overruns input")
            out += data[pos : pos + count]
            pos += count
            remaining -= count
        elif op == 0:  # RLE with a literal byte
            if pos >= len(data):
                raise Pak2Error("RLE value byte missing")
            value = data[pos]
            pos += 1
            remaining -= 1
            out += bytes([value]) * count
        elif op == 1:
            out += bytes([marker40]) * count
        else:  # op == 2
            out += bytes([marker80]) * count

        if len(out) > output_capacity:
            del out[output_capacity:]
            truncated = True
            break

    meta = {
        "total_size": total_size,
        "marker40": marker40,
        "marker80": marker80,
        "input_consumed": pos,
        "input_remaining": remaining,
        "tokens": tokens,
        "output_size": len(out),
        "truncated_at_capacity": truncated,
    }
    if remaining != 0:
        raise Pak2Error(
            f"input not fully consumed: {remaining} bytes remain "
            f"(output capacity reached)"
        )
    return bytes(out), meta


def load_palette(palette_path: Path, index: int) -> bytes:
    raw = palette_path.read_bytes()
    if len(raw) % 768 != 0:
        raise Pak2Error(f"palette size {len(raw)} is not a multiple of 768")
    count = len(raw) // 768
    if not (0 <= index < count):
        raise Pak2Error(f"palette index {index} out of range (0..{count - 1})")
    pal = bytearray(raw[index * 768 : (index + 1) * 768])
    if max(pal) <= 63:  # 6-bit VGA DAC values -> 8-bit
        for i, value in enumerate(pal):
            pal[i] = min(255, value * 4)
    return bytes(pal)


def write_indexed_png(path: Path, pixels: bytes, width: int, height: int, palette: bytes) -> None:
    if len(pixels) < width * height:
        raise Pak2Error(
            f"decoded payload has {len(pixels)} bytes, need {width * height}"
        )
    rgb = bytearray(width * height * 3)
    for i, index in enumerate(pixels[: width * height]):
        rgb[i * 3 : i * 3 + 3] = palette[index * 3 : index * 3 + 3]
    raw = bytearray()
    stride = width * 3
    for y in range(height):
        raw.append(0)
        raw += rgb[y * stride : (y + 1) * stride]

    def chunk(kind: bytes, payload: bytes) -> bytes:
        body = kind + payload
        return (
            struct.pack(">I", len(payload))
            + body
            + struct.pack(">I", zlib.crc32(body) & 0xFFFFFFFF)
        )

    png = (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0))
        + chunk(b"IDAT", zlib.compress(bytes(raw), 6))
        + chunk(b"IEND", b"")
    )
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(png)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--width", type=int, default=0)
    parser.add_argument("--height", type=int, default=0)
    parser.add_argument("--palette", type=Path)
    parser.add_argument("--palette-index", type=int, default=0)
    args = parser.parse_args()

    data, meta = decode_pak2(args.input.read_bytes())
    args.output.parent.mkdir(parents=True, exist_ok=True)
    if args.width and args.height and args.palette:
        palette = load_palette(args.palette, args.palette_index)
        write_indexed_png(args.output, data, args.width, args.height, palette)
    else:
        args.output.write_bytes(data)
    print(f"{args.input}: {len(data)} decoded bytes; {meta}")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Pak2Error as exc:
        print(f"error: {exc}", file=sys.stderr)
        raise SystemExit(1)
