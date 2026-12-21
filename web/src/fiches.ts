import donnees from './data/fiches.json'
import { NIVEAUX, type Langue } from './curriculum'

// Même structure que FicheModel.kt de l'application Android.
// Les champs marqués « ? » sont facultatifs : les anciennes fiches restent valides.
export interface EnTete {
  discipline: string
  domaine: string
  sousDomaine?: string
  /** Activité ou titre de la leçon (ex. « Le son [a] », « La soustraction avec retenue »). */
  activite?: string
  classe: string
  duree: string
  effectif: string
  semaine: string
  /** Langue du contenu : fr (défaut), ar (affiché de droite à gauche), en. */
  langue?: Langue
}

export interface ElementsPedagogiques {
  competenceDeBase: string
  palierDeCompetence: string
  objectifApprentissage: string
  objectifSeance: string
  /** Contenus/notions abordés pendant la séance. */
  contenus?: string
  prerequis: string
  materiel: string
  documentation: string
}

export interface PhaseDeroulement {
  nom: string
  duree: string
  /** Texte libre ; « **Enseignant** : … » et « **Élèves** : … » sont mis en forme. */
  description: string
}

export interface SectionsFinales {
  remediation: string
  prolongement: string
  bilan: string
}

export interface Exercice {
  enonce: string
  corrige?: string
}

export type SourceFiche = 'base' | 'ia' | 'perso'

export interface FichePedagogique {
  /** Identifiant stable (fiches enregistrées et fiches de la base). */
  id?: string
  source?: SourceFiche
  /** Date ISO de création (fiches enregistrées). */
  creeLe?: string
  /** Fournisseur d'IA ayant produit la fiche, le cas échéant. */
  generePar?: string
  enTete: EnTete
  elements: ElementsPedagogiques
  /** Situation de départ / situation significative (facultatif). */
  situationDepart?: string
  deroulement: PhaseDeroulement[]
  /** Synthèse / trace écrite (facultatif). */
  synthese?: string
  /** Exercices d'évaluation avec leurs corrigés (facultatif). */
  exercices?: Exercice[]
  /** Mots clés de la séance (facultatif). */
  vocabulaire?: string[]
  sectionsFinales: SectionsFinales
}

/** Minuscules, sans accents, espaces réduits. */
export function normaliser(texte: string): string {
  return texte
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Mn}+/gu, '')
    .replace(/\s+/g, ' ')
}

/** "4ème", "4eme", "4e", "4 ème" -> "4e" ; "CE 1", "ce1" -> "ce1". */
export function normaliserClasse(classe: string): string {
  const c = normaliser(classe).replace(/ /g, '')
  const m = c.match(/^(\d)(eme|e|ieme)?$/)
  return m ? `${m[1]}e` : c
}

const aliasDisciplines: Record<string, string> = {
  maths: 'mathematiques',
  math: 'mathematiques',
  mathematique: 'mathematiques',
  english: 'anglais',
  arabic: 'arabe',
  eps: 'education physique et sportive',
  ist: 'initiation scientifique et technologique',
  sciences: 'initiation scientifique et technologique',
  ln: 'langues nationales',
  wolof: 'langues nationales',
  pulaar: 'langues nationales',
  seereer: 'langues nationales',
}

export function normaliserDiscipline(discipline: string): string {
  const d = normaliser(discipline)
  return aliasDisciplines[d] ?? d
}

const motsVides = new Set(['les', 'des', 'une', 'sur', 'par', 'pour', 'avec', 'dans', 'aux', 'the', 'and'])

/** Mots significatifs du thème, sans la marque du pluriel. */
export function motsDuTheme(theme: string): string[] {
  return normaliser(theme)
    .split(/[^\p{L}0-9]+/u)
    .filter((m) => m.length > 2 && !motsVides.has(m))
    .map((m) => (m.length > 4 && /[sx]$/.test(m) ? m.slice(0, -1) : m))
}

