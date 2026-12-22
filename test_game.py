import random

from game import LAYOUT, Board, is_free, match_key

# 1) Layout
assert len(LAYOUT) == 144, "Layout muss 144 Kacheln haben"
assert len(set(LAYOUT)) == 144, "Positionen muessen eindeutig sein"

# 2) Frei-Regel am vollen Brett
voll = set(LAYOUT)
assert is_free((13, 7, 4), voll), "oberste Kachel muss frei sein"
assert is_free((0, 7, 0), voll), "linke Seitenkachel muss frei sein"
assert not is_free((4, 0, 0), voll), "links UND rechts belegt -> blockiert"
assert not is_free((12, 2, 0), voll), "es liegt etwas darauf -> blockiert"
assert not is_free((26, 7, 0), voll), "innere rechte Seitenkachel blockiert"

# 3) Kachelverteilung
b = Board(seed=1)
assert len(b.faces) == 144
zaehler = {}
for f in b.faces.values():
    zaehler[match_key(f)] = zaehler.get(match_key(f), 0) + 1
assert zaehler["F"] == 4 and zaehler["J"] == 4
assert all(n == 4 for k, n in zaehler.items() if k not in ("F", "J"))

# 4) Falsche Zuege werden abgelehnt
frei = b.free_tiles()
assert len(frei) > 0
ok, _ = b.remove(frei[0], frei[0])
assert not ok
ok, _ = b.remove((4, 0, 0), (6, 0, 0))
assert not ok
assert b.find_move() is not None

# 5) Jedes Brett ist loesbar (Loesung wird durchgespielt)
for seed in range(100):
    b = Board(seed=seed)
    for p1, p2 in b.solution:
        ok, msg = b.remove(p1, p2)
        assert ok, f"Seed {seed}: {msg}"
    assert b.is_won()

# 6) Neu mischen: gleiche Positionen, gleiche Kacheln, weiter loesbar
gemischt = 0
for seed in range(30):
    rng = random.Random(seed)
    b = Board(seed=seed)
    while True:
        if b.find_move() is None:
            break
        frei = b.free_tiles()
        paare = [(p, q) for p in frei for q in frei
                 if p < q and match_key(b.faces[p]) == match_key(b.faces[q])]
        p, q = rng.choice(paare)
        assert b.remove(p, q)[0]
    if b.is_won():
        continue
    positionen = set(b.faces)
    kacheln = sorted(b.faces.values())
    ok = b.reshuffle()
    assert set(b.faces) == positionen, "Positionen haben sich geaendert"
    assert sorted(b.faces.values()) == kacheln, "Kacheln haben sich geaendert"
    if ok:
        gemischt += 1
        assert b.has_moves()
        for p1, p2 in b.solution:
            assert b.remove(p1, p2)[0]
        assert b.is_won()
print(f"Neu gemischt und geloest: {gemischt}")

# 7) Speichern: freie Kachel nehmen, blockierte nicht
b = Board(seed=5)
p = sorted(b.free_tiles())[0]
face, _ = b.take(p)
assert face is not None and p not in b.faces
face2, _ = b.take(p)
assert face2 is None, "dieselbe Kachel darf nicht zweimal genommen werden"
face3, _ = b.take((12, 2, 0))
assert face3 is None, "blockierte Kachel darf nicht gespeichert werden"

# 8) Gespeicherte Kachel mit passender Brett-Kachel entfernen
m = b.find_match(face)
if m is not None:
    falsch = next((q for q in b.free_tiles()
                   if match_key(b.faces[q]) != match_key(face)), None)
    if falsch is not None:
        assert not b.remove_with(falsch, face)[0], "unpassende Kachel abgelehnt"
    assert b.remove_with(m, face)[0]
    assert m not in b.faces

# 9) Neu mischen mit ungerader Anzahl (eine Kachel liegt im Speicher)
c = Board(seed=6)
c.take(sorted(c.free_tiles())[0])
anzahl = len(c.faces)
kacheln = sorted(c.faces.values())
c.reshuffle()
assert len(c.faces) == anzahl
assert sorted(c.faces.values()) == kacheln

# 10) Zuruecklegen: Kachel kommt an ihren alten Platz
d = Board(seed=7)
p = sorted(d.free_tiles())[0]
face, _ = d.take(p)
assert d.put_back(p, face)
assert d.faces[p] == face and len(d.faces) == 144
assert not d.put_back(p, face), "belegter Platz wird abgelehnt"

# 11) Jedes Brett ist mit der Klick-in-den-Speicher-Regel loesbar
#     (Loesung: erste Kachel in den Speicher, zweite passt zum obersten)
for seed in range(30):
    e = Board(seed=seed)
    for p1, p2 in e.solution:
        face, msg = e.take(p1)
        assert face is not None, f"Seed {seed}: {msg}"
        ok, msg = e.remove_with(p2, face)
        assert ok, f"Seed {seed}: {msg}"
    assert e.is_won()

# 12) Levels: Pruefung, Laden, Austeilen mit weniger Steinen
from game import check_layout, load_levels, normalize
import os
assert check_layout(sorted(LAYOUT)) is None
assert check_layout([(0, 0, 0)]) == "zu wenige Steine"
assert check_layout([(0, 0, 0), (2, 0, 0), (4, 0, 0)]) == "ungerade Anzahl Steine"
assert check_layout([(0, 0, 0), (1, 0, 0)]).startswith("Steine ueberlappen")
assert check_layout([(0, 0, 0), (4, 0, 1)]).startswith("Stein schwebt")
assert normalize([(4, 6, 0), (6, 6, 0)]) == [(0, 0, 0), (2, 0, 0)]
levels = load_levels(os.path.join(os.path.dirname(os.path.abspath(__file__)), "levels"))
assert "turtle" in levels
for lid, lv in levels.items():
    for seed in range(5):
        f = Board(seed=seed, layout=lv["tiles"])
        assert len(f.faces) == len(lv["tiles"])
        for p1, p2 in f.solution:
            face, msg = f.take(p1)
            assert face is not None, f"{lid}: {msg}"
            ok, msg = f.remove_with(p2, face)
            assert ok, f"{lid}: {msg}"
        assert f.is_won()
print("Levels geprueft:", ", ".join(f"{k} ({len(v['tiles'])})" for k, v in levels.items()))
# Ein Turm aus 2 Steinen uebereinander ist nicht loesbar austeilbar
try:
    Board(seed=1, layout=[(0, 0, 0), (0, 0, 1)], versuche=20)
    raise AssertionError("haette ValueError geben muessen")
except ValueError:
    pass

print("Alle Tests bestanden!")
