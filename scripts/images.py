"""Images des événements, sous licence libre, avec leurs crédits.

Pour chaque événement de evenements.json qui a un article dans `wikipedia` :
1. trouve l'image principale de l'article (API de Wikipédia, `pageimages`) ;
2. lit sa licence et son auteur (API, `imageinfo` + `extmetadata`, valable pour Commons) ;
3. refuse tout ce qui n'est pas domaine public, CC0, CC BY, CC BY-SA, Licence Art Libre ou « Attribution » de Commons
   (donc tout NC, ND, usage loyal, statut inconnu ou licence absente) ;
4. télécharge la vignette de 960 px, la réduit à 800 px et l'enregistre en WebP dans assets/illustrations/ ;
5. écrit la table `images` de evenements.json et le fichier CREDITS.md.

Usage : python3 scripts/images.py            (reprend où il s'était arrêté : les fichiers déjà là ne sont pas retéléchargés)
        python3 scripts/images.py --verifier (n'écrit rien, liste ce qui serait refusé)
Il faut Pillow (pip install pillow). Spécification : docs/format-evenements.md § 6.
"""
import html
import io
import json
import re
import sys
import time
import unicodedata
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image

ICI = Path(__file__).resolve().parent.parent
DONNEES = ICI / "evenements.json"
DOSSIER = ICI / "assets" / "illustrations"
CREDITS = ICI / "CREDITS.md"
API = "https://fr.wikipedia.org/w/api.php"
ENTETES = {"User-Agent": "frise-big-bang/1.0 (frise chronologique, script de crédits d'images)"}
LARGEUR = 800
VIGNETTE = 960  # largeur standard de Wikimedia, déjà en cache (une largeur libre est générée à la demande et vite limitée)
VERIFIER = "--verifier" in sys.argv


def appel(url, essais=6):
    """GET avec reprise sur 429 / 5xx."""
    for n in range(essais):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=ENTETES), timeout=60) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code not in (429, 500, 502, 503, 504) or n == essais - 1:
                raise
            time.sleep(max(int(e.headers.get("Retry-After") or 0), 5 * 2 ** n))
        except urllib.error.URLError:
            if n == essais - 1:
                raise
            time.sleep(5 * 2 ** n)


def api(**p):
    p.update(action="query", format="json", formatversion=2)
    return json.loads(appel(API + "?" + urllib.parse.urlencode(p)))["query"]


def par_paquets(liste, n=50):
    for i in range(0, len(liste), n):
        yield liste[i:i + n]


def texte(h):
    """Texte brut d'un champ HTML de extmetadata."""
    t = html.unescape(re.sub(r"<[^>]+>", " ", h or ""))
    return re.sub(r"\s+", " ", t).strip()


def licence_libre(nom):
    """Nom de licence normalisé si elle est acceptée, sinon None."""
    n = (nom or "").strip()
    if not n or re.search(r"\b(NC|ND)\b|non[- ]?commercial|no[- ]?deriv|fair use|non[- ]?free", n, re.I):
        return None
    if re.match(r"^(public domain|domaine public|pd\b|pd-)", n, re.I):
        return "Domaine public"
    if re.match(r"^cc0", n, re.I):
        return "CC0"
    if re.match(r"^(fal|licence art libre|free art)", n, re.I):
        return "Licence Art Libre"
    if re.match(r"^attribution$", n, re.I):
        return "Attribution"
    m = re.match(r"^cc[- ]by(-sa)?(?:[- ](\d\.\d))?", n, re.I)
    if m:
        return "CC BY" + ("-SA" if m.group(1) else "") + (" " + m.group(2) if m.group(2) else "")
    return None


def nom_fichier(titre):
    s = unicodedata.normalize("NFKD", titre).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")[:60] + ".webp"


