#!/usr/bin/env python3
"""
Auto-sync script for 'Kon Banel Pragatisheel Shetkari? - KRISHITHON 2026'
Scans the `audio/` directory for all `.mp3` files and automatically maps them
to the 94 required keys in `manifest.json` and `audio/manifest.json` —
without requiring manual file renaming (handles raw ElevenLabs / AI Studio names,
`(1)`, `_2` suffixes, or standard `<key>.mp3` filenames).
"""

import json
import os
import re

AUDIO_DIR = "audio"
ROOT_MANIFEST = "manifest.json"
AUDIO_MANIFEST = os.path.join(AUDIO_DIR, "manifest.json")

# All 94 required keys
ALL_KEYS = [
    "welcome", "hotseat_intro",
    "pre_2", "pre_3", "pre_4", "pre_5", "pre_6", "pre_7", "pre_8",
    "pre_9", "pre_10", "pre_11", "pre_12", "pre_13", "pre_14", "pre_15",
    "sec_20", "sec_10",
    "lock_A", "lock_B", "lock_C", "lock_D",
    "correct_1", "correct_2", "correct_3", "correct_safe", "correct_grand",
    "wrong", "timeout", "quit",
    "ll_5050", "ll_poll", "ll_expert", "ll_flip",
] + [f"q_grp{i:02d}" for i in range(1, 16)]   + [f"r_grp{i:02d}" for i in range(1, 16)]   + [f"q_oni{i:02d}" for i in range(1, 16)]   + [f"r_oni{i:02d}" for i in range(1, 16)]

# Known raw filename prefixes / timestamps / Marathi snippet signatures -> key
SIGNATURE_RULES = [
    # Grapes Q 10-15
    ("द्राक्ष _2026-12-03T04_51_27", "q_grp10"),
    ("द्राक्ष _2026-12-03T05_05_29 (1)", "q_grp12"),
    ("द्राक्ष _2026-12-03T05_05_29", "q_grp11"),
    ("द्राक्ष _2026-12-03T05_05_40", "q_grp13"),
    ("द्राक्षे_2026-12-03T05_06_13", "q_grp14"),
    ("काढणीनंत_2026-12-03T05_05_44", "q_grp15"),

    # Grapes R 06-15
    ("बरोबर _2026-12-03T05_00_23", "r_grp06"),
    ("अचूक उत्_2026-12-03T05_00_52", "r_grp07"),
    ("अगद_2026-12-03T05_00_22", "r_grp08"),
    ("अचूक उत्_2026-12-03T05_00_51", "r_grp09"),
    ("अगद_2026-12-03T05_00_31", "r_grp10"),
    ("बरोबर _2026-12-03T05_13_32", "r_grp11"),
    ("अचूक उत्_2026-12-03T05_13_19", "r_grp12"),
    ("अगदी योग_2026-12-03T05_13_19", "r_grp13"),
    ("अचूक उ_2026-12-03T05_13_05", "r_grp14"),
    ("अगद_2026-12-03T05_13_06", "r_grp15"),

    # Onion Q 01-15
    ("महाराष्ट_2026-12-03T05_18_36", "q_oni01"),
    ("कांद्याच_2026-12-03T05_18_31", "q_oni02"),
    ("कांदा पि_2026-12-03T05_18_37", "q_oni03"),
    ("काढणीनंत_2026-12-03T05_18_45", "q_oni04"),
    ("कांदा चा_2026-12-03T05_18_31", "q_oni05"),
    ("कांदा पि_2026-12-03T05_29_44", "q_oni06"),
    ("कांदा ला_2026-12-03T05_29_32", "q_oni07"),
    ("कांदा पि_2026-12-03T05_29_39", "q_oni08"),
    ("कांदा का_2026-12-03T05_30_00", "q_oni09"),
    ("बाजारपेठ_2026-12-03T05_29_34", "q_oni10"),
    ("कांदा ला_2026-12-03T05_40_26", "q_oni11"),
    ("कांदा पि_2026-12-03T05_40_41", "q_oni12"),
    ("कांदा शे_2026-12-03T05_40_27", "q_oni13"),
    ("कांदा का_2026-12-03T05_40_34", "q_oni14"),
    ("कांदा चा_2026-12-03T05_40_39", "q_oni15"),

    # Onion R 01-15
    ("बरोबर _2026-12-03T05_22_17", "r_oni01"),
    ("अचूक उत्_2026-12-03T05_22_12", "r_oni02"),
    ("अगदी योग_2026-12-03T05_22_26", "r_oni03"),
    ("अचूक उ_2026-12-03T05_22_12", "r_oni04"),
    ("अगद_2026-12-03T05_22_16", "r_oni05"),
    ("बरोबर _2026-12-03T05_37_26", "r_oni06"),
    ("अचूक उत्_2026-12-03T05_37_31", "r_oni07"),
    ("अगदी योग_2026-12-03T05_37_32", "r_oni08"),
    ("अचूक उ_2026-12-03T05_37_44", "r_oni09"),
    ("अगद_2026-12-03T05_37_38", "r_oni10"),
    ("बरोबर _2026-12-03T05_48_39", "r_oni11"),
    ("अचूक उत्_2026-12-03T05_48_48", "r_oni12"),
    ("अगदी योग_2026-12-03T05_48_38", "r_oni13"),
    ("अचूक उ_2026-12-03T05_48_42", "r_oni14"),
    ("अगद_2026-12-03T05_48_53", "r_oni15"),

    # Core pre_3..pre_8 raw filenames from earlier session
    ("खूप छा_2026-12-02T14_03_47", "pre_3"),
    ("अप्_2026-12-02T14_25_35", "pre_5"),
    ("कमाल _2026-12-02T14_25_06", "pre_6"),
    ("खूप_2026-12-02T14_25_06", "pre_7"),
    ("प्रत्य_2026-12-02T14_25_21", "pre_8"),
]

