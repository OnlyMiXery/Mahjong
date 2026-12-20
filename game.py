"""game.py - Spiellogik fuer Mahjong-Solitaer (ohne Server, ohne Grafik)."""
import random

# Jede Kachel belegt 2x2 Einheiten. Position = (x, y, z).
# z = Ebene (0 = unten). Zwei Kacheln "ueberlappen", wenn dx<2 und dy<2.


def build_layout():
    positions = []
    # Ebene 0: acht Reihen -> Reihe: (erste Spalte, letzte Spalte)
    reihen = {0: (1, 12), 1: (3, 10), 2: (2, 11), 3: (1, 12),
              4: (1, 12), 5: (2, 11), 6: (3, 10), 7: (1, 12)}
    for r, (von, bis) in reihen.items():
        for c in range(von, bis + 1):
            positions.append((2 * c, 2 * r, 0))
    # drei Seitenkacheln (Mitte zwischen Reihe 3 und 4)
    positions += [(0, 7, 0), (26, 7, 0), (28, 7, 0)]
    # Ebenen 1-3: (erste Reihe, letzte Reihe, erste Spalte, letzte Spalte)
    ebenen = [(1, 6, 4, 9), (2, 5, 5, 8), (3, 4, 6, 7)]
    for z, (r0, r1, c0, c1) in enumerate(ebenen, start=1):
        for r in range(r0, r1 + 1):
            for c in range(c0, c1 + 1):
                positions.append((2 * c, 2 * r, z))
    # oberste Kachel (Ebene 4), mittig
    positions.append((13, 7, 4))
    return positions


LAYOUT = build_layout()  # 144 Positionen

# Kachelarten: P=Punkte, B=Bambus, Z=Zeichen (je 1-9), Winde, Drachen
NORMAL = ([f"{s}{n}" for s in "PBZ" for n in range(1, 10)]
          + ["WO", "WS", "WW", "WN", "DR", "DG", "DW"])  # 34 Arten x 4
BLUMEN = ["F1", "F2", "F3", "F4"]        # passen alle untereinander
JAHRESZEITEN = ["J1", "J2", "J3", "J4"]  # passen alle untereinander


def match_key(face):
    """Zwei Kacheln passen, wenn ihr match_key gleich ist."""
    if face.startswith("F"):
        return "F"
    if face.startswith("J"):
        return "J"
    return face


def face_pairs():
    pairs = []
    for f in NORMAL:
        pairs += [(f, f), (f, f)]
    pairs += [("F1", "F2"), ("F3", "F4"), ("J1", "J2"), ("J3", "J4")]
    return pairs  # 72 Paare = 144 Kacheln


def is_free(pos, present):
    """Frei = nichts liegt darauf UND links oder rechts ist frei."""
    x, y, z = pos
    links = rechts = False
    for (ox, oy, oz) in present:
        if (ox, oy, oz) == pos or abs(oy - y) >= 2:
            continue
        if oz == z + 1 and abs(ox - x) < 2:
            return False  # liegt etwas darauf
        if oz == z:
            if ox == x - 2:
                links = True
            elif ox == x + 2:
                rechts = True
    return not (links and rechts)


