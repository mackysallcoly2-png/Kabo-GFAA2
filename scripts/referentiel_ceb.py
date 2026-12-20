"""Construit la bibliothèque hors ligne du référentiel CEB à partir de KABO FICHES (version locale).

Le fichier HTML « KABO_FICHES_local_CEB_MOHEBS_modifié.html » contient le référentiel CEB
(1 957 objectifs, dont 169 MOHEBS) et son générateur local de fiches. Ce script exécute ce
générateur dans Chrome (sans internet, résultat reproductible) pour chaque objectif, convertit
les fiches au format de Kabo GFAA et écrit :
  - web/public/data/referentiel-ceb.json      (chargé par l'application web, gardé hors ligne)
  - app/src/main/assets/referentiel-ceb.json  (copie identique pour Android)

Usage : pip install playwright ; python3 scripts/referentiel_ceb.py chemin/vers/KABO_FICHES_local_CEB_MOHEBS_modifie.html
"""
import json
import pathlib
import re
import sys

RACINE = pathlib.Path(__file__).resolve().parent.parent
SORTIES = [
    RACINE / "web" / "public" / "data" / "referentiel-ceb.json",
    RACINE / "app" / "src" / "main" / "assets" / "referentiel-ceb.json",
]

JS_GENERATION = r"""
() => {
  const items = DEFAULT_CEB_CURRICULUM.items;
  const out = [], erreurs = [];
  items.forEach((it, idx) => {
    try {
      const programme = it.programme === 'mohebs' ? 'mohebs' : 'classique';
      const ln = /^ln_/.test(it.type || '');
      const p = {mode: 'complete', seed: 1000 + idx, nbEx: 3, curriculum_version: DEFAULT_CEB_CURRICULUM.version,
        programme, l1: it.l1, redaction: (programme === 'mohebs' && ln) ? 'ln' : 'fr',
        item_id: it.id, niveau: it.niveau, discipline: it.discipline, domaine: it.domaine,
        type: it.type || inferType(it.domaine, it.discipline), contenu: it.contenu,
        oa: it.objectif_apprentissage, os: it.objectif_specifique, competence: it.competence_base, palier: it.palier};
      out.push({item: it, fiche: generateFiche(p, {})});
    } catch (e) { erreurs.push({id: it.id, erreur: String(e)}); }
  });
  return {version: DEFAULT_CEB_CURRICULUM.version, out, erreurs};
}
"""

LANGUES = {"wo": "wolof", "ff": "pulaar", "srr": "seereer"}


def discipline_kabo(item):
    """Nom de discipline utilisé dans Kabo GFAA (même liste que web/src/curriculum.ts)."""
    cebd = item["discipline"]
    dom = re.sub(r"\s*[–-]\s*programme franco-arabe", "", item["domaine"]).strip()
    if cebd.startswith("Langue"):
        return "Langues nationales" if dom.startswith("Langues nationales") else "Français"
    if cebd.startswith("Math"):
        return "Mathématiques"
    return dom  # ESVS et EPSA : le domaine officiel sert de discipline (Histoire, Vivre ensemble…)


def net(t):
    """Retire puces et tirets de début laissés par le référentiel."""
    return re.sub(r"^[\s\-–•]+", "", t or "").strip()


def phrase(liste, sep="; "):
    return sep.join(net(s) for s in liste if s and net(s))


def convertir(item, f):
    ident = f["ident"]
    langue = f.get("langue") or "fr"
    phases = []
    for ph in f["deroulement"]:
        nom = ph["phase"]
        if ph.get("langue") and ph["langue"] != "français" and langue != "fr":
            nom = f"{nom} — {ph['langue']}"
        desc = f"**Enseignant** : {ph['enseignant'].strip()}\n**Élèves** : {ph['eleves'].strip()}"
        phases.append({"nom": nom, "duree": f"{ph['duree']} min", "description": desc})
    ev = f.get("evaluation") or {}
    bilan = []
    if ev.get("criteres"):
        bilan.append("Critères : " + phrase(ev["criteres"]))
    if ev.get("indicateurs"):
        bilan.append("Indicateurs : " + phrase(ev["indicateurs"]))
    if ev.get("bareme"):
        bilan.append("Barème : " + ev["bareme"])
    programme = ident.get("programme", "")
    documentation = "Guides pédagogiques du CEB (référentiel 2026)"
    if item.get("programme") == "mohebs":
        documentation += f" ; {programme}"
        if ident.get("repartition"):
            documentation += f" ; {ident['repartition']}"
    sous = re.sub(r"\s*[–-]\s*programme franco-arabe", " (franco-arabe)", item["domaine"]).strip()
    return {
        "id": "ref-" + item["id"],
        "enTete": {
            "discipline": discipline_kabo(item),
            "domaine": item["discipline"],
            "sousDomaine": sous,
            "activite": net(f["titre"]),
            "classe": item["niveau"],
            "duree": f"{ident['duree']} minutes",
            "effectif": "… élèves",
            "semaine": "…",
            "langue": langue,
        },
        "elements": {
            "competenceDeBase": f.get("competence", ""),
            "palierDeCompetence": f.get("palier", ""),
            "objectifApprentissage": net(f.get("objectif_apprentissage", "")),
            "objectifSeance": phrase(f.get("objectifs_specifiques") or [], " ; "),
            "contenus": f.get("contenu", ""),
            "prerequis": phrase(f.get("prerequis") or []),
            "materiel": phrase((f.get("materiel") or []) + (f.get("supports") or []), ", "),
            "documentation": documentation,
        },
        "situationDepart": f.get("situation_depart", ""),
        "deroulement": phases,
        "synthese": f.get("synthese", ""),
        "exercices": [{"enonce": e["enonce"], "corrige": e.get("corrige", "")} for e in f.get("exercices") or []],
        "vocabulaire": [v for v in (f.get("vocabulaire") or []) if v],
        "sectionsFinales": {
            "remediation": f.get("remediation", ""),
            "prolongement": f.get("prolongement", ""),
            "bilan": "\n".join(bilan),
        },
    }


def generer(chemin_html):
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        nav = p.chromium.launch()
        page = nav.new_page()
        page.route("**/*", lambda r: r.continue_() if r.request.url.startswith("file:") else r.abort())
        page.goto(pathlib.Path(chemin_html).resolve().as_uri())
        page.wait_for_function("typeof generateFiche === 'function'")
        res = page.evaluate(JS_GENERATION)
        nav.close()
    return res


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    res = generer(sys.argv[1])
    if res["erreurs"]:
        print("Objectifs non générés :", res["erreurs"][:10])
    fiches = [convertir(x["item"], x["fiche"]) for x in res["out"]]
    ids = [f["id"] for f in fiches]
    assert len(ids) == len(set(ids)), "identifiants en double"
    texte = json.dumps({"version": res["version"], "fiches": fiches}, ensure_ascii=False, separators=(",", ":")) + "\n"
    for s in SORTIES:
        s.parent.mkdir(parents=True, exist_ok=True)
        s.write_text(texte, encoding="utf-8")
    print(f"{len(fiches)} fiches ({res['version']}) -> {', '.join(str(s.relative_to(RACINE)) for s in SORTIES)}")


if __name__ == "__main__":
    main()
