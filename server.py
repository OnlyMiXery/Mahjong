"""server.py - Mahjong-Solitaer Multiplayer

Steuerung: Jeder angeklickte Stein wandert oben in den Speicher (max. 4).
Passt ein angeklickter Stein zu einem Speicherstein, verschwinden beide.
Zwei passende Steine im Speicher verschwinden ebenfalls als Paar.
Geteilt/Koop: Passen die obersten Speichersteine zweier Spieler, verschwinden sie.

Enthalten: Spielmodi (Geteilt, Koop, VS), Zeitlimit, Speed-Modus, Combos,
Zeitbonus, Pause, Zuruecklegen, Rueckkehr mit Code + Spitzname, Bots,
Chat, Tages-Bestenliste (SQLite lokal oder Postgres online), Namen-PIN,
Schutz vor Missbrauch (Begrenzung der Anfragen).

Alle Meldungen an die Seite werden als Schluessel geschickt ({"key": ...}),
die Seite uebersetzt sie (Deutsch/Englisch).

Start: "python server.py dev" (Entwicklung) oder "python server.py".
Online (Render): gunicorn -w 1 --threads 100 -b 0.0.0.0:$PORT server:app
"""
import functools
import hashlib
import json
import os
import random
import re
import secrets
import sys
import threading
import time
import traceback
from datetime import datetime, timedelta, timezone

from urllib.parse import urlencode

from flask import Flask, request, send_from_directory, make_response, jsonify, redirect
from flask_socketio import SocketIO

from game import Board, is_free, match_key, load_levels

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(BASE_DIR, "static")

# "python server.py dev" = Entwicklermodus (Debug + automatischer Neustart)
DEV = "dev" in sys.argv[1:]

app = Flask(__name__, static_folder="static")
socketio = SocketIO(app, async_mode="threading", ping_interval=10, ping_timeout=30)

# =====================================================================
# EINSTELLUNGEN (hier kannst du Werte anpassen)
# =====================================================================
VERSION = 12            # muss zu CLIENT_VERSION in static/js/game.js passen
MAX_PLAYERS = 2         # Spieler pro Raum (Bots zählen mit)
HINTS_PER_GAME = 3      # Hinweise pro Spieler und Spiel
STACK_MAX = 4           # so viele Steine passen in den Speicher
PUT_BACK_PENALTY = 5    # Punktabzug fürs Zurücklegen
LEFTOVER_PENALTY = 3    # Punktabzug pro Stein, der am Ende im Speicher liegt
TIME_BONUS_PER_SEC = 1  # Punkte pro Restsekunde, wenn man vor Ablauf fertig wird
SCORE_DAYS = 7          # so viele Tage bleiben Ergebnisse gespeichert
GRACE_SECONDS = 90      # Lobby: so lange bleibt ein getrennter Spieler drin
ROOM_TIMEOUT = 1800     # Spiel: Raum wird gelöscht, wenn alle Menschen so lange weg sind

BASE_POINTS = 10        # Punkte pro Paar
COMBO_BONUS = 5         # + pro Combo-Stufe
MAX_COMBO = 5
COMBO_SECONDS = 5       # nächstes Paar innerhalb dieser Zeit = Combo

MODES = ("shared", "coop", "versus")
LIMITS = (0, 60, 180, 300, 600)   # Sekunden, 0 = kein Limit
SPEED_LIMIT = 60        # Speed-Modus: 60 Sekunden ...
SPEED_FACTOR = 2        # ... und doppelte Punkte für jedes Paar
RANKINGS = ("points", "tiles")
DEFAULT_SETTINGS = {"mode": "shared", "limit": 0, "ranking": "points", "level": "turtle"}

# Levels: Schildkröte + alle Dateien aus dem Ordner levels/ (siehe Level-Editor unter /editor)
LEVELS = load_levels(os.path.join(BASE_DIR, "levels"))
# Reihenfolge in der Lobby: Schildkröte, mitgelieferte Levels, eigene Levels
LEVEL_LIST = [{"id": lid, "name": lv["name"], "n": len(lv["tiles"]), "builtin": lv["builtin"]}
              for lid, lv in sorted(LEVELS.items(),
                                    key=lambda kv: (kv[0] != "turtle", not kv[1]["builtin"], kv[1]["name"].lower()))]
print(f"Levels geladen: {len(LEVELS)} ({', '.join(LEVELS)})")

# Bots: Wartezeit zwischen zwei Zügen (Sekunden) und Fehlerquote
BOT_LEVELS = {
    "easy":   {"delay": (2.2, 3.8), "mistake": 0.30},
    "medium": {"delay": (1.2, 2.2), "mistake": 0.10},
    "hard":   {"delay": (0.6, 1.2), "mistake": 0.0},
}

# Schutz vor Missbrauch
RATE_PER_SEC = 12       # erlaubte Anfragen pro Sekunde und Verbindung ...
RATE_BURST = 25         # ... mit kurzem Puffer
MAX_ROOMS = 300         # höchstens so viele Räume gleichzeitig
CREATE_COOLDOWN = 2.0   # Sekunden zwischen zwei neuen Räumen pro Verbindung
CHAT_MAX = 200          # Zeichen pro Chat-Nachricht
CHAT_COOLDOWN = 0.7     # Sekunden zwischen zwei Chat-Nachrichten
CHAT_HISTORY = 40       # so viele Nachrichten merkt sich ein Raum

try:
    from zoneinfo import ZoneInfo
    TZ = ZoneInfo("Europe/Berlin")           # Tageswechsel um Mitternacht deutscher Zeit
except Exception:                            # (z. B. Windows ohne Zeitzonen-Daten)
    TZ = timezone(timedelta(hours=1))

# ohne verwechselbare Zeichen (I, O, 0, 1)
CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
TOKEN_RE = re.compile(r"^[A-Za-z0-9_-]{8,64}$")
PIN_RE = re.compile(r"^[0-9]{4,8}$")

lock = threading.RLock()
rooms = {}        # Raum-Code -> Raum
sid_token = {}    # Verbindungs-ID -> Spieler-Kennung
token_room = {}   # Spieler-Kennung -> Raum-Code
buckets = {}      # Verbindungs-ID -> [Guthaben, Zeitpunkt] (Anfrage-Begrenzung)
last_create = {}  # Verbindungs-ID -> Zeitpunkt des letzten neuen Raums


