/**
 * Fonction serveur Vercel : génère une fiche pédagogique APC (élémentaire CEB, Sénégal)
 * avec Google Gemini ou Claude (Anthropic).
 *
 * Les clés API restent côté serveur (variables d'environnement Vercel) :
 *   GEMINI_API_KEY      clé Google AI Studio            (facultative si Claude est configuré)
 *   ANTHROPIC_API_KEY   clé console.anthropic.com       (facultative si Gemini est configuré)
 *   Noms acceptés aussi : kabo_gfaa2_gemini_key / GOOGLE_API_KEY et kabo_gfaa2_claude_key / CLAUDE_API_KEY.
 *   Si plusieurs sont définis, la valeur qui a la forme d'une vraie clé (AIza… / sk-ant-…) est retenue.
 *   GEMINI_MODEL        défaut : gemini-3.8-flash
 *   ANTHROPIC_MODEL     défaut : claude-haiku-5-5 (rapide : les fonctions Netlify sont coupées après ~30 s)
 *   KABO_CODE_ACCES     facultatif : code à saisir dans l'application pour pouvoir générer
 *
 * GET  /api/generer  -> { fournisseurs: { gemini, claude }, codeRequis }
 * POST /api/generer  -> { fiche, fournisseur, modele }   |   { erreur }
 *
 * Ce fichier n'importe aucun autre fichier du projet : Vercel le déploie tel quel.
 */

export type Fournisseur = 'gemini' | 'claude'

export interface DemandeGeneration {
  fournisseur?: Fournisseur
  classe: string
  discipline: string
  domaine?: string
  sousDomaine?: string
  theme: string
  duree?: string
  effectif?: string
  semaine?: string
  langue?: 'fr' | 'ar' | 'en'
  consignes?: string
}

type Env = Record<string, string | undefined>

const MODELE_GEMINI = 'gemini-3.8-flash'
const MODELE_CLAUDE = 'claude-haiku-5-5'
/** Sous la limite d'exécution des fonctions Netlify (~30 s) pour toujours renvoyer un message clair. */
const DELAI_MS = 26_000
const LONGUEUR_MAX = 400

/* ------------------------------------------------------------------ */
/* Consignes données à l'IA                                            */
/* ------------------------------------------------------------------ */

const PHASES_APC = `Le déroulement suit la démarche de l'Approche Par les Compétences (APC) du CEB :
1. « Mise en situation » (rappel/révision des prérequis + présentation de la situation d'apprentissage, contexte sénégalais) ;
2. « Analyse / Échanges / Production » (manipulation, recherche, travail individuel ou de groupe, mise en commun) ;
3. « Synthèse » (formulation de la règle, de la notion ou de la trace écrite) ;
4. « Évaluation / Consolidation » (exercice d'application individuel, correction collective).
Tu peux adapter les noms des phases à la discipline (ex. EPS : Mise en train / Corps de séance / Retour au calme ; lecture au CI : Révision / Présentation du son / Lecture / Évaluation).`

