#!/usr/bin/env python3
"""Articles de Wikipédia dans les autres langues de la frise.

Pour chaque article de la table `wikipedia` de evenements.json (Wikipédia en français),
cherche l'article équivalent en anglais et en espagnol (liens entre langues, API `langlinks`)
et l'écrit dans la clé `wikipedia` de i18n/<langue>.json (article français -> article traduit).
Les autres clés de ces fichiers (époques, événements) sont gardées telles quelles.
Un article sans équivalent est absent de la table : la fiche n'affiche alors pas d'extrait.

    python3 scripts/langues.py
"""
import json
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
LANGUES = ["en", "es"]
ENTETES = {"User-Agent": "chronos/1.0 (frise chronologique, script des langues)"}


def appel(url, essais=6):
    for n in range(essais):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=ENTETES), timeout=60) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code != 429 and e.code < 500:
                raise
            time.sleep(max(int(e.headers.get("Retry-After") or 0), 5 * 2 ** n))
        except (urllib.error.URLError, TimeoutError):
            time.sleep(5 * 2 ** n)
    raise RuntimeError("Wikipédia ne répond pas : " + url)


def liens(articles, langue):
    """article français -> article dans `langue` (redirections suivies)."""
    trouves = {}
    for i in range(0, len(articles), 50):
        paquet = articles[i:i + 50]
        p = {"action": "query", "format": "json", "formatversion": "2", "redirects": "1",
             "prop": "langlinks", "lllang": langue, "lllimit": "max", "titles": "|".join(paquet)}
        d = appel("https://fr.wikipedia.org/w/api.php?" + urllib.parse.urlencode(p))["query"]
        # titre demandé -> titre final (normalisation puis redirection)
        final = {t: t for t in paquet}
        for cle in ("normalized", "redirects"):
            for r in d.get(cle, []):
                for t, f in final.items():
                    if f == r["from"]:
                        final[t] = r["to"]
        par_titre = {pg["title"]: pg.get("langlinks", []) for pg in d.get("pages", [])}
        for t in paquet:
            ll = par_titre.get(final[t]) or []
            if ll:
                trouves[t] = ll[0]["title"]
        time.sleep(1)
    return trouves


def ecrire(chemin, f):
    """Écrit un fichier de langue : une époque, un événement, un article par ligne."""
    d = lambda v: json.dumps(v, ensure_ascii=False)
    parties = []
    for cle, v in f.items():
        if isinstance(v, list):
            corps = ",\n".join("  " + d(x) for x in v)
            parties.append(f' {d(cle)}: [\n{corps}\n ]')
        else:
            corps = ",\n".join(f"  {d(k)}: {d(x)}" for k, x in v.items())
            parties.append(f' {d(cle)}: {{\n{corps}\n }}')
    chemin.write_text("{\n" + ",\n".join(parties) + "\n}\n", encoding="utf-8")


def main():
    donnees = json.loads((RACINE / "evenements.json").read_text(encoding="utf-8"))
    articles = sorted(set(donnees["wikipedia"].values()))
    for langue in LANGUES:
        chemin = RACINE / "i18n" / f"{langue}.json"
        f = json.loads(chemin.read_text(encoding="utf-8")) if chemin.exists() else {}
        f["wikipedia"] = dict(sorted(liens(articles, langue).items()))
        chemin.parent.mkdir(exist_ok=True)
        ecrire(chemin, f)
        print(f"{langue} : {len(f['wikipedia'])} articles sur {len(articles)}", file=sys.stderr)


if __name__ == "__main__":
    main()
