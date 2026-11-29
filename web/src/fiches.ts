import donnees from './fiches.json'

// Même structure que FicheModel.kt de l'application Android
export interface EnTete {
  discipline: string
  domaine: string
  sousDomaine?: string
  classe: string
  duree: string
  effectif: string
  semaine: string
}

export interface ElementsPedagogiques {
  competenceDeBase: string
  palierDeCompetence: string
  objectifApprentissage: string
  objectifSeance: string
  prerequis: string
  materiel: string
  documentation: string
}

export interface PhaseDeroulement {
  nom: string
  duree: string
  description: string
}

export interface SectionsFinales {
  remediation: string
  prolongement: string
  bilan: string
}

export interface FichePedagogique {
  enTete: EnTete
  elements: ElementsPedagogiques
  deroulement: PhaseDeroulement[]
  sectionsFinales: SectionsFinales
}

export const fichesDatabase: FichePedagogique[] = donnees as FichePedagogique[]

/** Minuscules, sans accents, espaces réduits. */
export function normaliser(texte: string): string {
  return texte
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Mn}+/gu, '')
    .replace(/\s+/g, ' ')
}

/** "4ème", "4eme", "4e", "4 ème" -> "4e" */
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
}

export function normaliserDiscipline(discipline: string): string {
  const d = normaliser(discipline)
  return aliasDisciplines[d] ?? d
}

const motsVides = new Set(['les', 'des', 'une', 'sur', 'par', 'pour', 'avec', 'dans', 'aux', 'the', 'and'])

/** Mots significatifs du thème, sans la marque du pluriel. */
export function motsDuTheme(theme: string): string[] {
  return normaliser(theme)
    .split(/[^a-z0-9]+/)
    .filter((m) => m.length > 2 && !motsVides.has(m))
    .map((m) => (m.length > 4 && /[sx]$/.test(m) ? m.slice(0, -1) : m))
}

/**
 * Recherche tolérante : casse, accents, 4e/4ème, alias de discipline, pluriels.
 * Un champ vide n'est pas filtrant, ce qui permet de parcourir la base.
 */
export function rechercherFiches(discipline: string, classe: string, theme: string): FichePedagogique[] {
  const d = discipline.trim() ? normaliserDiscipline(discipline) : null
  const c = classe.trim() ? normaliserClasse(classe) : null
  const mots = motsDuTheme(theme)

  return fichesDatabase.filter((fiche) => {
    const champs = [
      fiche.elements.objectifApprentissage,
      fiche.elements.objectifSeance,
      fiche.enTete.domaine,
      fiche.enTete.sousDomaine ?? '',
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

export function identifiant(fiche: FichePedagogique): string {
  return normaliser(`${fiche.enTete.discipline}-${fiche.enTete.classe}-${fiche.enTete.semaine}`).replace(/[^a-z0-9]+/g, '-')
}

/** Texte brut de la fiche, pour la copie dans le presse-papiers. */
export function ficheEnTexte(f: FichePedagogique): string {
  const net = (t: string) => t.replace(/\*\*/g, '')
  const l: string[] = []
  l.push('FICHE PÉDAGOGIQUE', '')
  l.push(`Discipline : ${f.enTete.discipline}`, `Domaine : ${f.enTete.domaine}`)
  if (f.enTete.sousDomaine) l.push(`Sous-domaine : ${f.enTete.sousDomaine}`)
  l.push(`Classe : ${f.enTete.classe}`, `Durée : ${f.enTete.duree}`, `Effectif : ${f.enTete.effectif}`, `Semaine/Séance : ${f.enTete.semaine}`, '')
  l.push('ÉLÉMENTS PÉDAGOGIQUES')
  l.push(`1. Compétence de base (CB) : ${f.elements.competenceDeBase}`)
  l.push(`2. Palier de compétence : ${f.elements.palierDeCompetence}`)
  l.push(`3. Objectif d'apprentissage (OA) : ${f.elements.objectifApprentissage}`)
  l.push(`4. Objectif de séance (OS) : ${f.elements.objectifSeance}`)
  l.push(`5. Prérequis : ${f.elements.prerequis}`)
  l.push(`6. Moyens — Matériel : ${f.elements.materiel} ; Documentation : ${f.elements.documentation}`, '')
  l.push('DÉROULEMENT')
  f.deroulement.forEach((p, i) => l.push('', `Phase ${i + 1} – ${p.nom} (${p.duree})`, net(p.description)))
  l.push('', 'SECTIONS FINALES')
  l.push(`Remédiation : ${f.sectionsFinales.remediation}`)
  l.push(`Prolongement/Devoir : ${f.sectionsFinales.prolongement}`)
  l.push(`Bilan/Observations : ${f.sectionsFinales.bilan}`)
  return l.join('\n')
}