export function construireConsigne(d: DemandeGeneration): string {
  const langue = d.langue ?? 'fr'
  const consigneLangue =
    langue === 'ar'
      ? `Rédige TOUT le contenu (valeurs des champs) en arabe standard, adapté aux élèves sénégalais. Les noms des clés JSON restent en français. Le champ "langue" vaut "ar".`
      : langue === 'en'
        ? `Rédige le contenu de la leçon (déroulement, objectifs) en anglais simple adapté aux débutants sénégalais ; les consignes pour l'enseignant peuvent être en français. Le champ "langue" vaut "en".`
        : /langues? nationales?/i.test(d.discipline)
          ? `Programme bilingue MOHEBS : la séance se déroule en langue nationale (${d.sousDomaine || 'wolof, pulaar ou seereer'}) avec une phase « Passerelle langue nationale → français ». Rédige les consignes en français en citant les mots et phrases à étudier dans la langue nationale, avec leur orthographe officielle. Le champ "langue" vaut "${/pulaar/i.test(d.sousDomaine ?? '') ? 'ff' : /seereer|serer/i.test(d.sousDomaine ?? '') ? 'srr' : 'wo'}".`
          : `Rédige tout en français. Le champ "langue" vaut "fr".`

  return `Tu es un conseiller pédagogique sénégalais expert du Curriculum de l'Éducation de Base (CEB) et de l'APC.
Rédige UNE fiche de préparation de leçon complète et directement utilisable en classe.

Données de la leçon :
- Classe : ${d.classe}
- Discipline : ${d.discipline}
- Domaine : ${d.domaine || '(à déduire de la discipline, selon le CEB)'}
- Sous-domaine / activité : ${d.sousDomaine || '(à déduire)'}
- Thème / titre de la leçon : ${d.theme}
- Durée de la séance : ${d.duree || '(selon l\'étape : 30 min au CI-CP, 40 min au CE, 45 min au CM)'}
- Effectif : ${d.effectif || '(non précisé : écris « … élèves »)'}
- Semaine / séance : ${d.semaine || '(non précisée : écris « … »)'}
${d.consignes ? `- Consignes particulières de l'enseignant : ${d.consignes}` : ''}

Exigences :
- Compétence de base (CB), palier, objectif d'apprentissage (OA) et objectif de séance (OS) formulés comme dans les guides CEB ; l'OS commence par « À la fin de la séance, l'élève doit être capable de » suivi d'un verbe d'action observable.
- Contexte sénégalais réaliste : prénoms locaux (Awa, Moussa, Fatou, Mamadou, Aminata, Ousmane…), lieux (Dakar, Thiès, Kaolack, Ziguinchor…), monnaie en francs CFA, réalités du quartier et du village.
- Matériel simple et disponible dans une école sénégalaise (ardoises, bâtonnets, capsules, cailloux, images, tableau).
- ${PHASES_APC}
- Dans chaque phase, la description contient deux paragraphes séparés par un retour à la ligne : « **Enseignant** : … » (consignes précises, questions posées) et « **Élèves** : … » (activités et réponses attendues). Pas de tableau Markdown, pas de HTML.
- La somme des durées des phases est égale à la durée de la séance.
- Une situation de départ (situation significative) contextualisée, une synthèse (trace écrite) et 3 exercices d'évaluation avec leur corrigé.
- Remédiation, prolongement/devoir et bilan concrets (le bilan peut être une grille d'observation brève).
- ${consigneLangue}
- Sois concis, comme sur une vraie fiche de préparation : chaque champ en 1 ou 2 phrases, chaque paragraphe « Enseignant » ou « Élèves » en 40 mots au plus, 4 ou 5 phases, l'ensemble de la fiche en 900 mots au plus.

Réponds UNIQUEMENT avec un objet JSON valide, sans texte autour, de cette forme exacte :
{
  "enTete": { "discipline": "", "domaine": "", "sousDomaine": "", "activite": "", "classe": "", "duree": "", "effectif": "", "semaine": "", "langue": "fr" },
  "elements": { "competenceDeBase": "", "palierDeCompetence": "", "objectifApprentissage": "", "objectifSeance": "", "contenus": "", "prerequis": "", "materiel": "", "documentation": "" },
  "situationDepart": "",
  "deroulement": [ { "nom": "", "duree": "", "description": "" } ],
  "synthese": "",
  "exercices": [ { "enonce": "", "corrige": "" } ],
  "sectionsFinales": { "remediation": "", "prolongement": "", "bilan": "" }
}`
}

/* Schéma de réponse (format OpenAPI accepté par Gemini). */
const chaine = { type: 'STRING' }
const SCHEMA_GEMINI = {
  type: 'OBJECT',
  properties: {
    enTete: {
      type: 'OBJECT',
      properties: {
        discipline: chaine, domaine: chaine, sousDomaine: chaine, activite: chaine, classe: chaine,
        duree: chaine, effectif: chaine, semaine: chaine, langue: { type: 'STRING', enum: ['fr', 'ar', 'en', 'wo', 'ff', 'srr'] },
      },
      required: ['discipline', 'domaine', 'activite', 'classe', 'duree', 'effectif', 'semaine', 'langue'],
    },
    elements: {
      type: 'OBJECT',
      properties: {
        competenceDeBase: chaine, palierDeCompetence: chaine, objectifApprentissage: chaine, objectifSeance: chaine,
        contenus: chaine, prerequis: chaine, materiel: chaine, documentation: chaine,
      },
      required: ['competenceDeBase', 'palierDeCompetence', 'objectifApprentissage', 'objectifSeance', 'contenus', 'prerequis', 'materiel', 'documentation'],
    },
    situationDepart: chaine,
    synthese: chaine,
    exercices: {
      type: 'ARRAY',
      items: { type: 'OBJECT', properties: { enonce: chaine, corrige: chaine }, required: ['enonce', 'corrige'] },
    },
    deroulement: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: { nom: chaine, duree: chaine, description: chaine },
        required: ['nom', 'duree', 'description'],
      },
    },
    sectionsFinales: {
      type: 'OBJECT',
      properties: { remediation: chaine, prolongement: chaine, bilan: chaine },
      required: ['remediation', 'prolongement', 'bilan'],
    },
  },
  required: ['enTete', 'elements', 'situationDepart', 'deroulement', 'synthese', 'exercices', 'sectionsFinales'],
}

/* ------------------------------------------------------------------ */
/* Lecture et contrôle de la réponse                                   */
/* ------------------------------------------------------------------ */

export class ErreurGeneration extends Error {
  readonly statut: number
  constructor(message: string, statut = 502) {
    super(message)
    this.statut = statut
  }
}

/** Extrait l'objet JSON d'un texte (tolère les blocs ```json … ``` et le texte autour). */
export function extraireJson(texte: string): unknown {
  const sansBalises = texte.replace(/```(?:json)?/gi, '').trim()
  const debut = sansBalises.indexOf('{')
  const fin = sansBalises.lastIndexOf('}')
  if (debut < 0 || fin <= debut) throw new ErreurGeneration("La réponse de l'IA ne contient pas de fiche lisible.")
  try {
    return JSON.parse(sansBalises.slice(debut, fin + 1))
  } catch {
    throw new ErreurGeneration("La réponse de l'IA est incomplète ou mal formée. Réessayez.")
  }
}

