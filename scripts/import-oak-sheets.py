"""Import Mewlax's Professor Oak Challenge spreadsheets into data/games/<pack>/oak.json.

Mewlax (r/ProfessorOak) allowed the use of their lists on the condition of credit
(THIRD_PARTY_NOTICES.md, the /tracker page of an Oak Challenge run). The lists are
read verbatim: sections, choice groups, optional groups, the "how to obtain" text and
the notes. Nothing is added by hand; the sheet's own "End of Part N - Total X" lines
are checked against what the import counts.

Usage: python scripts/import-oak-sheets.py <folder> [--write]
The folder holds gen1.xlsx ... gen9.xlsx and, for the ROM hacks, the guides'
text exports ek.txt, ie-normal.txt, rr40n.txt (File > Download > .txt).
Each workbook is the sheet's own export (File > Download > .xlsx, or
https://docs.google.com/spreadsheets/d/<id>/export?format=xlsx). Needs openpyxl.
"""
import json, os, re, sys
import openpyxl

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MASTER = "https://www.reddit.com/r/ProfessorOak/comments/bj6yeh/professor_oak_challenge_guides/"
SHEETS = {
    "gen1": "1_ZmtrLUmg2kMgAG2HSVTSQ4iH82CZuplxdWnnEFodh8",
    "gen2": "105SFEzpzkj54KwsB-CEI5qZgUGG1JW6xtcUMToHI3Cs",
    "gen3": "1dvi3u459QHWbtF22PHL6sFCgurG5iWOvsNpO8698urI",
    "gen4": "1IkSnZacXMXKAxvE5ll1MbRh-rkXQEhFLVdMoLQn2_mo",
    "gen5": "1CpZp4lAcOdxuE7aAXYGqmWNgHmPMPd7bM2yAe0RAWxk",
    "gen6": "1Wu2JQ_IAH0kffegBDU6QgOpANysinFxzX-YhkxamhE8",
    "gen7": "1YlMHKeFcf4iC-XIDvEQTginjwK3IW5zuisaM6zPD25s",
    "gen8": "1VW0RngK-fTej52qUps6qOwvJ4FJhPfox8IB2yTccSUQ",
    "gen9": "1YWtETY5-hM7oO0iIz2N5SUxkIOthnVUafM_mTkOnAks",
}
DOC = "https://docs.google.com/document/d/"
GUIDES = {
    "rb": DOC + "1gmp-piwpfUUyxnWULjQtB2m2lzWeYc-wwsXnnbyp_RY",
    "y": DOC + "1_ffM1uUOhfVgxkQfhe41qPq1KHZ_ISAzxnJtHt23u9M",
    "gs": DOC + "1fXwvGspNnlGn9fw-SAJxVyDjYxQ43TOV38sgWhbaIT8",
    "c": DOC + "1Np4qpfwQ_84w2jY5h8KPeIMJzxY-FOuV9SgSPexS70g",
    "rs": DOC + "11szWXYGe7h9SgX8LVKPs7EWHJ2SZeeaAR8__8tRuCCk",
    "e": DOC + "1cn5awGNEVZx3wuv-2EsIn3e746RfH5-Spm7mnP-_PxU",
    "frlg": DOC + "1KF_Qkn5YnPcYvSDVaI3mMhS8RgBsHRsXmbXWCzOhRk0",
    "dp": DOC + "1Edz1FjpUKoHiryD00rjHvvGTkirJaH6vb68vLRySYoI",
    "pt": DOC + "1rYii00OuCG3Ys0toeu7y7Gugic0EniQzK03zFXzN5fM",
    "hgss": DOC + "1Fd1eqnxnnD3hAKWN63hrxjBiw3JIyCiPevY11OvwmwQ",
    "bw": DOC + "1V1dGgjCvTF9W3dzTUxV9KO1vUxt3bMSvSc2NO0rG1uo",
    "b2w2": DOC + "1qLzI6tU-w3WlEVwaN2jUYYgu8Nbxg-xV61WDRB3PhWI",
    "xy": DOC + "14Ime4Qh17AsVsMhmxgUFvZfgsSxbDRA2acwQHM96sTg",
    "oras": DOC + "1u8_lKw95ldhijUSrMscC8DxLhW3NCwJJNsf3FLjs99E",
    "sm": DOC + "1tlxkuwjZdDna8UdFqH_fWxBReVEHcnrI_rY491kUFzA",
    "usum": DOC + "1yOrRqkXRwcGAbw7ijBWf0-TnoitcNT0X5ffYzvL1DdY",
    "swsh": DOC + "1T_uEmg2k18uBgD6dqSEzlRg1ER_rDO-jRng7Eru9mII",
    "bdsp": DOC + "13LtW4NzzboT2NqiXkN8kHfAeL8E8sTlo32M6E23nZOY",
    "sv": DOC + "1YPP8AQUN6Wbr7xhARJb5l2QzPkfmMGQDBMo9tjqR2wU",
}
# pack -> editions (key, label, workbook, tab, guide). HeartGold/SoulSilver: the
# lists without the Pokewalker. Sword/Shield: with the DLC, which the packs cover.
PACKS = {
    "red-blue": [("red", "Red", "gen1", "Red", "rb"), ("blue", "Blue", "gen1", "Blue", "rb")],
    "yellow": [("yellow", "Yellow", "gen1", "Yellow", "y")],
    "gold-silver": [("gold", "Gold", "gen2", "Gold", "gs")],
    "silver": [("silver", "Silver", "gen2", "Silver", "gs")],
    "crystal": [("crystal", "Crystal", "gen2", "Crystal", "c")],
    "ruby": [("ruby", "Ruby", "gen3", "Ruby", "rs")],
    "sapphire": [("sapphire", "Sapphire", "gen3", "Sapphire", "rs")],
    "emerald": [("emerald", "Emerald", "gen3", "Emerald", "e")],
    "firered": [("firered", "FireRed", "gen3", "FireRed", "frlg"), ("leafgreen", "LeafGreen", "gen3", "LeafGreen", "frlg")],
    "diamond-pearl": [("diamond", "Diamond", "gen4", "Diamond", "dp"), ("pearl", "Pearl", "gen4", "Pearl", "dp")],
    "platinum": [("platinum", "Platinum", "gen4", "Platinum", "pt")],
    "heartgold": [("heartgold", "HeartGold", "gen4", "HeartGold (wo Pokewalker)", "hgss")],
    "soulsilver": [("soulsilver", "SoulSilver", "gen4", "SoulSilver (wo Pokewalker)", "hgss")],
    "black": [("black", "Black", "gen5", "Black", "bw")],
    "white": [("white", "White", "gen5", "White", "bw")],
    "black-2-white-2": [("black-2", "Black 2", "gen5", "Black 2", "b2w2"), ("white-2", "White 2", "gen5", "White 2", "b2w2")],
    "x-y": [("x", "X", "gen6", "X", "xy"), ("y", "Y", "gen6", "Y", "xy")],
    "omega-ruby": [("omega-ruby", "Omega Ruby", "gen6", "Omega Ruby", "oras")],
    "alpha-sapphire": [("alpha-sapphire", "Alpha Sapphire", "gen6", "Alpha Sapphire", "oras")],
    "sun": [("sun", "Sun", "gen7", "Sun", "sm")],
    "moon": [("moon", "Moon", "gen7", "Moon", "sm")],
    "ultra-sun": [("ultra-sun", "Ultra Sun", "gen7", "Ultra Sun", "usum")],
    "ultra-moon": [("ultra-moon", "Ultra Moon", "gen7", "Ultra Moon", "usum")],
    "sword": [("sword", "Sword", "gen8", "Sword+DLC", "swsh")],
    "shield": [("shield", "Shield", "gen8", "Shield+DLC", "swsh")],
    "brilliant-diamond-shining-pearl": [("brilliant-diamond", "Brilliant Diamond", "gen8", "Brilliant Diamond", "bdsp"), ("shining-pearl", "Shining Pearl", "gen8", "Shining Pearl", "bdsp")],
    "scarlet-violet": [("scarlet", "Scarlet", "gen9", "Scarlet", "sv"), ("violet", "Violet", "gen9", "Violet", "sv")],
}

