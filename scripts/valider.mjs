// Valide evenements.json selon docs/format-evenements.md.
// Usage : node scripts/valider.mjs [fichier]   (code de sortie 1 s'il y a une erreur)
import {readFileSync, existsSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {CATEGORIES, THEMES, AGE_UNIVERS, AUJOURDHUI, anneesAvant} from '../js/donnees.js';

const EPOQUES = ['Le cosmos', 'La Terre primitive', 'Le Paléozoïque', 'Le Mésozoïque', "Des primates à l'homme",
  'Premiers bâtisseurs et Antiquité', 'Moyen Âge', 'Révolution scientifique', "L'âge industriel", 'Notre époque'];

// formes de date reconnues (§ 4.1) ; N = nombre, R = N ou intervalle
const N = String.raw`\d+(?:[ \u00a0]\d{3})*(?:,\d+)?`, R = `${N}(?: (?:à|et) ${N})?`;
const FORMES = [
  new RegExp(`^(?:≈ )?${R} (?:Md|M) d'années$`),
  new RegExp(`^(?:≈ )?${R} ans$`),
  new RegExp(`^(?:≈ |Dès )?${R} av\\. J\\.-C\\.$`),
  new RegExp(`^(?:≈ |Dès |Depuis )?${R}$`),
  new RegExp(`^${N} à aujourd'hui$`),
  new RegExp(`^\\+ ${N} (?:minutes|ans)$`),
  /^Première fraction de seconde$/, /^Ier siècle av\. – Ier siècle apr\.$/, /^Xe au XIIe siècle$/,
];

const fichier = process.argv[2] ?? new URL('../evenements.json', import.meta.url);
const erreurs = [], avis = [];
const err = m => erreurs.push(m), avert = m => avis.push(m);

let D;
try { D = JSON.parse(readFileSync(fichier, 'utf8')); }
catch (e) { console.error(`✗ ${e instanceof Error ? e.message : e}`); process.exit(1); }

const estTexte = v => typeof v === 'string' && v.trim() !== '';
const couleur = v => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v);

if (typeof D !== 'object' || D === null || Array.isArray(D)) { console.error('✗ la racine doit être un objet'); process.exit(1); }
for (const k of Object.keys(D)) if (!['$schema', 'epoques', 'periodes', 'wikipedia', 'images'].includes(k)) avert(`clé inconnue à la racine : ${k} (ignorée par le site)`);
const wiki = D.wikipedia;
if (typeof wiki !== 'object' || wiki === null || Array.isArray(wiki)) err('wikipedia : objet attendu');