const txt = (v: unknown, defaut = ''): string => (typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : defaut)

/** Contrôle la fiche renvoyée par l'IA et la complète avec la demande si besoin. */
export function validerFiche(brut: unknown, d: DemandeGeneration) {
  if (!brut || typeof brut !== 'object') throw new ErreurGeneration("La fiche générée est vide.")
  const o = brut as Record<string, Record<string, unknown> | unknown[] | undefined>
  const e = (o.enTete ?? {}) as Record<string, unknown>
  const el = (o.elements ?? {}) as Record<string, unknown>
  const sf = (o.sectionsFinales ?? {}) as Record<string, unknown>
  const phases = Array.isArray(o.deroulement) ? o.deroulement : []

  const langue = ['fr', 'ar', 'en', 'wo', 'ff', 'srr'].includes(txt(e.langue)) ? txt(e.langue) : (d.langue ?? 'fr')
  const fiche = {
    enTete: {
      discipline: txt(e.discipline, d.discipline) || d.discipline,
      domaine: txt(e.domaine, d.domaine) || d.domaine || '',
      sousDomaine: txt(e.sousDomaine, d.sousDomaine) || d.sousDomaine || '',
      activite: txt(e.activite) || d.theme,
      classe: d.classe,
      duree: txt(e.duree) || d.duree || '',
      effectif: d.effectif || txt(e.effectif) || '… élèves',
      semaine: d.semaine || txt(e.semaine) || '…',
      langue,
    },
    elements: {
      competenceDeBase: txt(el.competenceDeBase),
      palierDeCompetence: txt(el.palierDeCompetence),
      objectifApprentissage: txt(el.objectifApprentissage),
      objectifSeance: txt(el.objectifSeance),
      contenus: txt(el.contenus),
      prerequis: txt(el.prerequis),
      materiel: txt(el.materiel),
      documentation: txt(el.documentation),
    },
    deroulement: phases
      .filter((p): p is Record<string, unknown> => !!p && typeof p === 'object')
      .map((p) => ({ nom: txt(p.nom), duree: txt(p.duree), description: txt(p.description).replace(/<br\s*\/?>/gi, '\n') }))
      .filter((p) => p.nom && p.description),
    situationDepart: txt(o.situationDepart),
    synthese: txt(o.synthese),
    exercices: (Array.isArray(o.exercices) ? o.exercices : [])
      .filter((x): x is Record<string, unknown> => !!x && typeof x === 'object')
      .map((x) => ({ enonce: txt(x.enonce), corrige: txt(x.corrige) }))
      .filter((x) => x.enonce),
    sectionsFinales: {
      remediation: txt(sf.remediation),
      prolongement: txt(sf.prolongement),
      bilan: txt(sf.bilan),
    },
  }

  if (!fiche.elements.objectifApprentissage || !fiche.elements.objectifSeance) {
    throw new ErreurGeneration("La fiche générée n'a pas d'objectifs. Réessayez ou précisez le thème.")
  }
  if (fiche.deroulement.length < 2) {
    throw new ErreurGeneration("La fiche générée n'a pas de déroulement complet. Réessayez.")
  }
  return fiche
}