KNOWN_OFF = {("firered", 7): 3, ("leafgreen", 7): 3}
NUMBERS = {"one": 1, "two": 2, "three": 3, "four": 4, "five": 5}


def norm(s):
    s = s.lower().replace("’", "'").replace("é", "e").replace("♀", " f").replace("♂", " m")
    return re.sub(r"[^a-z0-9]", "", s)


def name_index():
    mons = json.load(open(os.path.join(ROOT, "data", "pokemon.json"), encoding="utf-8"))
    by_id = {m["id"]: m for m in mons}
    idx = {}
    for m in mons:
        en = m["names"]["en"]
        if "baseId" not in m:
            idx.setdefault(norm(en), m["id"])
            continue
        form = (m.get("formNames") or {}).get("en", "")
        base = by_id[m["baseId"]]["names"]["en"]
        word = form.replace(" Form", "").replace(" Forme", "").strip()
        for key in (f"{word} {base}", f"{base} {word}", f"{base} ({word})", f"{base} ({form})", f"{base} {form}"):
            idx.setdefault(norm(key), m["id"])
    return idx, by_id


ALIASES = {}  # sheet spelling -> our English name, filled only where the sheet differs


def lookup(idx, name):
    key = norm(ALIASES.get(name, name))
    return idx.get(key)


