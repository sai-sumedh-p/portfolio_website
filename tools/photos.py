"""Fill the Photos page from the website-photos folder on the Desktop.

    python tools/photos.py

Every folder below becomes one group on the page. The file name becomes the caption, so
"receiving-the-award.jpg" shows as "Receiving the award". Start a name with a number
("1-on-stage.jpg") to choose the order. Needs Pillow; HEIC photos also need pillow-heif.
"""
import json
import re
import shutil
import sys
from pathlib import Path

from PIL import Image, ImageOps

try:
    from pillow_heif import register_heif_opener
    register_heif_opener()
except ImportError:
    pass

SITE = Path(__file__).resolve().parent.parent
SOURCE = Path(sys.argv[1]) if len(sys.argv) > 1 else Path.home() / "Desktop" / "website-photos" / "3-photos"
OUT = SITE / "media" / "photos"
MAX_VIDEO_MB = 12

GROUPS = [  # folder, tab, title, about
    ("1-nitiquest-2026", "Competitions", "NitiQuest 2026", "Top 2 of 1,400+ teams, and Best Idea in Automation and Robotics."),
    ("2-icsrf-2025", "Competitions", "ICSRF 2025 Hackathon", "2nd place, with a 3D-printed medical kiosk prototype."),
    ("3-amrita-hackathon", "Competitions", "Amrita Hackathon", "1st prize for technical innovation."),
    ("4-inspire-manak", "Awards", "INSPIRE-MANAK", "Government of India innovation grant for automatic high-beam control."),
    ("5-lab-and-workshop", "Workshop", "Lab and Workshop", "Building, soldering, printing and testing."),
    ("6-leadership", "Leadership", "Leadership", "Sainik School Kodagu, the Atal Tinkering Lab and Amrita."),
    ("7-ncc", "Leadership", "NCC", "A Grade in both the A and B certificates."),
    ("8-sports", "Sports", "Sports", "Football, kabaddi and more."),
]


def caption(path):
    words = re.sub(r"^\d+[-_ ]+", "", path.stem).replace("-", " ").replace("_", " ").strip()
    return words[:1].upper() + words[1:]


def add_photo(path, name):
    image = ImageOps.exif_transpose(Image.open(path)).convert("RGB")  # also drops location data
    large, small = image.copy(), image.copy()
    large.thumbnail((1800, 1800), Image.LANCZOS)
    small.thumbnail((720, 900), Image.LANCZOS)
    large.save(OUT / f"{name}.webp", quality=82, method=6)
    small.save(OUT / f"{name}-small.webp", quality=78, method=6)
    return {"src": f"media/photos/{name}.webp", "thumb": f"media/photos/{name}-small.webp",
            "w": small.width, "h": small.height, "caption": caption(path)}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.iterdir():
        old.unlink()
    result = []
    for folder, kind, title, about in GROUPS:
        items = []
        files = sorted((SOURCE / folder).glob("*")) if (SOURCE / folder).is_dir() else []
        for number, path in enumerate(files, 1):
            name, ext = f"{folder[2:]}-{number}", path.suffix.lower()
            try:
                if ext in (".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif"):
                    items.append(add_photo(path, name))
                elif ext == ".mp4":
                    size = path.stat().st_size / 1e6
                    if size > MAX_VIDEO_MB:
                        print(f"SKIPPED {path.name}: {size:.0f} MB. Ask for it to be compressed first.")
                        continue
                    shutil.copy(path, OUT / f"{name}.mp4")
                    items.append({"src": f"media/photos/{name}.mp4", "video": True, "w": 16, "h": 9, "caption": caption(path)})
            except Exception as error:
                print(f"SKIPPED {path.name}: {error}")
        print(f"{title}: {len(items)}")
        result.append({"title": title, "kind": kind, "about": about, "folder": folder, "items": items})
    (OUT / "photos.json").write_text(json.dumps(result, indent=1, ensure_ascii=False), encoding="utf-8")


if __name__ == "__main__":
    main()
