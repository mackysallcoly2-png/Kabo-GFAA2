/**
 * Référentiel simplifié du Curriculum de l'Éducation de Base (CEB) – élémentaire, Sénégal.
 * Sert à remplir les listes du formulaire et à guider la génération.
 */

export const NIVEAUX = ['CI', 'CP', 'CE1', 'CE2', 'CM1', 'CM2'] as const
export type Niveau = (typeof NIVEAUX)[number]

export const ETAPES: Record<Niveau, string> = {
  CI: 'Étape 1', CP: 'Étape 1',
  CE1: 'Étape 2', CE2: 'Étape 2',
  CM1: 'Étape 3', CM2: 'Étape 3',
}

/** Durée habituelle d'une séance selon l'étape. */
export const DUREE_PAR_DEFAUT: Record<Niveau, string> = {
  CI: '30 minutes', CP: '30 minutes',
  CE1: '40 minutes', CE2: '40 minutes',
  CM1: '45 minutes', CM2: '45 minutes',
}

export type Langue = 'fr' | 'ar' | 'en'

export interface DisciplineCEB {
  nom: string
  domaine: string
  sousDomaines: string[]
  langue: Langue
  /** Niveaux où la discipline est enseignée. */
  niveaux: readonly Niveau[]
}

const TOUS = NIVEAUX
const CE_CM: readonly Niveau[] = ['CE1', 'CE2', 'CM1', 'CM2']

export const DISCIPLINES: DisciplineCEB[] = [
  {
    nom: 'Français', domaine: 'Langue et Communication', langue: 'fr', niveaux: TOUS,
    sousDomaines: ['Communication orale', 'Lecture', 'Production d\'écrits', 'Grammaire', 'Conjugaison', 'Orthographe', 'Vocabulaire', 'Écriture'],
  },
  {
    nom: 'Mathématiques', domaine: 'Mathématiques', langue: 'fr', niveaux: TOUS,
    sousDomaines: ['Activités numériques', 'Activités géométriques', 'Activités de mesure', 'Résolution de problèmes'],
  },
  {
    nom: 'Découverte du monde', domaine: 'Éducation à la Science et à la Vie Sociale (ESVS)', langue: 'fr', niveaux: ['CI', 'CP'],
    sousDomaines: ['Découverte du milieu', 'Éducation à la santé', 'Vivre ensemble'],
  },
  {
    nom: 'Histoire', domaine: 'Éducation à la Science et à la Vie Sociale (ESVS)', langue: 'fr', niveaux: CE_CM,
    sousDomaines: ['Histoire du Sénégal', 'Histoire de l\'Afrique'],
  },
  {
    nom: 'Géographie', domaine: 'Éducation à la Science et à la Vie Sociale (ESVS)', langue: 'fr', niveaux: CE_CM,
    sousDomaines: ['Géographie du Sénégal', 'Géographie de l\'Afrique'],
  },
  {
    nom: 'Initiation Scientifique et Technologique (IST)', domaine: 'Éducation à la Science et à la Vie Sociale (ESVS)', langue: 'fr', niveaux: CE_CM,
    sousDomaines: ['Sciences de la vie', 'Sciences physiques', 'Technologie', 'Éducation à la santé'],
  },
  {
    nom: 'Vivre ensemble / Éducation civique', domaine: 'Éducation à la Science et à la Vie Sociale (ESVS)', langue: 'fr', niveaux: CE_CM,
    sousDomaines: ['Éducation civique', 'Éducation au développement durable (EDD)', 'Éducation à la citoyenneté'],
  },
  {
    nom: 'Éducation Physique et Sportive', domaine: 'Éducation Physique, Sportive et Artistique (EPSA)', langue: 'fr', niveaux: TOUS,
    sousDomaines: ['Activités athlétiques', 'Jeux collectifs', 'Gymnastique', 'Jeux traditionnels'],
  },
  {
    nom: 'Arts plastiques', domaine: 'Éducation Physique, Sportive et Artistique (EPSA)', langue: 'fr', niveaux: TOUS,
    sousDomaines: ['Dessin', 'Peinture', 'Modelage', 'Collage'],
  },
  {
    nom: 'Éducation musicale', domaine: 'Éducation Physique, Sportive et Artistique (EPSA)', langue: 'fr', niveaux: TOUS,
    sousDomaines: ['Chant', 'Écoute musicale', 'Rythme'],
  },
  {
    nom: 'Arabe', domaine: 'Langue et Communication', langue: 'ar', niveaux: TOUS,
    sousDomaines: ['التعبير الشفهي', 'القراءة', 'الكتابة', 'القواعد', 'التربية الإسلامية'],
  },
  {
    nom: 'Anglais', domaine: 'Langue et Communication', langue: 'en', niveaux: CE_CM,
    sousDomaines: ['Oral communication', 'Reading', 'Writing', 'Vocabulary'],
  },
]

export function disciplinesDuNiveau(niveau: string): DisciplineCEB[] {
  const n = niveau.toUpperCase()
  return DISCIPLINES.filter((d) => (d.niveaux as readonly string[]).includes(n))
}

export function trouverDiscipline(nom: string): DisciplineCEB | undefined {
  return DISCIPLINES.find((d) => d.nom === nom)
}

export function estNiveauElementaire(classe: string): classe is Niveau {
  return (NIVEAUX as readonly string[]).includes(classe.trim().toUpperCase())
}
