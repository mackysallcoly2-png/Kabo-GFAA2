import { estFiche, fichesDatabase, type FichePedagogique } from './fiches'

/**
 * Référentiel CEB complet (1 957 fiches générées hors ligne à partir des guides CEB et de MOHEBS).
 * Fichier statique public/data/referentiel-ceb.json : téléchargé une seule fois, puis gardé
 * dans le cache du navigateur (service worker) pour une utilisation sans internet.
 */
export const URL_REFERENTIEL = '/data/referentiel-ceb.json'

export interface Referentiel {
  version: string
  fiches: FichePedagogique[]
}

/** Contrôle et étiquette les fiches lues (fichier, cache ou réseau). */
export function lireReferentiel(brut: unknown): Referentiel {
  const o = (brut ?? {}) as { version?: unknown; fiches?: unknown }
  const fiches = Array.isArray(o.fiches) ? o.fiches.filter(estFiche) : []
  return {
    version: typeof o.version === 'string' ? o.version : '',
    fiches: fiches.map((f) => ({ ...f, source: 'base' as const })),
  }
}

let promesse: Promise<Referentiel> | null = null

/** Charge le référentiel une seule fois par session ; en cas d'échec, un nouvel essai reste possible. */
export function chargerReferentiel(): Promise<Referentiel> {
  if (!promesse) {
    promesse = fetch(URL_REFERENTIEL)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`)
        return r.json()
      })
      .then(lireReferentiel)
      .catch((err) => {
        promesse = null
        throw err
      })
  }
  return promesse
}

/** Toute la bibliothèque : fiches rédigées d'abord, puis le référentiel. */
export function bibliothequeComplete(referentiel: FichePedagogique[]): FichePedagogique[] {
  return [...fichesDatabase, ...referentiel]
}