const titres = new Map();
let precedent = Infinity, precedentTitre = '';
if (!Array.isArray(D.epoques)) err('epoques : tableau attendu');
else {
  if (D.epoques.length !== 10) err(`epoques : 10 attendues, ${D.epoques.length} trouvées`);
  D.epoques.forEach((ep, j) => {
    const ou = `époque ${j + 1}`;
    if (typeof ep !== 'object' || ep === null) return err(`${ou} : objet attendu`);
    if (ep.n !== EPOQUES[j]) avert(`${ou} : nom « ${ep.n} », attendu « ${EPOQUES[j]} » (couleurs et palettes suivent la position)`);
    for (const k of Object.keys(ep)) if (!'npxbcse'.includes(k) || k.length !== 1) err(`${ou} : clé inconnue « ${k} »`);
    for (const k of ['n', 'p', 'x']) if (!estTexte(ep[k])) err(`${ou} : « ${k} » doit être un texte non vide`);
    for (const k of ['b', 'c']) if (!couleur(ep[k])) err(`${ou} : « ${k} » doit être une couleur #rrggbb`);
    if (typeof ep.s !== 'string') err(`${ou} : « s » doit être un texte (SVG)`);
    if (!Array.isArray(ep.e) || !ep.e.length) return err(`${ou} : « e » doit contenir au moins un événement`);
    ep.e.forEach((e, i) => {
      const lieu = `${ou}, événement ${i + 1}${Array.isArray(e) && typeof e[2] === 'string' ? ` (${e[2]})` : ''}`;
      if (!Array.isArray(e) || e.length < 4 || e.length > 6) return err(`${lieu} : tableau de 4 à 6 éléments attendu`);
      const [date, cat, titre, texte, majeur, th] = e;
      if (!e.slice(0, 4).every(estTexte)) return err(`${lieu} : date, catégorie, titre et texte doivent être des textes non vides`);
      if (!(cat in CATEGORIES)) err(`${lieu} : catégorie « ${cat} » inconnue (${Object.keys(CATEGORIES).join(' ')})`);
      if (e.length >= 5 && ![0, 1, true, false].includes(majeur)) err(`${lieu} : 5ᵉ élément (majeur) : 0 ou 1 attendu`);
      if (e.length === 6 && (typeof th !== 'string' || !th || [...th].some((k, n) => !(k in THEMES) || th.indexOf(k) !== n))) err(`${lieu} : 6ᵉ élément (thèmes) : codes ${Object.keys(THEMES).join(' ')}, sans doublon, par ex. "EM"`);
      if (titres.has(titre)) err(`${lieu} : titre déjà utilisé (${titres.get(titre)})`); else titres.set(titre, ou);
      if (titre.length > 40) avert(`${lieu} : titre de ${titre.length} caractères (40 conseillés)`);
      if (texte.length > 180) avert(`${lieu} : texte de ${texte.length} caractères (180 conseillés)`);
      if (/[\u00a0\u202f]/.test(texte + titre)) avert(`${lieu} : espace insécable écrite à la main (le site les pose)`);
      if (!FORMES.some(f => f.test(date))) return err(`${lieu} : date « ${date} » dans une forme inconnue (§ 4.1)`);
      const y = anneesAvant(date);
      if (!Number.isFinite(y) || y < 0 || y > AGE_UNIVERS) err(`${lieu} : date « ${date} » hors de la frise (${y} ans)`);
      const an = /^(?:≈ |Dès |Depuis )?(\d+)/.exec(date);
      if (an && !/ans$|d'années$|av\./.test(date) && +an[1] > AUJOURDHUI) err(`${lieu} : année ${an[1]} dans le futur`);
      if (y > precedent) avert(`${lieu} : plus ancien que « ${precedentTitre} », qui le précède`);
      precedent = y; precedentTitre = titre;
    });
  });
}

// périodes (§ 4.4) : [début, fin, catégorie, titre, texte, thèmes ?], triées par début
const titresPeriodes = new Set();
if (D.periodes !== undefined) {
  if (!Array.isArray(D.periodes)) err('periodes : tableau attendu');
  else {
    let avant = Infinity;
    D.periodes.forEach((p, i) => {
      const lieu = `période ${i + 1}${Array.isArray(p) && typeof p[3] === 'string' ? ` (${p[3]})` : ''}`;
      if (!Array.isArray(p) || p.length < 5 || p.length > 6) return err(`${lieu} : tableau de 5 ou 6 éléments attendu`);
      const [d, f, cat, titre, texte, th] = p;
      if (!p.slice(0, 5).every(estTexte)) return err(`${lieu} : début, fin, catégorie, titre et texte doivent être des textes non vides`);
      if (!(cat in CATEGORIES)) err(`${lieu} : catégorie « ${cat} » inconnue`);
      if (p.length === 6 && (typeof th !== 'string' || [...th].some((k, n) => !(k in THEMES) || th.indexOf(k) !== n))) err(`${lieu} : 6ᵉ élément (thèmes) : codes ${Object.keys(THEMES).join(' ')}, sans doublon`);
      if (titresPeriodes.has(titre)) err(`${lieu} : titre déjà utilisé par une autre période`); else titresPeriodes.add(titre);
      if (titre.length > 32) avert(`${lieu} : titre de ${titre.length} caractères (32 conseillés)`);
      if (texte.length > 180) avert(`${lieu} : texte de ${texte.length} caractères (180 conseillés)`);
      const simple = x => !/ (?:à|et) /.test(x) && FORMES.some(r => r.test(x));
      if (!simple(d)) return err(`${lieu} : début « ${d} » : une date simple du § 4.1, sans intervalle`);
      if (f !== "aujourd'hui" && !simple(f)) return err(`${lieu} : fin « ${f} » : une date simple du § 4.1, ou « aujourd'hui »`);
      const a = anneesAvant(d), z = f === "aujourd'hui" ? 0 : anneesAvant(f);
      if (!(a > z)) err(`${lieu} : le début doit précéder la fin`);
      if (a > AGE_UNIVERS || z < 0) err(`${lieu} : hors de la frise`);
      if (a > avant) avert(`${lieu} : commence avant la période qui la précède dans la liste`);
      avant = a;
    });
  }
}

if (wiki && typeof wiki === 'object') {
  for (const [k, v] of Object.entries(wiki)) {
    if (!titres.has(k) && !titresPeriodes.has(k)) err(`wikipedia : « ${k} » ne correspond à aucun événement ni à aucune période`);
    if (typeof v !== 'string' || !v.trim() || /_|:\/\//.test(v)) err(`wikipedia : « ${k} » → titre d'article attendu, avec des espaces, sans URL`);
  }
  for (const t of titres.keys()) if (!(t in wiki)) avert(`wikipedia : pas d'article pour « ${t} » (fiche sans image)`);
}

// images (§ 6) : fichier présent, licence libre, crédits complets
const LICENCE = /^(Domaine public|CC0|CC BY(-SA)?( \d\.\d)?|Licence Art Libre|Attribution)$/;
const racine = dirname(typeof fichier === 'string' ? resolve(fichier) : fileURLToPath(fichier));
if (D.images !== undefined) {
  if (typeof D.images !== 'object' || D.images === null || Array.isArray(D.images)) err('images : objet attendu');
  else for (const [t, im] of Object.entries(D.images)) {
    const ou = `images : « ${t} »`;
    if (!titres.has(t)) err(`${ou} ne correspond à aucun événement`);
    if (typeof im !== 'object' || im === null) { err(`${ou} : objet attendu`); continue; }
    for (const k of Object.keys(im)) if (!['fichier', 'auteur', 'licence', 'source', 'url_licence'].includes(k)) err(`${ou} : clé inconnue « ${k} »`);
    for (const k of ['fichier', 'auteur', 'licence', 'source']) if (!estTexte(im[k])) err(`${ou} : « ${k} » manquant`);
    if (typeof im.licence === 'string' && !LICENCE.test(im.licence)) err(`${ou} : licence « ${im.licence} » non acceptée`);
    if (typeof im.fichier === 'string' && !existsSync(join(racine, im.fichier))) err(`${ou} : fichier ${im.fichier} absent`);
    if (typeof im.source === 'string' && !/^https:\/\//.test(im.source)) err(`${ou} : « source » doit être une URL https`);
  }
}

// traductions (§ 8) : i18n/<langue>.json, à côté de evenements.json
const articlesFr = new Set(Object.values(D.wikipedia ?? {}));
for (const langue of ['en', 'es']) {
  const f = join(racine, 'i18n', `${langue}.json`), ou = `i18n/${langue}.json`;
  if (!existsSync(f)) { avert(`${ou} absent : la frise s'affichera en français dans cette langue`); continue; }
  let L;
  try { L = JSON.parse(readFileSync(f, 'utf8')); } catch (e) { err(`${ou} : ${e instanceof Error ? e.message : e}`); continue; }
  if (!Array.isArray(L.epoques) || L.epoques.length !== D.epoques.length) err(`${ou} : ${D.epoques.length} époques attendues`);
  else L.epoques.forEach((ep, j) => { for (const k of ['n', 'p', 'x']) if (!estTexte(ep?.[k])) err(`${ou} : époque ${j + 1}, « ${k} » manquant`); });
  const ev = L.evenements ?? {}, vus = new Map();
  for (const t of titres.keys()) {
    const v = ev[t];
    if (!Array.isArray(v) || v.length !== 2 || !estTexte(v[0]) || !estTexte(v[1])) { err(`${ou} : traduction manquante ou incomplète pour « ${t} »`); continue; }
    if (vus.has(v[0])) err(`${ou} : titre « ${v[0]} » donné à « ${vus.get(v[0])} » et à « ${t} »`); else vus.set(v[0], t);
  }
  for (const t of Object.keys(ev)) if (!titres.has(t)) err(`${ou} : « ${t} » ne correspond à aucun événement`);
  const pe = L.periodes ?? {};
  for (const t of titresPeriodes) { const v = pe[t]; if (!Array.isArray(v) || v.length !== 2 || !estTexte(v[0]) || !estTexte(v[1])) err(`${ou} : traduction manquante pour la période « ${t} »`); }
  for (const t of Object.keys(pe)) if (!titresPeriodes.has(t)) err(`${ou} : « ${t} » ne correspond à aucune période`);
  for (const a of Object.keys(L.wikipedia ?? {})) if (!articlesFr.has(a)) avert(`${ou} : article « ${a} » absent de la table wikipedia`);
}

for (const m of avis) console.log(`! ${m}`);
for (const m of erreurs) console.log(`✗ ${m}`);
console.log(`${titres.size} événements : ${erreurs.length} erreur(s), ${avis.length} avertissement(s)`);
process.exit(erreurs.length ? 1 : 0);
