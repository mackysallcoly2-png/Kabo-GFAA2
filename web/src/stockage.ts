import { estFiche, type FichePedagogique } from './fiches'

/** Accès minimal au stockage (localStorage dans le navigateur, faux stockage dans les tests). */
export interface Stockage {
  getItem(cle: string): string | null
  setItem(cle: string, valeur: string): void
  removeItem(cle: string): void
}

const CLE_FICHES = 'kabo-gfaa:mes-fiches'
const CLE_PREFS = 'kabo-gfaa:preferences'

function stockageParDefaut(): Stockage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null
  } catch {
    return null // navigation privée stricte, iframe isolée…
  }
}

function lireJson<T>(cle: string, defaut: T, s: Stockage | null): T {
  if (!s) return defaut
  try {
    const brut = s.getItem(cle)
    return brut ? (JSON.parse(brut) as T) : defaut
  } catch {
    return defaut
  }
}

/** Écrit et renvoie false si l'écriture est impossible (stockage plein ou indisponible). */
function ecrireJson(cle: string, valeur: unknown, s: Stockage | null): boolean {
  if (!s) return false
  try {
    s.setItem(cle, JSON.stringify(valeur))
    return true
  } catch {
    return false
  }
}

export function nouvelId(): string {
  const alea = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID().slice(0, 8)
    : Math.random().toString(36).slice(2, 10)
  return `perso-${Date.now().toString(36)}-${alea}`
}

export function lireMesFiches(s: Stockage | null = stockageParDefaut()): FichePedagogique[] {
  const brut = lireJson<unknown>(CLE_FICHES, [], s)
  return Array.isArray(brut) ? brut.filter(estFiche) : []
}

/**
 * Ajoute ou met à jour une fiche (par id). Une fiche de la base modifiée devient
 * une fiche personnelle : l'original reste intact dans la bibliothèque.
 * Renvoie la fiche enregistrée, ou null si l'enregistrement a échoué.
 */
export function enregistrerFiche(fiche: FichePedagogique, s: Stockage | null = stockageParDefaut()): FichePedagogique | null {
  const fiches = lireMesFiches(s)
  const existe = !!fiche.id && fiche.source !== 'base' && fiches.some((f) => f.id === fiche.id)
  const aEnregistrer: FichePedagogique = {
    ...fiche,
    id: existe ? fiche.id : nouvelId(),
    source: fiche.source === 'ia' ? 'ia' : 'perso',
    creeLe: existe ? fiche.creeLe ?? new Date().toISOString() : new Date().toISOString(),
  }
  const liste = existe ? fiches.map((f) => (f.id === aEnregistrer.id ? aEnregistrer : f)) : [aEnregistrer, ...fiches]
  return ecrireJson(CLE_FICHES, liste, s) ? aEnregistrer : null
}

export function supprimerFiche(id: string, s: Stockage | null = stockageParDefaut()): boolean {
  return ecrireJson(CLE_FICHES, lireMesFiches(s).filter((f) => f.id !== id), s)
}

export interface Preferences {
  fournisseur?: 'gemini' | 'claude'
  codeAcces?: string
  effectif?: string
}

export function lirePreferences(s: Stockage | null = stockageParDefaut()): Preferences {
  return lireJson<Preferences>(CLE_PREFS, {}, s)
}

export function ecrirePreferences(p: Preferences, s: Stockage | null = stockageParDefaut()): void {
  ecrireJson(CLE_PREFS, { ...lirePreferences(s), ...p }, s)
}
