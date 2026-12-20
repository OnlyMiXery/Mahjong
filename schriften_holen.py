"""schriften_holen.py - lädt die Theme-Schriften EINMALIG herunter und legt sie
im Ordner static/fonts/ ab. Danach lädt das Spiel keine Schriften mehr von Google
(datenschutzfreundlich, schneller, funktioniert auch in der installierten App).

Benutzung (im Ordner mahjong):   python schriften_holen.py
Danach den Ordner static/fonts mit zu GitHub hochladen.
Alle Schriften stehen unter der SIL Open Font License (frei nutzbar).
"""
import os
import re
import urllib.parse
import urllib.request

HIER = os.path.dirname(os.path.abspath(__file__))
ZIEL = os.path.join(HIER, "static", "fonts")
CJK_ZEICHEN = "一二三四五六七八九萬東南西北中發梅蘭菊竹春夏秋冬"

# Theme -> Liste von Google-Fonts-Angaben
SCHRIFTEN = {
    "classic": ["Cormorant Garamond:wght@600;700",
                "Noto Serif SC:wght@700&text=" + urllib.parse.quote(CJK_ZEICHEN)],
    "nature": ["Fraunces:opsz,wght@9..144,700;9..144,800"],
    "retro": ["Press Start 2P"],
    "future": ["Orbitron:wght@600;700;800"],
    "ocean": ["Quicksand:wght@500;600;700"],
}
# Ein moderner Browser-Name, damit Google das kleine WOFF2-Format liefert
UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/124.0 Safari/537.36")


def laden(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read()


def main():
    os.makedirs(os.path.join(ZIEL, "files"), exist_ok=True)
    for theme, liste in SCHRIFTEN.items():
        css_gesamt = []
        nummer = 0
        for angabe in liste:
            name, _, rest = angabe.partition(":")
            familie = name.replace(" ", "+") + (":" + rest if rest else "")
            url = "https://fonts.googleapis.com/css2?display=swap&family=" + familie
            css = laden(url).decode("utf-8")

            def ersetzen(m):
                nonlocal nummer
                nummer += 1
                datei = f"{theme}-{nummer}.woff2"
                with open(os.path.join(ZIEL, "files", datei), "wb") as f:
                    f.write(laden(m.group(1)))
                return f"url(/static/fonts/files/{datei})"

            css = re.sub(r"url\((https://[^)]+)\)", ersetzen, css)
            css_gesamt.append(css)
        with open(os.path.join(ZIEL, theme + ".css"), "w", encoding="utf-8") as f:
            f.write("/* lokal gespeichert von schriften_holen.py */\n" + "\n".join(css_gesamt))
        print(f"{theme}: {nummer} Schriftdatei(en) gespeichert")
    print("Fertig! Ordner static/fonts jetzt mit hochladen.")


if __name__ == "__main__":
    main()