/** Vérifie et nettoie la demande reçue du navigateur ou de l'application Android. */
export function lireDemande(corps: unknown): DemandeGeneration {
  if (!corps || typeof corps !== 'object') throw new ErreurGeneration('Requête invalide.', 400)
  const c = corps as Record<string, unknown>
  const court = (v: unknown, max = LONGUEUR_MAX) => txt(v).slice(0, max)
  const d: DemandeGeneration = {
    fournisseur: c.fournisseur === 'claude' ? 'claude' : c.fournisseur === 'gemini' ? 'gemini' : undefined,
    classe: court(c.classe, 20),
    discipline: court(c.discipline, 80),
    domaine: court(c.domaine, 120),
    sousDomaine: court(c.sousDomaine, 120),
    theme: court(c.theme, 200),
    duree: court(c.duree, 30),
    effectif: court(c.effectif, 30),
    semaine: court(c.semaine, 30),
    langue: c.langue === 'ar' || c.langue === 'en' ? c.langue : 'fr',
    consignes: court(c.consignes, 600),
  }
  if (!d.classe || !d.discipline || !d.theme) {
    throw new ErreurGeneration('Indiquez au minimum la classe, la discipline et le thème de la leçon.', 400)
  }
  return d
}

/* ------------------------------------------------------------------ */
/* Appels aux fournisseurs                                              */
/* ------------------------------------------------------------------ */

async function appeler(url: string, init: RequestInit, nom: string, conseil = ''): Promise<Record<string, unknown>> {
  const controle = new AbortController()
  const minuterie = setTimeout(() => controle.abort(), DELAI_MS)
  try {
    const rep = await fetch(url, { ...init, signal: controle.signal })
    const corps = (await rep.json().catch(() => ({}))) as Record<string, unknown>
    if (!rep.ok) {
      const detail = (corps.error as { message?: string } | undefined)?.message ?? ''
      const cleRefusee = rep.status === 401 || rep.status === 403 || (rep.status === 400 && /api key/i.test(detail))
      if (cleRefusee) {
        throw new ErreurGeneration(`Clé API ${nom} refusée par le service.${conseil} Corrigez la variable d'environnement chez votre hébergeur (Netlify ou Vercel), puis redéployez.`, 500)
      }
      if (rep.status === 429) throw new ErreurGeneration(`Quota ${nom} atteint. Patientez une minute ou changez de fournisseur.`, 429)
      if (rep.status === 404) throw new ErreurGeneration(`Modèle ${nom} introuvable. Vérifiez la variable de modèle chez votre hébergeur. ${detail}`.trim(), 500)
      throw new ErreurGeneration(`Erreur du service ${nom} (${rep.status}). ${detail}`.trim())
    }
    return corps
  } catch (err) {
    if (err instanceof ErreurGeneration) throw err
    if ((err as Error).name === 'AbortError') {
      throw new ErreurGeneration(`${nom} a mis trop de temps à répondre. Réessayez, ou choisissez l'autre moteur d'IA.`, 504)
    }
    throw new ErreurGeneration(`Impossible de joindre ${nom}.`)
  } finally {
    clearTimeout(minuterie)
  }
}