export function identifiant(fiche: FichePedagogique): string {
  if (fiche.id) return fiche.id
  return normaliser(`${fiche.enTete.discipline}-${fiche.enTete.classe}-${fiche.enTete.semaine}`).replace(/[^a-z0-9]+/g, '-')
}

export const fichesDatabase: FichePedagogique[] = (donnees as FichePedagogique[]).map((f) => ({
  ...f,
  source: 'base' as const,
  id: identifiant(f),
}))

/**
 * Recherche tolérante : casse, accents, 4e/4ème, alias de discipline, pluriels.
 * Un champ vide n'est pas filtrant, ce qui permet de parcourir la base.
 */
export function rechercherFiches(
  discipline: string,
  classe: string,
  theme: string,
  base: FichePedagogique[] = fichesDatabase,
): FichePedagogique[] {
  const d = discipline.trim() ? normaliserDiscipline(discipline) : null
  const c = classe.trim() ? normaliserClasse(classe) : null
  const mots = motsDuTheme(theme)

  return base.filter((fiche) => {
    const champs = [
      fiche.elements.objectifApprentissage,
      fiche.elements.objectifSeance,
      fiche.elements.contenus ?? '',
      fiche.enTete.domaine,
      fiche.enTete.sousDomaine ?? '',
      fiche.enTete.activite ?? '',
    ]
      .map(normaliser)
      .join(' ')
    return (
      (d === null || normaliserDiscipline(fiche.enTete.discipline) === d) &&
      (c === null || normaliserClasse(fiche.enTete.classe) === c) &&
      (mots.length === 0 || mots.some((m) => champs.includes(m)))
    )
  })
}

/** Titre court affiché sur les cartes et en tête de fiche. */
export function titreFiche(f: FichePedagogique): string {
  return f.enTete.activite?.trim() || f.elements.objectifApprentissage
}

/** Direction d'écriture du contenu de la fiche. */
export function directionFiche(f: FichePedagogique): 'rtl' | 'ltr' {
  return f.enTete.langue === 'ar' ? 'rtl' : 'ltr'
}

/** Texte brut de la fiche, pour la copie dans le presse-papiers. */
export function ficheEnTexte(f: FichePedagogique): string {
  const net = (t: string) => t.replace(/\*\*/g, '')
  const l: string[] = []
  l.push('FICHE PÉDAGOGIQUE', '')
  l.push(`Discipline : ${f.enTete.discipline}`, `Domaine : ${f.enTete.domaine}`)
  if (f.enTete.sousDomaine) l.push(`Sous-domaine : ${f.enTete.sousDomaine}`)
  if (f.enTete.activite) l.push(`Activité / Titre : ${f.enTete.activite}`)
  l.push(`Classe : ${f.enTete.classe}`, `Durée : ${f.enTete.duree}`, `Effectif : ${f.enTete.effectif}`, `Semaine/Séance : ${f.enTete.semaine}`, '')
  l.push('ÉLÉMENTS PÉDAGOGIQUES')
  l.push(`1. Compétence de base (CB) : ${f.elements.competenceDeBase}`)
  l.push(`2. Palier de compétence : ${f.elements.palierDeCompetence}`)
  l.push(`3. Objectif d'apprentissage (OA) : ${f.elements.objectifApprentissage}`)
  l.push(`4. Objectif de séance (OS) : ${f.elements.objectifSeance}`)
  if (f.elements.contenus) l.push(`   Contenus : ${f.elements.contenus}`)
  l.push(`5. Prérequis : ${f.elements.prerequis}`)
  l.push(`6. Moyens — Matériel : ${f.elements.materiel} ; Documentation : ${f.elements.documentation}`, '')
  if (f.vocabulaire?.length) l.push(`Vocabulaire : ${f.vocabulaire.join(', ')}`, '')
  if (f.situationDepart) l.push('SITUATION DE DÉPART', net(f.situationDepart), '')
  l.push('DÉROULEMENT')
  f.deroulement.forEach((p, i) => l.push('', `Phase ${i + 1} – ${p.nom} (${p.duree})`, net(p.description)))
  if (f.synthese) l.push('', 'SYNTHÈSE / TRACE ÉCRITE', net(f.synthese))
  if (f.exercices?.length) {
    l.push('', 'EXERCICES')
    f.exercices.forEach((e, i) => l.push(`${i + 1}. ${net(e.enonce)}`))
    l.push('', 'CORRIGÉS')
    f.exercices.forEach((e, i) => e.corrige && l.push(`${i + 1}. ${net(e.corrige)}`))
  }
  l.push('', 'SECTIONS FINALES')
  l.push(`Remédiation : ${f.sectionsFinales.remediation}`)
  l.push(`Prolongement/Devoir : ${f.sectionsFinales.prolongement}`)
  l.push(`Bilan/Observations : ${f.sectionsFinales.bilan}`)
  return l.join('\n')
}