def text(v):
    # The sheets' "(click here ...)" links do not survive the export
    return re.sub(r"\s*\(click here[^)]*\)", "", v).strip() if isinstance(v, str) else ""


def parse_tab(ws, idx, unknown):
    sections, cur, group = [], None, None
    totals = []
    for row in ws.iter_rows(values_only=True):
        row = list(row) + [None] * 6
        if isinstance(row[0], bool):
            name = text(row[2])
            if not name or cur is None:
                continue
            pid = lookup(idx, name)
            if pid is None:
                unknown.add(name)
                continue
            if group is None:
                group = {"kind": "all", "species": []}
                cur["groups"].append(group)
            how = [re.sub(r"^-\s*", "", line.strip()) for line in text(row[3]).split("\n") if line.strip()]
            entry = {"id": pid, "how": "\n".join(how)}
            if text(row[4]):
                entry["note"] = text(row[4])
            group["species"].append(entry)
            group.setdefault("_names", []).append(name)
            continue
        label = text(row[1])
        if not label:
            continue
        first = label.split("\n")[0].strip()
        m = re.match(r"^(?:Part \d+|Bonus Section)\s*[-:]\s*(.+)$", first)
        if not m and cur is None and first.startswith("Pre "):
            m = re.match(r"^(.+)$", first)  # Sword/Shield+DLC: part 1 has no "Part 1 - "
        if m:
            cur = {"title": m.group(1).strip(), "groups": []}
            rest = "\n".join(line.strip() for line in label.split("\n")[1:] if line.strip())
            if rest:
                cur["notes"] = [rest]
            if first.startswith("Bonus"):
                cur["bonus"] = True
            sections.append(cur)
            group = None
            continue
        m = re.match(r"^End of (?:Part \d+|Challenge|the Challenge)\s*-\s*(?:Total\s*)?(\d+)", first)
        if m:
            opt = re.search(r"\(\+(\d+) Optional\)", first, re.I)
            # "125 (Kanto) 170 (National)": the National Dex count is the one
            # that includes the post-game sections
            nat = re.search(r"(\d+) \(National", first)
            total = int(nat.group(1)) if nat else int(m.group(1))
            totals.append((len(sections), total, int(opt.group(1)) if opt else 0, first))
            group = None
            continue
        if cur is None:
            continue
        if re.match(r"^(Optional )?Choices?\b", first):
            lab = re.sub(r"^(Optional )?Choices?\s*[:(]?\s*", "", first).rstrip(")").strip()
            group = {"kind": "choice", "label": lab, "species": []}
            if first.startswith("Optional"):
                group["optional"] = True
            cur["groups"].append(group)
            continue
        if first.startswith("Pokemon in this section"):
            group = {"kind": "all", "species": []}
            cur["groups"].append(group)
            continue
        if re.match(r"^(Optional|National Dex Pokemon)", first):
            group = {"kind": "optional", "label": first, "species": []}
            cur["groups"].append(group)
            continue
        cur.setdefault("notes", []).append(label)
    for s in sections:
        s["groups"] = [g for g in s["groups"] if g["species"]]
        for g in s["groups"]:
            names = g.pop("_names", [])
            if g["kind"] != "choice":
                continue
            # Options: a species obtained by evolving one already in the
            # current option belongs to it; anything else opens a new option.
            options, current = [], None
            for entry, name in zip(g["species"], names):
                how = entry["how"]
                ev = re.match(r"^Evolve (.+?)(?: at | with | by | when | during | after | holding |\s*\(|$)", how)
                if current is not None and ev and any(norm(ev.group(1)).startswith(norm(n)) for n in current["names"]):
                    current["ids"].append(entry["id"])
                    current["names"].append(name)
                else:
                    current = {"ids": [entry["id"]], "names": [name]}
                    options.append(current)
            g["options"] = [o["ids"] for o in options]
            # "pick": how many options this section counts. A "Remaining ..."
            # group lists every option again, the one chosen earlier included,
            # so the group is complete only with all of them ("need").
            low = g["label"].lower()
            if "gender" in low:
                # Two sets of trades, one per player gender: an option is a set
                half = (len(options) + 1) // 2
                options = [{"ids": [i for o in part for i in o["ids"]]} for part in (options[:half], options[half:])]
                g["options"] = [o["ids"] for o in options]
            word = re.search(r"\b(one|two|three|four|five)\b", low)
            if "remaining" in low:
                g["pick"] = NUMBERS[word.group(1)] if word else max(1, len(options) - 1)
                g["need"] = max(g["pick"], len(options))
            else:
                g["pick"] = NUMBERS[word.group(1)] if word else 1
    return sections, totals