# =====================================================================
# BESTENLISTE: SQLite (lokal, Datei scores.db) oder Postgres (DATABASE_URL)
# =====================================================================
class ScoreStore:
    def __init__(self):
        self.url = os.environ.get("DATABASE_URL", "").strip()
        self.lock = threading.Lock()
        self.conn = None
        if self.url:
            import psycopg                       # nur nötig, wenn DATABASE_URL gesetzt ist
            self.psycopg = psycopg
            self.kind = "postgres"
        else:
            import sqlite3
            self.sqlite3 = sqlite3
            self.kind = "sqlite"
            self.path = os.path.join(BASE_DIR, "scores.db")
        try:
            self._init()
            print("Bestenliste: " + ("Postgres-Datenbank" if self.kind == "postgres" else "Datei scores.db"))
        except Exception:
            print("Bestenliste konnte nicht vorbereitet werden:")
            traceback.print_exc()

    def _connect(self):
        if self.kind == "postgres":
            if self.conn is None or self.conn.closed:
                self.conn = self.psycopg.connect(self.url, autocommit=True)
            return self.conn
        if self.conn is None:
            self.conn = self.sqlite3.connect(self.path, check_same_thread=False)
        return self.conn

    def run(self, sql, params=(), fetch=False):
        """Führt SQL aus. Platzhalter im SQL immer als ? schreiben."""
        if self.kind == "postgres":
            sql = sql.replace("?", "%s")
        with self.lock:
            for versuch in (1, 2):
                try:
                    conn = self._connect()
                    cur = conn.execute(sql, params)
                    rows = cur.fetchall() if fetch else None
                    if self.kind == "sqlite":
                        conn.commit()
                    return rows
                except Exception:
                    if versuch == 2:
                        raise
                    self.conn = None          # Verbindung neu aufbauen und noch einmal

    def _init(self):
        auto = "SERIAL PRIMARY KEY" if self.kind == "postgres" else "INTEGER PRIMARY KEY AUTOINCREMENT"
        self.run("CREATE TABLE IF NOT EXISTS games (id " + auto + ", d TEXT, k TEXT, pid TEXT, "
                 "name TEXT, points INTEGER, mode TEXT, t BIGINT)")
        self.run("CREATE INDEX IF NOT EXISTS games_d ON games (d)")
        self.run("CREATE TABLE IF NOT EXISTS name_claims (name TEXT PRIMARY KEY, salt TEXT, hash TEXT, t BIGINT)")

    def add_games(self, rows, prune_before):
        for r in rows:
            self.run("INSERT INTO games (d, k, pid, name, points, mode, t) VALUES (?, ?, ?, ?, ?, ?, ?)", r)
        self.run("DELETE FROM games WHERE d < ?", (prune_before,))

    def games_of_day(self, d):
        rows = self.run("SELECT k, pid, name, points, mode, t FROM games WHERE d = ?", (d,), fetch=True)
        return [{"k": r[0], "pid": r[1], "name": r[2], "points": r[3], "mode": r[4], "t": r[5]} for r in rows]

    def get_claim(self, name):
        rows = self.run("SELECT salt, hash FROM name_claims WHERE name = ?", (name,), fetch=True)
        return rows[0] if rows else None

    def set_claim(self, name, salt, hsh):
        self.run("INSERT INTO name_claims (name, salt, hash, t) VALUES (?, ?, ?, ?) "
                 "ON CONFLICT (name) DO NOTHING", (name, salt, hsh, int(time.time())))


store = ScoreStore()


def today():
    return datetime.now(TZ).strftime("%Y-%m-%d")


def pin_hash(pin, salt):
    return hashlib.pbkdf2_hmac("sha256", pin.encode(), salt.encode(), 100_000).hex()


def check_name_pin(name, pin):
    """Prüft einen geschützten Spitznamen. Gibt (ok, Schlüssel, geschützt) zurück.
    Wird ein PIN für einen freien Namen angegeben, wird der Name damit geschützt."""
    key = name.strip().lower()
    pin = str(pin or "").strip()
    if pin and not PIN_RE.match(pin):
        return False, "pin_format", False
    try:
        claim = store.get_claim(key)
        if claim:
            if not pin:
                return False, "pin_required", True
            if pin_hash(pin, claim[0]) != claim[1]:
                return False, "pin_wrong", True
            return True, None, True
        if pin:
            salt = secrets.token_hex(8)
            store.set_claim(key, salt, pin_hash(pin, salt))
            return True, None, True
    except Exception:
        traceback.print_exc()   # Datenbank nicht erreichbar -> ohne Schutz weiterspielen
    return True, None, False


def record_game(room):
    """Speichert die Punkte jedes menschlichen Spielers nach Spielende."""
    tag = today()
    grenze = (datetime.now(TZ) - timedelta(days=SCORE_DAYS)).strftime("%Y-%m-%d")
    rows = []
    for p in room["players"].values():
        if p.get("bot"):
            continue
        if p.get("claimed"):
            k = "n:" + p["base_name"].lower()      # geschützter Name zählt geräteübergreifend
        elif p.get("pid"):
            k = "p:" + p["pid"]
        else:
            continue
        rows.append((tag, k, p.get("pid") or "", p["name"], p["points"], room["settings"]["mode"], int(time.time())))
    if not rows:
        return
    try:
        store.add_games(rows, grenze)
    except Exception:
        print("Bestenliste: Speichern fehlgeschlagen")
        traceback.print_exc()


def leaderboard(tag, limit=10):
    try:
        spiele = store.games_of_day(tag)
    except Exception:
        traceback.print_exc()
        return {"date": tag, "best": [], "total": [], "error": True}
    best = sorted(spiele, key=lambda g: g["points"], reverse=True)[:limit]
    summe = {}
    for g in sorted(spiele, key=lambda g: g["t"]):
        e = summe.setdefault(g["k"], {"pid": g["pid"], "name": g["name"], "points": 0, "games": 0})
        e["points"] += g["points"]
        e["games"] += 1
        e["name"] = g["name"]
        e["pid"] = g["pid"] or e["pid"]
    total = sorted(summe.values(), key=lambda e: e["points"], reverse=True)[:limit]
    return {"date": tag,
            "best": [{"pid": g["pid"], "name": g["name"], "points": g["points"], "mode": g["mode"]} for g in best],
            "total": total}


