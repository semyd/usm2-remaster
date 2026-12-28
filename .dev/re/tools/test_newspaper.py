"""Vergelijk de krantenkop en stadionfoto uit de browsertest met de DOS-bron."""
from pathlib import Path
import sys
from PIL import Image, ImageChops
from pak2 import decode_pak2, load_palette

root = Path(__file__).resolve().parents[3]
game = root / ".dev/game"
pixels, _ = decode_pak2((game / "NEWS.PIC").read_bytes())
original = Image.frombytes("P", (640, 480), pixels)
original.putpalette(load_palette(game / "ALL.PAL", 4))
original = original.convert("RGB")
asset = Image.open(root / "assets/classic/news.png").convert("RGB")
screen = Image.open(Path(sys.argv[1]) / "sports-page.png").convert("RGB")
assert original.size == asset.size == screen.size
assert ImageChops.difference(original, asset).getbbox() is None
difference = ImageChops.difference(original, screen)
for name, box in [("SPORTS PAGE", (72, 87, 575, 168)), ("Stadionfoto", (167, 371, 380, 480))]:
    mismatch = difference.crop(box).getbbox()
    assert mismatch is None, (name, mismatch)
    print(name, "komt overeen met NEWS.PIC")