# ROM hacks: Mewlax has written guides (Google Docs) but no spreadsheets. Their
# section tables are pictures, so the lists are read from the guides' text:
# the bullet lines under each place ("* Bidoof--(Lv. 15)-->Bibarel"), the
# first section that names a species keeps it, "Pick one:" lines open a
# choice. The guides' own "Caught N" lines are printed beside the counts; the
# result is marked approximate and the page says so.
HACKS = {
    "emerald-kaizo": ("emerald-kaizo", "Emerald Kaizo", "ek", DOC + "1MmfKm_3sBRoz4uEparbp32rEJ-PoG6HbaJvpK9UD1Ec"),
    "inclement-emerald": ("inclement-emerald", "Inclement Emerald", "ie-normal", DOC + "1ThLRVVgMTKtOMsG0aJTAzEOJwhSPO2Cwza5xG_CWniw"),
    "radical-red": ("radical-red", "Radical Red", "rr40n", DOC + "1Em6KTv7lJQ45JoHaCnaZD-vSyDZ2XjJubFtabLSiBDA"),
}
REGION_WORDS = {"Galar": "Galarian", "Alola": "Alolan", "Hisui": "Hisuian", "Paldea": "Paldean"}


def guide_lookup(idx, token):
    name = re.sub(r"\s*\(.*?\)\s*", " ", token).strip()
    name = re.sub(r"\s+-\s+\S+$", "", name)  # "Lugia - <gift code>"
    cands = [name, re.sub(r"\s+(male|female|Male|Female)$", "", name), re.sub(r"^(Male|Female)\s+", "", name)]
    m = re.match(r"^(Galar|Alola|Hisui|Paldea)\s+(.+)$", name)
    if m:
        cands.append(f"{REGION_WORDS[m.group(1)]} {m.group(2)}")
    cands.append(re.sub(r"^(Kanto|Johto|Hoenn|Sinnoh|Unova|Kalos)\s+", "", name))
    for cand in cands:
        pid = lookup(idx, cand)
        if pid is not None:
            return pid
    return None