def main():
    D = json.loads(DONNEES.read_text(encoding="utf-8"))
    titres = [e[2] for p in D["epoques"] for e in p["e"]]
    articles = {t: D["wikipedia"][t] for t in titres if t in D["wikipedia"]}

    # 1. image principale de chaque article (redirections suivies)
    fichier_de = {}
    for lot in par_paquets(sorted(set(articles.values()))):
        q = api(titles="|".join(lot), redirects=1, prop="pageimages", piprop="name")
        alias = {r["from"]: r["to"] for r in q.get("normalized", []) + q.get("redirects", [])}
        pages = {p["title"]: p.get("pageimage") for p in q["pages"]}
        for a in lot:
            b = a
            while b in alias:
                b = alias[b]
            fichier_de[a] = pages.get(b)
        time.sleep(2)

    # 2. licence, auteur, vignette de chaque fichier
    info = {}
    noms = sorted({f for f in fichier_de.values() if f})
    for lot in par_paquets(noms):
        q = api(titles="|".join("Fichier:" + f for f in lot), prop="imageinfo",
                iiprop="url|extmetadata", iiurlwidth=VIGNETTE)
        for p in q["pages"]:
            ii = (p.get("imageinfo") or [{}])[0]
            m = ii.get("extmetadata", {})
            val = lambda k: (m.get(k) or {}).get("value", "")
            info[p["title"].split(":", 1)[1].replace(" ", "_")] = {
                "url": ii.get("thumburl") or ii.get("url"),
                "page": ii.get("descriptionurl", ""),
                "licence": val("LicenseShortName"),
                "url_licence": val("LicenseUrl"),
                "auteur": texte(val("Artist")) or texte(val("Credit")),
                "non_libre": val("NonFree") == "true",
            }
        time.sleep(2)

    # 3. tri, téléchargement, conversion
    DOSSIER.mkdir(parents=True, exist_ok=True)
    images, sans, refus = {}, [], []
    for t in titres:
        a = articles.get(t)
        f = fichier_de.get(a) if a else None
        i = info.get((f or "").replace(" ", "_"))
        if not i or not i["url"]:
            sans.append((t, "pas d'article" if not a else "article sans image"))
            continue
        lic = None if i["non_libre"] else licence_libre(i["licence"])
        if not lic:
            refus.append((t, f, i["licence"] or "licence absente"))
            continue
        nom = nom_fichier(t)
        chemin = DOSSIER / nom
        if not VERIFIER and not chemin.exists():
            brut = appel(i["url"])
            im = Image.open(io.BytesIO(brut))
            im.seek(0)
            im = im.convert("RGBA" if im.mode in ("RGBA", "LA", "P") else "RGB")
            if im.width > LARGEUR:
                im = im.resize((LARGEUR, round(im.height * LARGEUR / im.width)), Image.LANCZOS)
            im.save(chemin, "WEBP", quality=78, method=6)
            print(f"  {nom}  ({chemin.stat().st_size // 1024} Ko)")
            time.sleep(1.5)
        images[t] = {
            "fichier": f"assets/illustrations/{nom}",
            "auteur": (i["auteur"] or "Auteur inconnu")[:160],
            "licence": lic,
            "source": i["page"],
        }
        if i["url_licence"] and lic != "Domaine public":
            images[t]["url_licence"] = i["url_licence"]

    print(f"\n{len(images)} images libres, {len(refus)} refusées, {len(sans)} événements sans image")
    for t, f, l in refus:
        print(f"  refusée : {t} ({f}) : {l}")
    for t, r in sans:
        print(f"  sans image : {t} ({r})")
    if VERIFIER:
        return

    # 4. evenements.json : remplace la seule table `images` (le reste du fichier garde sa mise en forme)
    src = DONNEES.read_text(encoding="utf-8")
    lignes = [f"  {json.dumps(t, ensure_ascii=False)}: {json.dumps(v, ensure_ascii=False)}" for t, v in images.items()]
    bloc = '"images": {\n' + ",\n".join(lignes) + "\n}"
    if re.search(r'^"images": \{$', src, re.M):
        src = re.sub(r'^"images": \{\n.*?\n\}', lambda _: bloc, src, flags=re.M | re.S)
    else:
        src = re.sub(r"\n\}\s*$", ",\n" + bloc + "\n}\n", src)
    json.loads(src)
    DONNEES.write_text(src, encoding="utf-8")

    # 5. CREDITS.md
    ligne = lambda t, v: "| {} | {} | {} | [fichier]({}) |".format(
        t, v["auteur"].replace("|", "/"), f"[{v['licence']}]({v['url_licence']})" if v.get("url_licence") else v["licence"], v["source"])
    CREDITS.write_text(
        "# Crédits des images\n\n"
        "Images de Wikimedia Commons, choisies parce que leur licence est libre : domaine public, CC0, CC BY, CC BY-SA, Licence Art Libre ou « Attribution » (citer l'auteur). "
        "Elles sont réduites à 800 px de large et converties en WebP, sans autre modification. "
        "Fichier généré par `scripts/images.py` : ne pas le modifier à la main.\n\n"
        "| Événement | Auteur | Licence | Source |\n|---|---|---|---|\n"
        + "\n".join(ligne(t, v) for t, v in images.items()) + "\n",
        encoding="utf-8")


if __name__ == "__main__":
    main()