# =====================================================================
# HILFSFUNKTIONEN
# =====================================================================
def allow_request(sid):
    """Anfrage-Begrenzung pro Verbindung (Token-Eimer)."""
    jetzt = time.monotonic()
    b = buckets.get(sid)
    if b is None:
        buckets[sid] = [RATE_BURST - 1, jetzt]
        return True
    b[0] = min(RATE_BURST, b[0] + (jetzt - b[1]) * RATE_PER_SEC)
    b[1] = jetzt
    if b[0] < 1:
        return False
    b[0] -= 1
    return True


def guarded(fn):
    """Begrenzt Anfragen und sorgt dafür, dass immer nur ein Handler gleichzeitig läuft."""
    @functools.wraps(fn)
    def wrapper(*args, **kwargs):
        with lock:
            if not allow_request(request.sid):
                return None
            return fn(*args, **kwargs)
    return wrapper


def as_dict(data):
    return data if isinstance(data, dict) else {}


def parse_pos(value):
    """Macht aus [x, y, z] ein Tupel oder gibt None zurück."""
    try:
        pos = tuple(int(v) for v in value)
    except (TypeError, ValueError):
        return None
    return pos if len(pos) == 3 else None


def say(sid, key, **params):
    """Meldung an eine Verbindung (die Seite übersetzt den Schlüssel)."""
    socketio.emit("info", {"key": key, "p": params}, to=sid)


def error(sid, key, **params):
    socketio.emit("error_msg", {"key": key, "p": params}, to=sid)


def humans(room):
    return [p for p in room["players"].values() if not p.get("bot")]


def board_json(board, hide=False):
    """hide=True (Pause): keine Kacheln senden, nur die Anzahl.
    dims = Groesse des Levels, damit das Brett beim Abraeumen nicht springt."""
    present = set(board.faces)
    tiles = []
    if not hide:
        tiles = [{"x": x, "y": y, "z": z, "face": face, "free": is_free((x, y, z), present)}
                 for (x, y, z), face in board.faces.items()]
    return {"tiles": tiles, "left": len(present), "won": board.is_won(), "dims": board.dims}


def make_code():
    while True:
        code = "".join(random.choices(CODE_CHARS, k=4))
        if code not in rooms:
            return code


def wanted_name(name):
    name = re.sub(r"\s+", " ", str(name or "")).strip()[:16]
    return name or "Spieler"


def clean_name(name, room=None):
    name = wanted_name(name)
    if room:
        vorhanden = {p["name"] for p in room["players"].values()}
        basis, n = name, 2
        while name in vorhanden:
            name = f"{basis} {n}"
            n += 1
    return name


def clean_pid(pid):
    pid = str(pid or "")
    return pid if TOKEN_RE.match(pid) else None


def new_player(name, sid, pid=None, base_name=None, claimed=False, bot=None):
    return {"name": name, "base_name": base_name or name, "pid": pid, "claimed": claimed, "bot": bot,
            "next_at": 0.0, "timebonus": 0, "points": 0, "pairs": 0, "combo": 0, "factor": 1,
            "last_remove": None, "sid": sid, "connected": True, "left_at": None,
            "hints": HINTS_PER_GAME, "board": None, "done": False, "leftover": 0,
            "stack": []}   # Speicher: Liste von {"face": ..., "pos": (x, y, z)}


def board_of(room, token):
    if room["settings"]["mode"] == "versus":
        return room["players"][token]["board"]
    return room["board"]


def ctx():
    """Gibt (token, code, room) des aktuellen Absenders zurück."""
    token = sid_token.get(request.sid)
    code = token_room.get(token)
    room = rooms.get(code)
    if not room or token not in room["players"]:
        return None, None, None
    return token, code, room


def time_left(room):
    if not room["settings"]["limit"]:
        return None
    rest = room["time_left"]
    if room["clock_since"] is not None:
        rest -= time.monotonic() - room["clock_since"]
    return max(0.0, rest)


def can_play(room):
    if room is None or room["state"] != "playing" or room["paused"]:
        return False
    if room["settings"]["limit"] and time_left(room) <= 0:
        return False   # Zeit abgelaufen - es zählt nichts mehr
    return True


def top_face(p):
    return p["stack"][-1]["face"] if p["stack"] else None


def stack_match_index(p, face):
    for i in range(len(p["stack"]) - 1, -1, -1):
        if match_key(p["stack"][i]["face"]) == match_key(face):
            return i
    return None


def board_match_for_stack(board, p):
    """(Brett-Position, Speicher-Index) eines Paares aus freiem Stein + Speicherstein."""
    for i in range(len(p["stack"]) - 1, -1, -1):
        m = board.find_match(p["stack"][i]["face"])
        if m is not None:
            return m, i
    return None


def player_stuck(room, token):
    p = room["players"][token]
    board = board_of(room, token)
    if board is None or board.is_won() or len(p["stack"]) < STACK_MAX:
        return False
    return board_match_for_stack(board, p) is None


def set_paused(room, paused):
    if paused:
        if room["settings"]["limit"]:
            room["time_left"] = time_left(room)
            room["clock_since"] = None
        for p in room["players"].values():
            p["combo"] = 0
            p["last_remove"] = None
        room["paused"] = True
    else:
        if room["settings"]["limit"]:
            room["clock_since"] = time.monotonic()
        room["paused"] = False


# =====================================================================
# PUNKTE UND SPIELENDE
# =====================================================================
def point_factor(room):
    return SPEED_FACTOR if room["settings"]["limit"] == SPEED_LIMIT else 1


def award(p, factor=1):
    jetzt = time.monotonic()
    if p["last_remove"] is not None and jetzt - p["last_remove"] <= COMBO_SECONDS:
        p["combo"] += 1
    else:
        p["combo"] = 1
    p["last_remove"] = jetzt
    p["points"] += (BASE_POINTS + COMBO_BONUS * (min(p["combo"], MAX_COMBO) - 1)) * factor
    p["pairs"] += 1


def resolve_self(p):
    """Zwei passende Steine im eigenen Speicher verschwinden als Paar."""
    gefunden = True
    while gefunden:
        gefunden = False
        st = p["stack"]
        for i in range(len(st)):
            for j in range(i + 1, len(st)):
                if match_key(st[i]["face"]) == match_key(st[j]["face"]):
                    del st[j]
                    del st[i]
                    award(p, p.get("factor", 1))
                    gefunden = True
                    break
            if gefunden:
                break