def parse_guide(text, idx):
    lines = text.replace("\r", "").replace("’", "'").replace("–", "-").replace("—", "-").split("\n")
    sections, seen, caught = [], set(), []
    cur = group = None
    place = sub = None
    pick = None  # an open "Pick one:" choice
    for raw in lines:
        line = raw.strip()
        m = re.match(r"^Part \d+ - (.+)$", line)
        if m:
            cur = {"title": m.group(1).strip(), "groups": []}
            sections.append(cur)
            group, place, sub, pick = None, None, None, None
            continue
        m = re.search(r"(?:National Dex |^|\) )Caught (\d+)", line)
        if m and cur is not None and "Hoenn Dex" not in line:
            caught.append((len(sections), int(m.group(1))))
            continue
        if cur is None or not line:
            continue
        m = re.match(r"^Level Cap:?\s*(.+)$", line)
        if m:
            cur.setdefault("notes", []).append(line)
            continue
        if not line.startswith("* "):
            if re.match(r"^Choices.*all other starter", line, re.I):
                cur["allStarters"] = re.sub(r"^Choices\s*\(?|\):?$", "", line).strip()
                continue
            sm = re.match(r"^Choices \(Remaining (\w+) Stone Evolution", line, re.I)
            if sm:
                cur.setdefault("remainingStones", []).append(sm.group(1).title())
                continue
            sm = re.match(r"^(Leaf|Fire|Water|Thunder|Sun|Shiny|Moon|Dusk|Dawn|Ice) Stone Evolutions\b", line, re.I)
            if sm:
                # Radical Red: one evolution per stone now, the rest later
                pick = {"kind": "choice", "label": f"One {sm.group(1).title()} Stone Evolution", "species": [], "options": [], "pick": 1, "stone": sm.group(1).title()}
                cur["groups"].append(pick)
                continue
            pm = re.match(r"^(?:Pick|Choose) (one|two|three)\b.*:$", line, re.I)
            if pm:
                pick = {"kind": "choice", "label": line.rstrip(":"), "species": [], "options": [], "pick": NUMBERS[pm.group(1).lower()]}
                cur["groups"].append(pick)
                continue
            pick = None
            if re.search(r"\s-$", line) and len(line) < 70:
                place, sub = line[:-1].strip(), None
            elif len(line) < 32 and not line.endswith((".", ":", "!", "?")):
                sub = line
            continue
        body = line[2:].strip()
        method = None
        pm = re.match(r"^\((Fishing|Surfing|Old Rod|Good Rod|Super Rod|Rock Smash|Headbutt|Gift|Trade)\)\s*(.+)$", body, re.I)
        if pm:
            method, body = pm.group(1), pm.group(2)
        body = re.sub(r"--\((.*?)\)-->", r"-->\1-->", body)
        alternatives = [b for b in re.split(r"\s+OR\s+", body)]
        where = " · ".join(x for x in (place, sub, method) if x) or "See the guide"
        for alt in alternatives:
            ids, entries, prev, cond = [], [], None, None
            for token in alt.split("-->"):
                token = token.strip()
                pid = guide_lookup(idx, token) if token else None
                if pid is None:
                    cond = token or cond
                    continue
                if prev is None:
                    how = where
                else:
                    how = f"Evolve {prev}" + (f" ({cond})" if cond else "")
                note = re.findall(r"\((.*?)\)", token)
                prev, cond = re.sub(r"\s*\(.*?\)", "", token).strip(), None
                if pid in seen:
                    continue
                seen.add(pid)
                entry = {"id": pid, "how": how}
                if note:
                    entry["note"] = "; ".join(note)
                entries.append(entry)
                ids.append(pid)
            if not entries:
                continue
            target = pick
            if target is None and len(alternatives) > 1:
                target = {"kind": "choice", "label": "Pick one", "species": [], "options": [], "pick": 1}
                cur["groups"].append(target)
                pick_alt = target
            if target is not None:
                target["species"].extend(entries)
                target["options"].append(ids)
            else:
                if group is None or group not in cur["groups"] or group["kind"] != "all":
                    group = {"kind": "all", "species": []}
                    cur["groups"].append(group)
                group["species"].extend(entries)
        if len(alternatives) > 1:
            group = None
    for section in sections:
        section["groups"] = [g for g in section["groups"] if g["species"]]
        for g in section["groups"]:
            if g["kind"] == "choice":
                g["pick"] = min(g["pick"], len(g["options"]))
    # "Choices (Remaining Leaf Stone Evolutions from the last section)": the
    # stone's other options, listed again with the one picked before
    stones = {g["stone"]: g for s in sections for g in s["groups"] if g.get("stone")}
    for section in sections:
        for stone in section.pop("remainingStones", []):
            g = stones.get(stone)
            if g and len(g["options"]) > 1:
                section["groups"].append({
                    "kind": "choice", "label": f"Remaining {stone} Stone Evolutions", "species": list(g["species"]),
                    "options": [list(o) for o in g["options"]], "pick": len(g["options"]) - 1, "need": len(g["options"]),
                })
    for g in stones.values():
        g.pop("stone", None)
    return sections, caught


