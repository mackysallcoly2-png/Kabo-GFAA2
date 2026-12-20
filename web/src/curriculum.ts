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

/** fr, ar (de droite à gauche), en, et langues nationales MOHEBS : wo (wolof), ff (pulaar), srr (seereer). */
export type Langue = 'fr' | 'ar' | 'en' | 'wo' | 'ff' | 'srr'

export interface DisciplineCEB {
  nom: string
  domaine: string
  sousDomaines: string[]
  /** Langue de rédaction demandée à l'IA. */
  langue: 'fr' | 'ar' | 'en'
  /** Niveaux où la discipline est enseignée. */
  niveaux: readonly Niveau[]
}

const TOUS = NIVEAUX
const CE_CM: readonly Niveau[] = ['CE1', 'CE2', 'CM1', 'CM2']
const LC = 'Langue et Communication'
const ESVS = 'Éducation à la Science et à la Vie Sociale (ESVS)'
const EPSA = 'Éducation Physique, Sportive et Artistique (EPSA)'

/** Disciplines et sous-domaines alignés sur le référentiel des guides CEB (2026) et MOHEBS. */
export const DISCIPLINES: DisciplineCEB[] = [
  {
    nom: 'Français', domaine: LC, langue: 'fr', niveaux: TOUS,
    sousDomaines: ['Langage', 'Expression orale', 'Lecture', 'Production d\'écrits', 'Récitation', 'Grammaire', 'Conjugaison', 'Orthographe', 'Vocabulaire'],
  },
  {
    nom: 'Langues nationales', domaine: LC, langue: 'fr', niveaux: TOUS,
    sousDomaines: ['Wolof', 'Pulaar', 'Seereer'],
  },
  {
    nom: 'Mathématiques', domaine: 'Mathématiques', langue: 'fr', niveaux: TOUS,
    sousDomaines: ['Activités numériques', 'Activités géométriques', 'Activités de mesure', 'Résolution de problèmes'],
  },
  { nom: 'Histoire', domaine: ESVS, langue: 'fr', niveaux: TOUS, sousDomaines: ['Histoire du Sénégal', 'Histoire de l\'Afrique'] },
  { nom: 'Géographie', domaine: ESVS, langue: 'fr', niveaux: TOUS, sousDomaines: ['Géographie du Sénégal', 'Géographie de l\'Afrique'] },
  {
    nom: 'Initiation scientifique et technologique', domaine: ESVS, langue: 'fr', niveaux: TOUS,
    sousDomaines: ['Sciences de la vie', 'Sciences physiques', 'Technologie', 'Éducation à la santé'],
  },
  {
    nom: 'Vivre dans son milieu', domaine: ESVS, langue: 'fr', niveaux: TOUS,
    sousDomaines: ['Environnement', 'Éducation au développement durable (EDD)', 'Hygiène et santé'],
  },
  {
    nom: 'Vivre ensemble', domaine: ESVS, langue: 'fr', niveaux: TOUS,
    sousDomaines: ['Éducation civique', 'Éducation à la citoyenneté', 'Règles de vie'],
  },
  {
    nom: 'Éducation physique et sportive', domaine: EPSA, langue: 'fr', niveaux: TOUS,
    sousDomaines: ['Activités athlétiques', 'Jeux collectifs', 'Gymnastique', 'Jeux traditionnels'],
  },
  { nom: 'Arts plastiques', domaine: EPSA, langue: 'fr', niveaux: TOUS, sousDomaines: ['Dessin', 'Peinture', 'Modelage', 'Collage'] },
  { nom: 'Arts scéniques', domaine: EPSA, langue: 'fr', niveaux: TOUS, sousDomaines: ['Théâtre', 'Danse', 'Conte'] },
  { nom: 'Éducation musicale', domaine: EPSA, langue: 'fr', niveaux: TOUS, sousDomaines: ['Chant', 'Écoute musicale', 'Rythme'] },
  {
    nom: 'Arabe', domaine: LC, langue: 'ar', niveaux: TOUS,
    sousDomaines: ['التعبير الشفهي', 'القراءة', 'الكتابة', 'القواعد', 'التربية الإسلامية'],
  },
  {
    nom: 'Anglais', domaine: LC, langue: 'en', niveaux: CE_CM,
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