def resolve_cross(room, code, actor):
    """Geteilt/Koop: Passen die obersten Speichersteine zweier Spieler, verschwinden beide."""
    if room["settings"]["mode"] not in ("shared", "coop"):
        return
    me = room["players"][actor]
    gefunden = True
    while gefunden and me["stack"]:
        gefunden = False
        for t, p in room["players"].items():
            if t == actor or not p["stack"]:
                continue
            if match_key(top_face(p)) == match_key(top_face(me)):
                me["stack"].pop()
                p["stack"].pop()
                award(me, point_factor(room))
                notify_event(code, "cross", {"names": [me["name"], p["name"]]})
                gefunden = True
                break


def wert(room, p):
    return 2 * p["pairs"] if room["settings"]["ranking"] == "tiles" else p["points"]


def build_result(room):
    """Ergebnis als Daten - die Seite baut daraus den Text in ihrer Sprache."""
    spieler = list(room["players"].values())
    res = {"reason": room["reason"], "mode": room["settings"]["mode"], "winner": None, "tie": False,
           "team": None, "solo": None,
           "bonus": [[p["name"], p["timebonus"]] for p in spieler if p.get("timebonus")],
           "leftover": [[p["name"], LEFTOVER_PENALTY * p["leftover"]] for p in spieler if p.get("leftover")]}
    if room["settings"]["mode"] == "coop":
        res["team"] = {"points": sum(p["points"] for p in spieler), "tiles": 2 * sum(p["pairs"] for p in spieler)}
    elif len(spieler) == 1:
        res["solo"] = {"points": spieler[0]["points"], "tiles": 2 * spieler[0]["pairs"]}
    else:
        rang = sorted(spieler, key=lambda p: wert(room, p), reverse=True)
        if wert(room, rang[0]) == wert(room, rang[1]):
            res["tie"] = True
        else:
            res["winner"] = rang[0]["name"]
    return res


def give_time_bonus(room, p):
    if room["settings"]["limit"] and not p.get("timebonus"):
        bonus = int(time_left(room) * TIME_BONUS_PER_SEC)
        if bonus > 0:
            p["timebonus"] = bonus
            p["points"] += bonus


def finish(room, reason):
    if room["state"] != "playing":
        return
    if reason == "cleared":          # Geteilt/Koop: Brett vor Ablauf geräumt
        for p in room["players"].values():
            give_time_bonus(room, p)
    if room["settings"]["limit"]:
        room["time_left"] = time_left(room)
        room["clock_since"] = None
    for p in room["players"].values():
        p["leftover"] = len(p["stack"])
        p["points"] = max(0, p["points"] - LEFTOVER_PENALTY * p["leftover"])
    room["state"] = "finished"
    room["paused"] = False
    room["reason"] = reason
    room["result"] = build_result(room)
    record_game(room)


def counts_as_done(p):
    if p["done"]:
        return True
    return (not p["connected"] and p["left_at"] is not None
            and time.time() - p["left_at"] > GRACE_SECONDS)


def check_finish(room):
    if room["state"] != "playing":
        return
    if room["settings"]["mode"] == "versus":
        if all(counts_as_done(p) for p in room["players"].values()):
            finish(room, "all_done")
    elif room["board"].is_won():
        finish(room, "cleared")


def after_change(room, token, board):
    if room["settings"]["mode"] == "versus" and board.is_won():
        p = room["players"][token]
        if not p["done"]:
            give_time_bonus(room, p)   # VS: eigenes Brett vor Ablauf geräumt
        p["done"] = True
    check_finish(room)


def new_game(room):
    s = room["settings"]
    seed = random.randrange(2 ** 31)   # gleiche Kacheln für alle im VS-Modus
    level = LEVELS.get(s.get("level")) or LEVELS["turtle"]
    if s["mode"] == "versus":
        room["board"] = None
        for p in room["players"].values():
            p["board"] = Board(seed=seed, layout=level["tiles"])
    else:
        room["board"] = Board(seed=seed, layout=level["tiles"])
        for p in room["players"].values():
            p["board"] = None
    jetzt = time.monotonic()
    for p in room["players"].values():
        p.update({"points": 0, "pairs": 0, "combo": 0, "last_remove": None, "hints": HINTS_PER_GAME,
                  "done": False, "stack": [], "leftover": 0, "timebonus": 0, "factor": point_factor(room),
                  "next_at": jetzt + 2.0, "bot_idle": 0, "bot_unload": False, "bot_last_back": None})
    room.update({"state": "playing", "paused": False, "reason": None, "result": None,
                 "time_left": float(s["limit"]), "clock_since": jetzt if s["limit"] else None})


# =====================================================================
# SPIELZÜGE (werden von Menschen und Bots benutzt)
# =====================================================================
def do_pick(room, code, token, pos):
    """Gibt einen Meldungs-Schlüssel zurück, wenn der Zug nicht ging, sonst None."""
    board = board_of(room, token)
    if board is None:
        return "blocked"
    me = room["players"][token]
    if pos not in board.faces:
        return "snatched"
    if not is_free(pos, set(board.faces)):
        return "blocked"
    idx = stack_match_index(me, board.faces[pos])
    if idx is not None:
        board.remove_with(pos, me["stack"][idx]["face"])   # Paar: Brett-Stein + Speicherstein
        del me["stack"][idx]
        award(me, point_factor(room))
        resolve_cross(room, code, token)
    elif len(me["stack"]) < STACK_MAX:
        face, _ = board.take(pos)
        me["stack"].append({"face": face, "pos": pos})
        resolve_self(me)
        resolve_cross(room, code, token)
    else:
        return "stack_full"
    after_change(room, token, board)
    broadcast(code)
    return None


def do_put_back(room, code, token):
    me = room["players"][token]
    board = board_of(room, token)
    if board is None or not me["stack"]:
        return "putback_fail"
    eintrag = me["stack"][-1]
    if not board.put_back(eintrag["pos"], eintrag["face"]):
        return "putback_fail"
    me["stack"].pop()
    me["points"] = max(0, me["points"] - PUT_BACK_PENALTY)
    me["combo"] = 0
    me["last_remove"] = None
    resolve_self(me)
    resolve_cross(room, code, token)
    if room["settings"]["mode"] == "versus":
        me["done"] = False
    broadcast(code)
    return None