/** Vérifie qu'un objet inconnu (stockage, réseau) a la forme d'une fiche. */
export function estFiche(x: unknown): x is FichePedagogique {
  if (!x || typeof x !== 'object') return false
  const f = x as Record<string, unknown>
  const e = f.enTete as Record<string, unknown> | undefined
  const el = f.elements as Record<string, unknown> | undefined
  const sf = f.sectionsFinales as Record<string, unknown> | undefined
  return (
    !!e && typeof e.discipline === 'string' && typeof e.classe === 'string' &&
    !!el && typeof el.objectifApprentissage === 'string' &&
    Array.isArray(f.deroulement) &&
    f.deroulement.every((p) => p && typeof p.nom === 'string' && typeof p.description === 'string') &&
    !!sf && typeof sf.remediation === 'string'
  )
}

/** Fiche vide, point de départ d'une saisie manuelle. */
export function ficheVide(classe = 'CE1'): FichePedagogique {
  return {
    source: 'perso',
    enTete: { discipline: '', domaine: '', sousDomaine: '', activite: '', classe, duree: '', effectif: '', semaine: '', langue: 'fr' },
    elements: {
      competenceDeBase: '', palierDeCompetence: '', objectifApprentissage: '', objectifSeance: '',
      contenus: '', prerequis: '', materiel: '', documentation: '',
    },
    deroulement: [
      { nom: 'Mise en situation', duree: '', description: '**Enseignant** : \n**Élèves** : ' },
      { nom: 'Analyse / Échanges / Production', duree: '', description: '**Enseignant** : \n**Élèves** : ' },
      { nom: 'Synthèse', duree: '', description: '**Enseignant** : \n**Élèves** : ' },
      { nom: 'Évaluation / Consolidation', duree: '', description: '**Enseignant** : \n**Élèves** : ' },
    ],
    sectionsFinales: { remediation: '', prolongement: '', bilan: '' },
  }
}

/**
 * Prépare une fiche saisie à la main pour l'enregistrement : retire les phases et exercices vides,
 * puis vérifie le minimum requis sur ce qui sera réellement enregistré.
 * Renvoie null si la discipline, l'objectif d'apprentissage ou toute phase non vide manque.
 */
export function preparerEnregistrement(f: FichePedagogique): FichePedagogique | null {
  const deroulement = f.deroulement.filter((p) => p.nom.trim() || p.description.trim())
  if (!f.enTete.discipline.trim() || !f.elements.objectifApprentissage.trim() || deroulement.length === 0) return null
  return { ...f, deroulement, exercices: (f.exercices ?? []).filter((e) => e.enonce.trim()) }
}

/** Ordre d'affichage : CI → CM2, puis les autres classes. */
function rangClasse(classe: string): number {
  const i = NIVEAUX.findIndex((n) => normaliserClasse(n) === normaliserClasse(classe))
  return i < 0 ? 100 : i
}

export function trierFiches(fiches: FichePedagogique[]): FichePedagogique[] {
  return [...fiches].sort(
    (a, b) => rangClasse(a.enTete.classe) - rangClasse(b.enTete.classe) || a.enTete.discipline.localeCompare(b.enTete.discipline, 'fr'),
  )
}