async function genererAvecGemini(d: DemandeGeneration, env: Env) {
  const modele = env.GEMINI_MODEL || MODELE_GEMINI
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modele)}:generateContent`
  const corps = await appeler(
    url,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': cleDe('gemini', env) },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: construireConsigne(d) }] }],
        generationConfig: { responseMimeType: 'application/json', responseSchema: SCHEMA_GEMINI, temperature: 0.7 },
      }),
    },
    'Gemini',
    conseilCle('gemini', cleDe('gemini', env)),
  )
  const candidats = corps.candidates as { content?: { parts?: { text?: string }[] }; finishReason?: string }[] | undefined
  const texte = candidats?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? ''
  if (!texte) {
    const raison = candidats?.[0]?.finishReason
    throw new ErreurGeneration(raison === 'SAFETY' ? 'Gemini a refusé ce thème. Reformulez-le.' : 'Gemini a renvoyé une réponse vide. Réessayez.')
  }
  return { fiche: validerFiche(extraireJson(texte), d), modele }
}

async function genererAvecClaude(d: DemandeGeneration, env: Env) {
  const modele = env.ANTHROPIC_MODEL || MODELE_CLAUDE
  const corps = await appeler(
    'https://api.anthropic.com/v1/messages',
    {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': cleDe('claude', env),
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: modele,
        max_tokens: 5000,
        system: 'Tu produis des fiches pédagogiques au format JSON strict. Tu ne réponds jamais avec autre chose que l\'objet JSON demandé.',
        messages: [{ role: 'user', content: construireConsigne(d) }],
      }),
    },
    'Claude',
    conseilCle('claude', cleDe('claude', env)),
  )
  const blocs = corps.content as { type: string; text?: string }[] | undefined
  const texte = blocs?.filter((b) => b.type === 'text').map((b) => b.text ?? '').join('') ?? ''
  if (!texte) throw new ErreurGeneration('Claude a renvoyé une réponse vide. Réessayez.')
  if (corps.stop_reason === 'max_tokens') throw new ErreurGeneration('La fiche générée était trop longue et a été coupée. Réessayez.')
  return { fiche: validerFiche(extraireJson(texte), d), modele }
}

/** Retire espaces, retours à la ligne et guillemets laissés par un copier-coller. */
export function nettoyerCle(cle: string | undefined): string {
  return (cle ?? '')
    .trim()
    .replace(/^(?:export\s+)?[A-Z][A-Z0-9_]*\s*[=:]\s*/, '') // ligne entière collée : « GEMINI_API_KEY=AIza… »
    .replace(/^bearer\s+/i, '')
    .replace(/^["'`]+|["'`]+$/g, '')
    .trim()
}