def do_reshuffle(room, code, token):
    board = board_of(room, token)
    me = room["players"][token]
    if board.reshuffle():
        key = "reshuffled"
    else:
        key = "unsolvable"
        if room["settings"]["mode"] == "versus":
            me["done"] = True
            check_finish(room)
        else:
            finish(room, "stuck")
    broadcast(code)
    notify(code, key, name=me["name"])


# =====================================================================
# SENDEN AN DIE SEITEN
# =====================================================================
def player_infos(room):
    mode = room["settings"]["mode"]
    jetzt = time.monotonic()
    aktiv = can_play(room)
    infos = []
    for t, p in room["players"].items():
        combo, secs = 0, 0.0
        if aktiv and p["combo"] and p["last_remove"] is not None:
            rest = COMBO_SECONDS - (jetzt - p["last_remove"])
            if rest > 0:
                combo, secs = p["combo"], round(rest, 2)
        board = p["board"] if mode == "versus" else room["board"]
        infos.append((t, {
            "name": p["name"], "points": p["points"], "tiles": 2 * p["pairs"],
            "combo": combo, "comboSecs": secs,
            "left": len(board.faces) if board else None, "stored": len(p["stack"]),
            "host": t == room["host"], "connected": p["connected"], "done": p["done"],
            "bot": p.get("bot"), "protected": bool(p.get("claimed")),
        }))
    return infos


def broadcast(code):
    room = rooms.get(code)
    if not room:
        return
    infos = player_infos(room)
    team = None
    if room["settings"]["mode"] == "coop":
        team = {"points": sum(p["points"] for p in room["players"].values()),
                "tiles": 2 * sum(p["pairs"] for p in room["players"].values())}
    ansicht = room["state"] != "lobby"
    rest = time_left(room) if ansicht else None
    cache = {}

    def bj(b):
        if id(b) not in cache:
            cache[id(b)] = board_json(b, room["paused"])
        return cache[id(b)]

    for token, me in room["players"].items():
        if not me["connected"] or not me["sid"]:
            continue   # getrennte Spieler und Bots bekommen nichts
        board = board_of(room, token) if ansicht else None
        partner_tops, others = [], []
        if ansicht and room["settings"]["mode"] in ("shared", "coop"):
            partner_tops = [{"name": p2["name"], "face": top_face(p2)}
                            for t2, p2 in room["players"].items() if t2 != token and p2["stack"]]
        if ansicht and room["settings"]["mode"] == "versus":
            others = [{"name": p2["name"], "board": bj(p2["board"])}
                      for t2, p2 in room["players"].items() if t2 != token and p2["board"] is not None]
        socketio.emit("room_state", {
            "version": VERSION, "code": code, "state": room["state"], "settings": room["settings"],
            "levels": LEVEL_LIST if room["state"] == "lobby" else None,
            "isHost": token == room["host"], "hintsLeft": me["hints"], "paused": room["paused"],
            "timeLeft": rest, "players": [dict(info, you=(t == token)) for t, info in infos],
            "team": team, "result": room["result"],
            "board": bj(board) if board is not None else None,
            "stack": [e["face"] for e in me["stack"]] if ansicht else [], "stackMax": STACK_MAX,
            "stuck": ansicht and can_play(room) and player_stuck(room, token),
            "penalty": PUT_BACK_PENALTY, "leftoverPenalty": LEFTOVER_PENALTY,
            "timeBonus": TIME_BONUS_PER_SEC, "speedLimit": SPEED_LIMIT, "speedFactor": SPEED_FACTOR,
            "others": others, "partnerTops": partner_tops, "maxPlayers": MAX_PLAYERS,
        }, to=me["sid"])


def notify_event(code, event, data):
    room = rooms.get(code)
    if not room:
        return
    for p in room["players"].values():
        if p["connected"] and p["sid"]:
            socketio.emit(event, data, to=p["sid"])


def notify(code, key, **params):
    notify_event(code, "info", {"key": key, "p": params})


def pick_host(room):
    """Neuer Host: verbundene Menschen zuerst, nie ein Bot (außer es gibt keine Menschen)."""
    kandidaten = [t for t, p in room["players"].items() if p["connected"] and not p.get("bot")]
    kandidaten = kandidaten or [t for t, p in room["players"].items() if not p.get("bot")]
    return (kandidaten or list(room["players"]))[0]


def delete_room(code):
    room = rooms.pop(code, None)
    if room:
        for t in list(room["players"]):
            token_room.pop(t, None)


# =====================================================================
# SPIELER ENTFERNEN / ZURÜCKKEHREN / AUFRÄUMEN
# =====================================================================
def remove_player(token):
    code = token_room.pop(token, None)
    room = rooms.get(code)
    if not room:
        return
    room["players"].pop(token, None)
    if not humans(room):
        delete_room(code)          # nur noch Bots übrig -> Raum schließen
        return
    if room["host"] == token:
        room["host"] = pick_host(room)
    check_finish(room)
    broadcast(code)


def detach_player(room, code, token):
    """Spieler verlässt ein laufendes Spiel: Platz bleibt, Rückkehr mit Code + Spitzname."""
    p = room["players"].pop(token)
    platzhalter = "x" + secrets.token_hex(16)
    room["players"][platzhalter] = p
    token_room.pop(token, None)
    token_room[platzhalter] = code
    p.update({"connected": False, "sid": None, "left_at": time.time()})
    if room["host"] == token:
        room["host"] = platzhalter
        room["host"] = pick_host(room)


def reattach_player(room, code, old_token, new_token, sid):
    p = room["players"].pop(old_token)
    room["players"][new_token] = p
    token_room.pop(old_token, None)
    token_room[new_token] = code
    if room["host"] == old_token:
        room["host"] = new_token
    p.update({"sid": sid, "connected": True, "left_at": None})


def drop_disconnected(room):
    for t in [t for t, p in room["players"].items() if not p["connected"]]:
        remove_player(t)