def evolution_table(pack):
    """Child edges with methods: the shared table plus the pack's own ("game")
    evolutions, which win and may add edges."""
    table = json.load(open(os.path.join(ROOT, "data", "evolutions.json"), encoding="utf-8"))
    method = {e["id"]: e.get("method") for e in table}
    children = {e["id"]: list(e.get("evolvesTo", [])) for e in table}
    path = os.path.join(ROOT, "data", "games", pack, "evolution-overrides.json")
    if os.path.exists(path):
        for o in json.load(open(path, encoding="utf-8")):
            if o.get("category") == "game":
                method[o["to"]] = o["method"]
                if o["to"] not in children.setdefault(o["from"], []):
                    children[o["from"]].append(o["to"])
    return children, method


def fill_evolutions(sections, pack, by_id):
    """The guides' text names most evolutions in its chains, but a level cap
    can push a final stage into a later section that only shows it as a
    picture. Add every further evolution the text leaves out: a level
    evolution in the first section whose "Level Cap" allows it, anything else
    beside its pre-evolution. Trade evolutions are left out (no trades with
    other games). A choice's evolutions stay a choice."""
    children, method = evolution_table(pack)
    caps = []
    for section in sections:
        cap = None
        for note in section.get("notes", []):
            m = re.search(r"Level Cap:?\s*(?:Lv\.?\s*)?(\d+)", note)
            if m:
                cap = int(m.group(1))
        caps.append(cap)
    listed = {e["id"] for s in sections for g in s["groups"] for e in g["species"]}
    game = json.load(open(os.path.join(ROOT, "data", "games", pack, "game.json"), encoding="utf-8"))
    dex = game.get("dexLimit", 386)
    added = 0

    def target(start, mid):
        m = method.get(mid) or {}
        if m.get("kind") == "level" and any(c is not None for c in caps):
            for i in range(start, len(sections)):
                if caps[i] is None or caps[i] >= m["level"]:
                    return i
            return len(sections) - 1
        return start

    def how(parent, mid):
        m = method.get(mid) or {}
        cond = f"Lv. {m['level']}" if m.get("kind") == "level" else (m.get("item", "").replace("-", " ").title() if m.get("kind") == "item" else m.get("kind", ""))
        return f"Evolve {by_id[parent]['names']['en']}" + (f" ({cond})" if cond else "")

    for si in range(len(sections)):
        for group in list(sections[si]["groups"]):
            if group.get("filled"):
                continue
            queue = [(e["id"], None) for e in group["species"]]
            option_of = {}
            if group["kind"] == "choice":
                for oi, option in enumerate(group["options"]):
                    for pid in option:
                        option_of[pid] = oi
            while queue:
                pid, _ = queue.pop(0)
                for child in children.get(pid, []):
                    if child in listed or child > dex or (method.get(child) or {}).get("kind") == "trade":
                        continue
                    listed.add(child)
                    added += 1
                    ti = target(si, child)
                    entry = {"id": child, "how": how(pid, child), "note": "Added from the game's evolution data"}
                    key = "choice" if group["kind"] == "choice" else "all"
                    tgt = next((g for g in sections[ti]["groups"] if g.get("filled") == id(group)), None)
                    if tgt is None:
                        tgt = {"kind": key, "species": [], "filled": id(group)}
                        if key == "choice":
                            tgt.update({"label": f"{group['label']} (evolutions)", "options": [[] for _ in group["options"]], "pick": group["pick"]})
                        sections[ti]["groups"].append(tgt)
                    tgt["species"].append(entry)
                    if key == "choice":
                        oi = option_of.get(pid, 0)
                        option_of[child] = oi
                        tgt["options"][oi].append(child)
                    queue.append((child, None))
    for section in sections:
        for g in section["groups"]:
            if g.get("filled"):
                g.pop("filled")
                if g["kind"] == "choice":
                    g["options"] = [o for o in g["options"] if o]
                    g["pick"] = min(g["pick"], len(g["options"]))
    return added