# Normalize helper: strips `(1)`, `(2)`, `_2`, `_3` before `.mp3` for matching
def clean_stem(filename: str) -> str:
    stem = os.path.splitext(filename)[0]
    stem = re.sub(r"(\s*\(\d+\)|_\d+)$", "", stem)
    return stem.strip()

def main():
    existing_files = {}
    if os.path.exists(ROOT_MANIFEST):
        with open(ROOT_MANIFEST, "r", encoding="utf-8") as f:
            data = json.load(f)
            if isinstance(data, dict) and isinstance(data.get("files"), dict):
                existing_files.update(data["files"])

    # Set defaults for any missing keys
    mapped = {}
    for k in ALL_KEYS:
        default_name = f"{k.lower()}.mp3" if k.startswith("lock_") else f"{k}.mp3"
        mapped[k] = existing_files.get(k, f"{AUDIO_DIR}/{default_name}")

    if os.path.isdir(AUDIO_DIR):
        mp3s = sorted([fn for fn in os.listdir(AUDIO_DIR) if fn.lower().endswith(".mp3")])
        lower_key_lookup = {k.lower(): k for k in ALL_KEYS}

        for fn in mp3s:
            stem = clean_stem(fn)
            # 1. Exact or suffix-stripped key match (e.g., q_grp01.mp3, q_grp01_2.mp3, lock_a.mp3)
            if stem.lower() in lower_key_lookup:
                key = lower_key_lookup[stem.lower()]
                mapped[key] = f"{AUDIO_DIR}/{fn}"
                continue

            # 2. Match against known raw filename signatures (handles _2 or (1) automatically)
            for sig, key in SIGNATURE_RULES:
                if sig in fn:
                    mapped[key] = f"{AUDIO_DIR}/{fn}"
                    break

    manifest_out = {
        "meta": {
            "title": "कोण बनेल प्रगतशील शेतकरी? — KRISHITHON 2026",
            "enabled_crops": ["grapes", "onion"],
            "disabled_crops": ["pomegranate", "sugarcane", "soybean", "cotton"],
            "auto_synced": True,
            "total_audio_files": len(mapped)
        },
        "files": mapped
    }

    with open(ROOT_MANIFEST, "w", encoding="utf-8") as f:
        json.dump(manifest_out, f, ensure_ascii=False, indent=2)

    os.makedirs(AUDIO_DIR, exist_ok=True)
    with open(AUDIO_MANIFEST, "w", encoding="utf-8") as f:
        json.dump(manifest_out, f, ensure_ascii=False, indent=2)

    # Report status
    present = sum(1 for v in mapped.values() if os.path.exists(v))
    print(f"Synced {len(mapped)} keys in manifest.json ({present}/{len(mapped)} MP3 files currently present in {AUDIO_DIR}/).")

if __name__ == "__main__":
    main()