def tidy_room(code, room, jetzt):
    if room["state"] == "lobby":
        for token, p in list(room["players"].items()):
            if not p["connected"] and p["left_at"] and jetzt - p["left_at"] > GRACE_SECONDS:
                remove_player(token)
    else:
        menschen = humans(room)
        if menschen and all(not p["connected"] for p in menschen):
            zuletzt = max(p["left_at"] or 0 for p in menschen)
            if jetzt - zuletzt > ROOM_TIMEOUT:
                delete_room(code)


def check_time_up(code, room):
    if room["state"] != "playing" or room["paused"]:
        return
    if room["settings"]["limit"] and time_left(room) <= 0:
        finish(room, "time")
        broadcast(code)
    elif room["settings"]["mode"] == "versus":
        check_finish(room)
        if room["state"] != "playing":
            broadcast(code)


# =====================================================================
# BOTS
# =====================================================================
def bot_move(room, code, token):
    """Ein Zug für einen Bot."""
    me = room["players"][token]
    lvl = BOT_LEVELS.get(me["bot"], BOT_LEVELS["medium"])
    board = board_of(room, token)
    if board is None or me["done"] or board.is_won():
        return
    treffer = board_match_for_stack(board, me)
    if treffer is not None:                       # 1) Paar mit einem Speicherstein
        me["bot_idle"] = 0
        do_pick(room, code, token, treffer[0])
        return
    idle = me.get("bot_idle", 0)                  # Züge ohne Paar
    if me.get("bot_unload"):                      # Speicher komplett zurücklegen
        if me["stack"]:
            me["bot_last_back"] = me["stack"][-1]["pos"]
            do_put_back(room, code, token)
            return
        me["bot_unload"] = False
        if idle > 3 * STACK_MAX:                  # lange nichts gegangen: neu mischen
            me["bot_idle"] = 0
            do_reshuffle(room, code, token)
            return
    if len(me["stack"]) < STACK_MAX:
        zug = board.find_move()
        if zug and random.random() >= lvl["mistake"]:
            do_pick(room, code, token, zug[0])    # 2) ersten Stein eines freien Paares nehmen
            return
        frei = board.free_tiles()                 # 3) kein Paar frei (oder Fehler): irgendein Stein
        andere = [q for q in frei if q != me.get("bot_last_back")]
        if frei:
            me["bot_idle"] = idle + 1
            do_pick(room, code, token, random.choice(andere or frei))
        return
    if player_stuck(room, token):                 # 4) festgefahren: Speicher leeren
        me["bot_idle"] = idle + 1
        me["bot_unload"] = True
        me["bot_last_back"] = me["stack"][-1]["pos"]
        do_put_back(room, code, token)


def bot_loop():
    print("Bots bereit.")
    while True:
        time.sleep(0.15)
        try:
            with lock:
                jetzt = time.monotonic()
                for code in list(rooms):
                    room = rooms.get(code)
                    if not room or not can_play(room):
                        continue
                    for token, p in list(room["players"].items()):
                        if not p.get("bot") or jetzt < p["next_at"] or not can_play(room):
                            continue
                        lo, hi = BOT_LEVELS.get(p["bot"], BOT_LEVELS["medium"])["delay"]
                        p["next_at"] = jetzt + random.uniform(lo, hi)
                        try:
                            bot_move(room, code, token)
                        except Exception:
                            traceback.print_exc()
        except Exception:
            traceback.print_exc()


# =====================================================================
# HINTERGRUND-TIMER
# =====================================================================
def housekeeping_loop():
    """Jede Sekunde: Zeitlimit und VS-Ende prüfen. Alle 10 s: aufräumen.
    Fehler werden abgefangen, damit dieser Timer nie stehen bleibt."""
    tick = 0
    print("Hintergrund-Timer läuft.")
    while True:
        time.sleep(1)
        tick += 1
        try:
            with lock:
                jetzt = time.time()
                for code in list(rooms):
                    room = rooms.get(code)
                    if not room:
                        continue
                    try:
                        check_time_up(code, room)
                        if tick % 10 == 0 and code in rooms:
                            tidy_room(code, room, jetzt)
                    except Exception:
                        print("Fehler im Hintergrund-Timer (Raum " + str(code) + "):")
                        traceback.print_exc()
                if tick % 60 == 0:   # alte Einträge der Anfrage-Begrenzung entfernen
                    alt = time.monotonic() - 300
                    for sid in [s for s, b in buckets.items() if b[1] < alt]:
                        buckets.pop(sid, None)
                        last_create.pop(sid, None)
        except Exception:
            traceback.print_exc()


_started = False


def start_background():
    global _started
    if not _started:
        _started = True
        socketio.start_background_task(housekeeping_loop)
        socketio.start_background_task(bot_loop)