/** Vérifie l'allure de la clé pour donner un conseil précis (sans jamais l'afficher). */
export function conseilCle(fournisseur: Fournisseur, cle: string): string {
  if (!cle) return ''
  if (fournisseur === 'gemini' && !cle.startsWith('AIza')) {
    return cle.startsWith('sk-ant-')
      ? ' La valeur de GEMINI_API_KEY ressemble à une clé Claude : les deux clés semblent inversées.'
      : ' Une clé Gemini commence normalement par « AIza » (Google AI Studio → Get API key).'
  }
  if (fournisseur === 'claude' && !cle.startsWith('sk-ant-')) {
    return cle.startsWith('AIza')
      ? ' La valeur de ANTHROPIC_API_KEY ressemble à une clé Gemini : les deux clés semblent inversées.'
      : ' Une clé Claude commence normalement par « sk-ant- » (console.anthropic.com → API Keys).'
  }
  return ' La clé a le bon format : elle a peut-être été révoquée, ou le compte n\'a pas de crédit/facturation actif.'
}

const NOMS_CLES: Record<Fournisseur, string[]> = {
  gemini: ['GEMINI_API_KEY', 'kabo_gfaa2_gemini_key', 'KABO_GFAA2_GEMINI_KEY', 'GOOGLE_API_KEY'],
  claude: ['ANTHROPIC_API_KEY', 'kabo_gfaa2_claude_key', 'KABO_GFAA2_CLAUDE_KEY', 'CLAUDE_API_KEY'],
}
const PREFIXES: Record<Fournisseur, string> = { gemini: 'AIza', claude: 'sk-ant-' }

/** Clé à utiliser : la première au bon format parmi les noms acceptés, sinon la première définie. */
export function cleDe(fournisseur: Fournisseur, env: Env): string {
  const valeurs = NOMS_CLES[fournisseur].map((n) => nettoyerCle(env[n])).filter(Boolean)
  return valeurs.find((v) => v.startsWith(PREFIXES[fournisseur])) ?? valeurs[0] ?? ''
}

export function fournisseursDisponibles(env: Env) {
  return { gemini: !!cleDe('gemini', env), claude: !!cleDe('claude', env) }
}

/* ------------------------------------------------------------------ */
/* Points d'entrée HTTP                                                 */
/* ------------------------------------------------------------------ */

const ENTETES = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'content-type, x-kabo-code',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
}

const repondre = (donnees: unknown, statut = 200) => new Response(JSON.stringify(donnees), { status: statut, headers: ENTETES })

export async function traiterGeneration(requete: Request, env: Env = process.env): Promise<Response> {
  try {
    const code = env.KABO_CODE_ACCES?.trim()
    if (code && requete.headers.get('x-kabo-code')?.trim() !== code) {
      return repondre({ erreur: "Code d'accès manquant ou incorrect.", codeRequis: true }, 401)
    }
    const dispo = fournisseursDisponibles(env)
    if (!dispo.gemini && !dispo.claude) {
      return repondre({ erreur: "Aucune clé d'IA n'est configurée sur le serveur (GEMINI_API_KEY ou ANTHROPIC_API_KEY)." }, 503)
    }

    const corps = await requete.json().catch(() => null)
    const d = lireDemande(corps)
    // Fournisseur demandé s'il est configuré, sinon celui qui est disponible.
    const fournisseur: Fournisseur =
      d.fournisseur && dispo[d.fournisseur] ? d.fournisseur : dispo.gemini ? 'gemini' : 'claude'

    const { fiche, modele } = fournisseur === 'gemini' ? await genererAvecGemini(d, env) : await genererAvecClaude(d, env)
    return repondre({ fiche, fournisseur, modele })
  } catch (err) {
    if (err instanceof ErreurGeneration) return repondre({ erreur: err.message }, err.statut)
    console.error('Erreur inattendue /api/generer', err)
    return repondre({ erreur: 'Erreur interne du serveur.' }, 500)
  }
}

export function GET(): Response {
  const env = process.env
  return repondre({ fournisseurs: fournisseursDisponibles(env), codeRequis: !!env.KABO_CODE_ACCES?.trim() })
}

export function POST(requete: Request): Promise<Response> {
  return traiterGeneration(requete)
}

export function OPTIONS(): Response {
  return new Response(null, { status: 204, headers: ENTETES })
}