def remaining_starters(sections, pack, by_id):
    """A guide whose later section says "ALL other starter lines" (Inclement
    Emerald) requires every starter line from there on: a "Remaining" group
    of the full lines, the one picked first included."""
    children, _ = evolution_table(pack)
    first = next((g for s in sections for g in s["groups"] if g["kind"] == "choice"), None)
    for section in sections:
        label = section.pop("allStarters", None)
        if not label or first is None:
            continue
        how = {e["id"]: e for s in sections for g in s["groups"] for e in g["species"]}
        lines = []
        for option in first["options"]:
            line, queue = [], list(option)
            while queue:
                pid = queue.pop(0)
                if pid in how and pid not in line:
                    line.append(pid)
                    queue.extend(children.get(pid, []))
            lines.append(line)
        # The lines' species move into the group (the text may list a final
        # stage again as an ordinary entry)
        members = {pid for line in lines for pid in line}
        for other in sections:
            for g in other["groups"]:
                if g is not first and g["kind"] != "choice":
                    g["species"] = [e for e in g["species"] if e["id"] not in members]
            other["groups"] = [g for g in other["groups"] if g["species"]]
        section["groups"].append({
            "kind": "choice", "label": label, "options": lines,
            "species": [how[pid] for line in lines for pid in line],
            "pick": max(1, len(lines) - 1), "need": len(lines),
        })


# Radical Red's guide lists the Paradox Pokémon but keeps them out of its
# "Caught" totals ("+8 Paradox Pokemon"): they become an optional group
PARADOX = {984, 985, 986, 987, 988, 989, 990, 991, 992, 993, 994, 995, 1005, 1006, 1009, 1010, 1020, 1021, 1022, 1023}


def split_paradox(sections):
    for section in sections:
        moved = []
        for g in section["groups"]:
            if g["kind"] == "all":
                moved += [e for e in g["species"] if e["id"] in PARADOX]
                g["species"] = [e for e in g["species"] if e["id"] not in PARADOX]
        section["groups"] = [g for g in section["groups"] if g["species"]]
        if moved:
            section["groups"].append({"kind": "optional", "label": "Paradox Pokemon (not counted in the guide's totals)", "species": moved})