# =====================================================================
# SEITEN (HTTP)
# =====================================================================
def build_start():
    """Öffentliche Startseite: Vorlage static/start.html mit Levels und Adresse füllen."""
    try:
        with open(os.path.join(STATIC_DIR, "start.html"), encoding="utf-8") as f:
            page = f.read()
    except OSError:
        return None     # Datei fehlt: "/" zeigt wie früher direkt das Spiel
    shown = [l["id"] for l in LEVEL_LIST if l["builtin"]]
    levels = [{"id": i, "name": LEVELS[i]["name"], "tiles": [list(t) for t in LEVELS[i]["tiles"]]} for i in shown]
    data = json.dumps(levels, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    return page.replace("{{LEVELS}}", data).replace("{{MEISTE}}", str(max(len(l["tiles"]) for l in levels)))


START_PAGE = build_start()
# Eigene Adresse für Suchmaschinen. Bei eigener Domain in Render SEITEN_URL setzen, z. B. https://meinspiel.de
SITE_URL = (os.environ.get("SEITEN_URL") or os.environ.get("RENDER_EXTERNAL_URL")
            or "https://mahjong-multisolitaer.onrender.com").rstrip("/")


@app.route("/")
def index():
    room = request.args.get("room", "")
    if room:            # alte Einladungslinks: /?room=CODE
        return redirect("/spielen?" + urlencode({"room": room[:8]}))
    if START_PAGE is None:
        return play()
    resp = make_response(START_PAGE.replace("{{URL}}", SITE_URL))
    resp.headers["Content-Type"] = "text/html; charset=utf-8"
    resp.headers["Cache-Control"] = "no-cache"
    return resp


@app.route("/spielen")
def play():
    """Das Spiel selbst."""
    return send_from_directory(STATIC_DIR, "index.html")


@app.route("/robots.txt")
def robots():
    resp = make_response(f"User-agent: *\nAllow: /\nSitemap: {SITE_URL}/sitemap.xml\n")
    resp.headers["Content-Type"] = "text/plain; charset=utf-8"
    return resp


@app.route("/sitemap.xml")
def sitemap():
    resp = make_response('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
                         f"<url><loc>{SITE_URL}/</loc></url></urlset>")
    resp.headers["Content-Type"] = "application/xml; charset=utf-8"
    return resp


@app.route("/sw.js")
def service_worker():
    """Service Worker für die App (PWA) - muss im Hauptverzeichnis liegen."""
    resp = make_response(send_from_directory(STATIC_DIR, "sw.js"))
    resp.headers["Service-Worker-Allowed"] = "/"
    resp.headers["Cache-Control"] = "no-cache"
    return resp


@app.route("/manifest.webmanifest")
def manifest():
    resp = make_response(send_from_directory(STATIC_DIR, "manifest.webmanifest"))
    resp.headers["Content-Type"] = "application/manifest+json"
    return resp


@app.route("/editor")
def editor():
    """Level-Editor: Levels bauen und als JSON-Datei speichern."""
    return send_from_directory(STATIC_DIR, "editor.html")


@app.route("/levels.json")
def levels_json():
    """Alle Levels (für den Editor als Vorlage)."""
    return jsonify([{"id": lid, "name": lv["name"], "builtin": lv["builtin"],
                     "tiles": [list(t) for t in lv["tiles"]]} for lid, lv in LEVELS.items()])


@app.route("/impressum")
def impressum():
    return send_from_directory(STATIC_DIR, "impressum.html")


@app.route("/datenschutz")
def datenschutz():
    return send_from_directory(STATIC_DIR, "datenschutz.html")


@app.route("/nutzungsbedingungen")
def nutzungsbedingungen():
    return send_from_directory(STATIC_DIR, "nutzungsbedingungen.html")


# =====================================================================
# VERBINDUNG UND RÄUME
# =====================================================================
@socketio.on("hello")
@guarded
def on_hello(data):
    sid = request.sid
    token = str(as_dict(data).get("token", ""))
    if not TOKEN_RE.match(token):
        return
    sid_token[sid] = token
    code = token_room.get(token)
    room = rooms.get(code)
    if room and token in room["players"]:
        room["players"][token].update({"sid": sid, "connected": True, "left_at": None})
        broadcast(code)
        socketio.emit("chat_history", room["chat"], to=sid)
    else:
        token_room.pop(token, None)
        socketio.emit("no_room", {}, to=sid)


def prepare_name(data, sid, room=None):
    """Spitzname + PIN prüfen. Gibt (Name, Basisname, geschützt) oder None zurück."""
    base = wanted_name(data.get("name"))
    ok, key, claimed = check_name_pin(base, data.get("pin"))
    if not ok:
        error(sid, key, name=base)
        return None
    return clean_name(base, room), base, claimed


@socketio.on("create_room")
@guarded
def on_create(data):
    sid = request.sid
    data = as_dict(data)
    token = sid_token.get(sid)
    if not token:
        error(sid, "reload")
        return
    jetzt = time.monotonic()
    if jetzt - last_create.get(sid, 0) < CREATE_COOLDOWN:
        error(sid, "too_fast")
        return
    if len(rooms) >= MAX_ROOMS:
        error(sid, "server_full")
        return
    vorbereitet = prepare_name(data, sid)
    if not vorbereitet:
        return
    name, base, claimed = vorbereitet
    last_create[sid] = jetzt
    remove_player(token)
    code = make_code()
    rooms[code] = {
        "state": "lobby", "host": token, "settings": dict(DEFAULT_SETTINGS), "board": None,
        "paused": False, "time_left": 0.0, "clock_since": None, "reason": None, "result": None,
        "chat": [],
        "players": {token: new_player(name, sid, clean_pid(data.get("pid")), base, claimed)},
    }
    token_room[token] = code
    broadcast(code)
    socketio.emit("chat_history", [], to=sid)


@socketio.on("join_game")
@guarded
def on_join(data):
    sid = request.sid
    data = as_dict(data)
    token = sid_token.get(sid)
    if not token:
        error(sid, "reload")
        return
    code = str(data.get("code", "")).strip().upper()
    room = rooms.get(code)
    if not room:
        error(sid, "room_not_found")
        return
    if token in room["players"]:
        broadcast(code)
        return
    # Rückkehr: getrennter Spieler mit gleichem Spitznamen (geschützte Namen brauchen den PIN)
    wunsch = wanted_name(data.get("name")).lower()
    alter_platz = next((t for t, p in room["players"].items()
                        if not p["connected"] and not p.get("bot") and p["name"].lower() == wunsch), None)
    if alter_platz:
        if room["players"][alter_platz].get("claimed") and not prepare_name(data, sid):
            return
        remove_player(token)
        reattach_player(room, code, alter_platz, token, sid)
        broadcast(code)
        socketio.emit("chat_history", room["chat"], to=sid)
        notify(code, "back", name=room["players"][token]["name"])
        return
    if room["state"] != "lobby":
        error(sid, "game_running")
        return
    if len(room["players"]) >= MAX_PLAYERS:
        error(sid, "room_full")
        return
    vorbereitet = prepare_name(data, sid, room)
    if not vorbereitet:
        return
    name, base, claimed = vorbereitet
    remove_player(token)
    room["players"][token] = new_player(name, sid, clean_pid(data.get("pid")), base, claimed)
    token_room[token] = code
    broadcast(code)
    socketio.emit("chat_history", room["chat"], to=sid)


@socketio.on("get_scores")
@guarded
def on_get_scores(*args):
    socketio.emit("scores", leaderboard(today()), to=request.sid)


@socketio.on("set_settings")
@guarded
def on_set_settings(data):
    token, code, room = ctx()
    if not room or room["host"] != token or room["state"] != "lobby":
        return
    data = as_dict(data)
    s = room["settings"]
    if data.get("mode") in MODES:
        s["mode"] = data["mode"]
    try:
        limit = int(data.get("limit", s["limit"]))
    except (TypeError, ValueError):
        limit = s["limit"]
    if limit in LIMITS:
        s["limit"] = limit
    if data.get("ranking") in RANKINGS:
        s["ranking"] = data["ranking"]
    if data.get("level") in LEVELS:
        s["level"] = data["level"]
    broadcast(code)


@socketio.on("add_bot")
@guarded
def on_add_bot(data):
    token, code, room = ctx()
    if not room or room["host"] != token or room["state"] != "lobby":
        return
    if len(room["players"]) >= MAX_PLAYERS:
        return
    level = as_dict(data).get("level")
    if level not in BOT_LEVELS:
        level = "medium"
    bot_token = "bot_" + secrets.token_hex(8)
    nummer = sum(1 for p in room["players"].values() if p.get("bot")) + 1
    name = clean_name("Bot" + ("" if nummer == 1 else " " + str(nummer)), room)
    room["players"][bot_token] = new_player(name, None, bot=level)
    token_room[bot_token] = code
    broadcast(code)


@socketio.on("remove_bots")
@guarded
def on_remove_bots(*args):
    token, code, room = ctx()
    if not room or room["host"] != token or room["state"] == "playing":
        return
    for t in [t for t, p in room["players"].items() if p.get("bot")]:
        room["players"].pop(t, None)
        token_room.pop(t, None)
    broadcast(code)


@socketio.on("start_game")
@guarded
def on_start(*args):
    token, code, room = ctx()
    if not room or room["host"] != token or room["state"] not in ("lobby", "finished"):
        return
    drop_disconnected(room)
    if code not in rooms:
        return
    new_game(room)
    broadcast(code)


@socketio.on("to_lobby")
@guarded
def on_to_lobby(*args):
    token, code, room = ctx()
    if not room or room["host"] != token or room["state"] != "finished":
        return
    drop_disconnected(room)
    if code not in rooms:
        return
    room.update({"state": "lobby", "board": None, "result": None, "paused": False})
    for p in room["players"].values():
        p.update({"board": None, "done": False, "stack": []})
    broadcast(code)


# =====================================================================
# SPIEL
# =====================================================================
@socketio.on("pick")
@guarded
def on_pick(data):
    token, code, room = ctx()
    if not can_play(room):
        return
    pos = parse_pos(as_dict(data).get("p"))
    if pos is None:
        return
    fehler = do_pick(room, code, token, pos)
    if fehler:
        say(request.sid, fehler)


@socketio.on("put_back")
@guarded
def on_put_back(*args):
    token, code, room = ctx()
    if not can_play(room):
        return
    fehler = do_put_back(room, code, token)
    if fehler:
        say(request.sid, fehler)


@socketio.on("time_up")
@guarded
def on_time_up(*args):
    """Die Seite meldet 0:00 - der Server prüft mit seiner eigenen Uhr (1 s Spielraum)."""
    token, code, room = ctx()
    if not room or room["state"] != "playing" or room["paused"]:
        return
    if room["settings"]["limit"] and time_left(room) <= 1.0:
        finish(room, "time")
    broadcast(code)


@socketio.on("hint")
@guarded
def on_hint(*args):
    token, code, room = ctx()
    if not can_play(room):
        return
    me = room["players"][token]
    board = board_of(room, token)
    if board is None:
        return
    if me["hints"] <= 0:
        say(request.sid, "no_hints")
        return
    treffer = board_match_for_stack(board, me)
    if treffer is not None:
        hinweis = {"p1": list(treffer[0]), "stack": True, "stackIndex": treffer[1]}
    else:
        zug = board.find_move() if len(me["stack"]) < STACK_MAX else None
        if not zug:
            say(request.sid, "no_move")
            return
        hinweis = {"p1": list(zug[0]), "p2": list(zug[1])}
    me["hints"] -= 1
    hinweis["hintsLeft"] = me["hints"]
    socketio.emit("hint", hinweis, to=request.sid)


@socketio.on("reshuffle")
@guarded
def on_reshuffle(*args):
    token, code, room = ctx()
    if not can_play(room) or not player_stuck(room, token):
        return
    do_reshuffle(room, code, token)


@socketio.on("toggle_pause")
@guarded
def on_pause(*args):
    token, code, room = ctx()
    if not room or room["state"] != "playing":
        return
    name = room["players"][token]["name"]
    set_paused(room, not room["paused"])
    broadcast(code)
    notify(code, "paused" if room["paused"] else "resumed", name=name)


@socketio.on("chat")
@guarded
def on_chat(data):
    token, code, room = ctx()
    if not room:
        return
    me = room["players"][token]
    jetzt = time.monotonic()
    if jetzt - me.get("last_chat", 0) < CHAT_COOLDOWN:
        return
    text = re.sub(r"\s+", " ", str(as_dict(data).get("text", ""))).strip()[:CHAT_MAX]
    if not text:
        return
    me["last_chat"] = jetzt
    nachricht = {"name": me["name"], "text": text, "t": int(time.time())}
    room["chat"].append(nachricht)
    del room["chat"][:-CHAT_HISTORY]
    notify_event(code, "chat", nachricht)


@socketio.on("leave_room")
@guarded
def on_leave(*args):
    token, code, room = ctx()
    if token:
        if room["state"] == "lobby":
            remove_player(token)
        else:
            name = room["players"][token]["name"]
            detach_player(room, code, token)
            broadcast(code)
            notify(code, "left", name=name)
    socketio.emit("no_room", {}, to=request.sid)


@socketio.on("disconnect")
def on_disconnect(*args):
    with lock:
        sid = request.sid
        buckets.pop(sid, None)
        last_create.pop(sid, None)
        token = sid_token.pop(sid, None)
        code = token_room.get(token)
        room = rooms.get(code)
        if not room or token not in room["players"]:
            return
        p = room["players"][token]
        if p["sid"] != sid:
            return   # Spieler hat sich schon mit einer neuen Verbindung gemeldet
        p.update({"connected": False, "sid": None, "left_at": time.time()})
        if room["host"] == token:
            room["host"] = pick_host(room)
        broadcast(code)


# Hintergrund-Aufgaben starten (auch wenn ein Online-Server die Datei lädt)
start_background()

if __name__ == "__main__":
    port = int(os.environ.get("PORT", "5000"))
    print(f"Mahjong-Server auf Port {port} - Entwicklermodus: {'an' if DEV else 'aus'}")
    socketio.run(app, host="0.0.0.0", port=port, debug=DEV, use_reloader=DEV,
                 allow_unsafe_werkzeug=True)