class Board:
    def __init__(self, seed=None):
        self.rng = random.Random(seed)
        self.faces = {}      # Position -> Kachelart (nur noch vorhandene)
        self.solution = []   # eine moegliche Loesung (Liste von Positions-Tupeln)
        self._deal()

    def _deal_backward(self, positionen, items):
        """Rueckwaerts austeilen. items = Liste von Paaren (a, b) oder
        Einzelsteinen (a,). Jedes Item bekommt freie Plaetze ->
        die Reihenfolge ist eine moegliche Abraeum-Reihenfolge.
        Gibt (faces, solution) zurueck oder None bei einer Sackgasse."""
        uebrig = set(positionen)
        faces = {}
        solution = []
        for item in items:
            frei = sorted(p for p in uebrig if is_free(p, uebrig))
            if len(frei) < len(item):
                return None
            plaetze = self.rng.sample(frei, len(item))
            for p, face in zip(plaetze, item):
                faces[p] = face
                uebrig.discard(p)
            solution.append(tuple(plaetze))
        return faces, solution

    def _deal(self):
        """Wiederholt, bis ein Brett ohne Sackgasse entsteht."""
        while True:
            pairs = face_pairs()
            self.rng.shuffle(pairs)
            ergebnis = self._deal_backward(set(LAYOUT), pairs)
            if ergebnis is not None:
                self.faces, self.solution = ergebnis
                return

    def reshuffle(self, versuche=300):
        """Verteilt die verbliebenen Kacheln neu.
        Kacheln ohne Partner auf dem Brett (weil der Partner gespeichert
        ist) werden zuerst frei gelegt. Gibt False zurueck, wenn kein
        Austeilen gelingt - dann bleibt das Brett unveraendert."""
        positionen = set(self.faces)
        if not positionen:
            return True
        gruppen = {}
        for face in self.faces.values():
            gruppen.setdefault(match_key(face), []).append(face)
        for _ in range(versuche):
            pairs = []
            singles = []
            for liste in gruppen.values():
                liste = liste[:]
                self.rng.shuffle(liste)
                if len(liste) % 2:
                    singles.append((liste.pop(),))
                pairs += [(liste[i], liste[i + 1])
                          for i in range(0, len(liste), 2)]
            self.rng.shuffle(pairs)
            self.rng.shuffle(singles)
            ergebnis = self._deal_backward(positionen, singles + pairs)
            if ergebnis is not None:
                self.faces, self.solution = ergebnis
                return True
        return False

    def free_tiles(self):
        present = set(self.faces)
        return [p for p in present if is_free(p, present)]

    def find_move(self):
        """Gibt ein passendes freies Paar (p1, p2) zurueck oder None."""
        frei = sorted(self.free_tiles())
        for i in range(len(frei)):
            for j in range(i + 1, len(frei)):
                if match_key(self.faces[frei[i]]) == match_key(self.faces[frei[j]]):
                    return frei[i], frei[j]
        return None

    def find_match(self, face):
        """Freie Kachel, die zu face passt, oder None."""
        key = match_key(face)
        for p in sorted(self.free_tiles()):
            if match_key(self.faces[p]) == key:
                return p
        return None

    def remove(self, p1, p2):
        """Versucht ein Paar zu entfernen. Gibt (ok, Meldung) zurueck."""
        if p1 == p2:
            return False, "Das ist dieselbe Kachel."
        if p1 not in self.faces or p2 not in self.faces:
            return False, "Kachel nicht mehr vorhanden."
        present = set(self.faces)
        if not (is_free(p1, present) and is_free(p2, present)):
            return False, "Eine Kachel ist blockiert."
        if match_key(self.faces[p1]) != match_key(self.faces[p2]):
            return False, "Die Kacheln passen nicht zusammen."
        del self.faces[p1]
        del self.faces[p2]
        return True, "OK"

    def take(self, pos):
        """Nimmt eine freie Kachel vom Brett (in den Speicher).
        Gibt (face, Meldung) zurueck; face ist None bei einem Fehler."""
        if pos not in self.faces:
            return None, "Kachel nicht mehr vorhanden."
        if not is_free(pos, set(self.faces)):
            return None, "Eine Kachel ist blockiert."
        return self.faces.pop(pos), "OK"

    def remove_with(self, pos, face):
        """Entfernt eine freie Brett-Kachel zusammen mit einer
        gespeicherten Kachel (face). Gibt (ok, Meldung) zurueck."""
        if pos not in self.faces:
            return False, "Kachel nicht mehr vorhanden."
        if not is_free(pos, set(self.faces)):
            return False, "Eine Kachel ist blockiert."
        if match_key(self.faces[pos]) != match_key(face):
            return False, "Die Kacheln passen nicht zusammen."
        del self.faces[pos]
        return True, "OK"

    def put_back(self, pos, face):
        """Legt eine gespeicherte Kachel an ihren alten Platz zurueck.
        Gibt False zurueck, wenn der Platz belegt ist."""
        if pos in self.faces:
            return False
        self.faces[pos] = face
        return True

    def has_moves(self):
        return self.find_move() is not None

    def is_won(self):
        return len(self.faces) == 0
