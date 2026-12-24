"""Loads the starting content (copied from the old website) into empty tables.

    python seed.py

Safe to run twice: tables and settings that already have data are left alone.
"""
import json
from pathlib import Path

from models import COLLECTIONS, SETTINGS
from store import store


def run() -> list[str]:
    data = json.loads((Path(__file__).parent / "seed" / "content.json").read_text(encoding="utf-8"))
    done = []
    for name, model in COLLECTIONS.items():
        if data.get(name) and not store.count(name):
            for i, item in enumerate(data[name]):
                store.insert(name, model.model_validate({**item, "position": i}).model_dump())
            done.append(name)
    saved = store.settings()
    for key, model in SETTINGS.items():
        if key not in saved:
            store.save_setting(key, model.model_validate(data["settings"][key]).model_dump())
            done.append(f"settings.{key}")
    return done


if __name__ == "__main__":
    print("Seeded:", ", ".join(run()) or "nothing, content already exists")
