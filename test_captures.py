"""Captures d'écran de la vue 3D, en format ordinateur et téléphone.

Usage :
    pip install playwright && playwright install chromium
    python test_captures.py

Les images vont dans ./captures/. Les erreurs JavaScript sont affichées.
Le rendu passe par SwiftShader (WebGL logiciel) : c'est lent mais ça marche sans GPU.
La page lit evenements.json : elle est servie par un petit serveur local lancé ici.
"""
import functools
import http.server
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ICI = Path(__file__).parent
SERVEUR = http.server.ThreadingHTTPServer(
    ("127.0.0.1", 0),
    functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ICI)),
)
SERVEUR.RequestHandlerClass.log_message = lambda *a: None
threading.Thread(target=SERVEUR.serve_forever, daemon=True).start()
PAGE = f"http://127.0.0.1:{SERVEUR.server_address[1]}/index.html"
SORTIE = ICI / "captures"
SORTIE.mkdir(exist_ok=True)

FORMATS = [("ordinateur", 1200, 750, False), ("telephone", 390, 780, True)]

with sync_playwright() as p:
    nav = p.chromium.launch(args=["--use-gl=swiftshader", "--enable-unsafe-swiftshader"])
    for nom, w, h, tactile in FORMATS:
        ctx = nav.new_context(viewport={"width": w, "height": h}, has_touch=tactile, is_mobile=tactile)
        page = ctx.new_page()
        page.on("pageerror", lambda e: print("ERREUR JS :", e))
        page.goto(PAGE)
        page.wait_for_timeout(2500)

        def capture(etape):
            page.screenshot(path=SORTIE / f"{nom}-{etape}.png")
            etat = page.evaluate("dbg()")
            etat.pop("ya", None)
            print(nom, etape, etat, "|", page.inner_text("#sw"))

        capture("1-vue-ensemble")
        for _ in range(3):
            page.click("#zi")
        page.wait_for_timeout(2000)
        capture("2-zoom")
        page.click("#nx")
        page.wait_for_timeout(2000)
        capture("3-piece-suivante")
        barre = page.locator("#rl").bounding_box()
        page.mouse.click(barre["x"] + barre["width"] * 0.75, barre["y"] + 20)
        page.wait_for_timeout(2000)
        capture("4-barre-epoques")
        page.click("#sc")
        page.wait_for_timeout(2000)
        capture("5-echelle-log")
        ctx.close()
    nav.close()
