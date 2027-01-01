"""Repeat the engine and optional DOS checks without changing a browser save."""
import argparse
import hashlib
from pathlib import Path
import subprocess
import sys

TOOLS = Path(__file__).resolve().parent
SUITES = (
    "rooms building_rules development scouts transfers sales market cup_rules extratime_rules "
    "friendly_rules board_rules talk_rules phone_rules live_rules "
    "possession_rules throwins setpieces match_reports manager local tickets build258 history sponsor commentary engine_parity career_parity business"
).split()
EXE_SHA256 = "aa290eb01430c57b01336a5d82c2f1a0bcebf92cd5323ff3fe84a8727c404112"
# File offsets in the supplied English executable, separate from ELF addresses.
LABELS = {
    0xE8116: b"tribunal set the fee",
    0xED374: b"Are you saying",
    0xED3AA: b"get yourself the sack",
    0xED880: b"Not a Save Game file",
    0xED8B0: b"How many players?",
    0xEDC80: b"Character",
    0xEDCC0: b"Resign",
    0xEDFA8: b"Player Retirements",
    0xEDFC7: b"You have been approached",
    0xEDFF3: b"Your contract has expired",
    0xEE04C: b"So you are forced to retire",
}


def check_dos(root):
    for name in ("USM2E.EXE", "ENG/USM2E.EXE"):
        data = (root / ".dev/game" / name).read_bytes()
        if hashlib.sha256(data).hexdigest() != EXE_SHA256:
            raise SystemExit(f"Unexpected DOS revision in {name}")
        for offset, label in LABELS.items():
            if not data.startswith(label, offset):
                raise SystemExit(f"Unexpected label in {name} at {offset:#x}")
        print(f"PASS {name} fingerprint and {len(LABELS)} labels", flush=True)
    for script in ("test_inspect_savegame.py", "check_market.py"):
        subprocess.run([sys.executable, "-B", TOOLS / script], cwd=root, check=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dos", action="store_true", help="Also check private DOS fixtures")
    parser.add_argument("--careers", action="store_true", help="Also simulate two 20-season careers")
    args = parser.parse_args()
    root = TOOLS.parents[2]
    if args.dos:
        check_dos(root)
    else:
        print("SKIP private DOS checks", flush=True)
    for suite in SUITES:
        subprocess.run(["node", TOOLS / f"test_{suite}.cjs", root], cwd=root, check=True)
        print(f"PASS {suite}", flush=True)
    if args.careers:
        for club in ("0", "2"):
            subprocess.run(["node", TOOLS / "test_career.cjs", "20", club, root],
                           cwd=root, check=True)
            print(f"PASS 20 seasons with club {club}", flush=True)
    else:
        print("SKIP long careers", flush=True)


if __name__ == "__main__":
    main()