def required(section):
    n = 0
    for g in section["groups"]:
        if g["kind"] == "all":
            n += len(g["species"])
        elif g["kind"] == "choice" and not g.get("optional"):
            sizes = sorted((len(o) for o in g["options"]), reverse=True)
            n += sum(sizes[: g["pick"]])
    return n


def optional(section):
    n = 0
    for g in section["groups"]:
        if g["kind"] == "optional":
            n += len(g["species"])
        elif g["kind"] == "choice" and g.get("optional"):
            n += sum(sorted((len(o) for o in g["options"]), reverse=True)[: g["pick"]])
    return n


def main():
    folder = sys.argv[1]
    write = "--write" in sys.argv
    idx, by_id = name_index()
    books = {}
    unknown = set()
    problems = 0
    for pack, editions in PACKS.items():
        out = {"source": "Mewlax's Professor Oak Challenge lists", "credit": MASTER, "editions": []}
        for key, label, book, tab, guide in editions:
            if book not in books:
                books[book] = openpyxl.load_workbook(os.path.join(folder, book + ".xlsx"), read_only=True, data_only=True)
            sections, totals = parse_tab(books[book][tab], idx, unknown)
            # Check: cumulative counts against the sheet's own totals
            for upto, total, opt, line in totals:
                got = sum(required(s) for s in sections[:upto] if not s.get("bonus"))
                got_opt = sum(optional(s) for s in sections[:upto] if not s.get("bonus"))
                # FireRed/LeafGreen: the sheet's final total leaves out the
                # "Remaining Eevee Evolutions" (2) and "Remaining Tyrogue
                # evolution" (1) groups the same sheet lists in the post-game
                if KNOWN_OFF.get((key, upto)) == got - total:
                    continue
                if (got, got_opt) != (total, opt) and not (opt == 0 and got + got_opt == total):
                    problems += 1
                    print(f"  {pack}/{key}: after section {upto}: sheet {total} (+{opt}), counted {got} (+{got_opt})  [{line}]")
            out["editions"].append({
                "key": key, "name": label, "guide": GUIDES[guide],
                "sheet": "https://docs.google.com/spreadsheets/d/" + SHEETS[book],
                "sections": sections,
            })
        if write:
            with open(os.path.join(ROOT, "data", "games", pack, "oak.json"), "w", encoding="utf-8", newline="\n") as f:
                json.dump(out, f, ensure_ascii=False, indent=1)
                f.write("\n")
    for pack, (key, label, txt, guide) in HACKS.items():
        path = os.path.join(folder, txt + ".txt")
        if not os.path.exists(path):
            print(f"  {pack}: {txt}.txt missing, skipped")
            continue
        sections, caught = parse_guide(open(path, encoding="utf-8").read(), idx)
        filled = fill_evolutions(sections, pack, by_id)
        remaining_starters(sections, pack, by_id)
        split_paradox(sections)
        got = 0
        counts = []
        for i, section in enumerate(sections, 1):
            got += required(section)
            sheet = [n for at, n in caught if at == i]
            counts.append(f"{got}" + (f"/{sheet[-1]}" if sheet else "") + (f"+{optional(section)}" if optional(section) else ""))
        print(f"  {pack} (approximate, counted/guide, {filled} evolutions added): " + " ".join(counts))
        out = {"source": "Mewlax's Professor Oak Challenge guides", "credit": MASTER, "editions": [{
            "key": key, "name": label, "guide": guide, "sheet": guide, "approximate": True, "sections": sections,
        }]}
        if write:
            with open(os.path.join(ROOT, "data", "games", pack, "oak.json"), "w", encoding="utf-8", newline="\n") as f:
                json.dump(out, f, ensure_ascii=False, indent=1)
                f.write("\n")
    if unknown:
        print("unknown names:", sorted(unknown))
    print("total mismatches:", problems)


if __name__ == "__main__":
    main()
