import { estFiche, type FichePedagogique } from './fiches'

export type Fournisseur = 'gemini' | 'claude'

export interface EtatServeur {
  fournisseurs: Record<Fournisseur, boolean>
  codeRequis: boolean
}

export interface DemandeFiche {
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

const URL_API = '/api/generer'

/** Indique quels fournisseurs d'IA sont configurés sur le serveur. null = serveur injoignable. */
export async function lireEtatServeur(): Promise<EtatServeur | null> {
  try {
    const rep = await fetch(URL_API, { headers: { accept: 'application/json' } })
    if (!rep.ok) return null
    const json = (await rep.json()) as Partial<EtatServeur>
    if (!json.fournisseurs) return null
    return { fournisseurs: { gemini: !!json.fournisseurs.gemini, claude: !!json.fournisseurs.claude }, codeRequis: !!json.codeRequis }
  } catch {
    return null
  }
}

export class ErreurApi extends Error {
  readonly codeRequis: boolean
  constructor(message: string, codeRequis = false) {
    super(message)
    this.codeRequis = codeRequis
  }
}

export async function genererFiche(demande: DemandeFiche, codeAcces?: string, signal?: AbortSignal): Promise<FichePedagogique> {
  let rep: Response
  try {
    rep = await fetch(URL_API, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(codeAcces ? { 'x-kabo-code': codeAcces } : {}) },
      body: JSON.stringify(demande),
      signal,
    })
  } catch (err) {
    if ((err as Error).name === 'AbortError') throw err
    throw new ErreurApi('Connexion impossible. Vérifiez votre accès à Internet puis réessayez.')
  }

  const json = (await rep.json().catch(() => null)) as { fiche?: unknown; fournisseur?: string; erreur?: string; codeRequis?: boolean } | null
  if (!rep.ok || !json) {
    const message =
      json?.erreur ??
      (rep.status === 404
        ? "Le service de génération n'est pas disponible sur cette adresse (fonction /api/generer absente)."
        : rep.status === 502 || rep.status === 504
          ? "La génération a pris trop de temps et a été interrompue par l'hébergeur. Réessayez, ou choisissez l'autre moteur d'IA."
          : `Le serveur a répondu avec une erreur (${rep.status}).`)
    throw new ErreurApi(message, !!json?.codeRequis)
  }
  if (!estFiche(json.fiche)) throw new ErreurApi("La fiche reçue est incomplète. Réessayez.")

  const nomIa = json.fournisseur === 'claude' ? 'Claude' : json.fournisseur === 'gemini' ? 'Gemini' : 'IA'
  return { ...json.fiche, source: 'ia', generePar: nomIa }
}
