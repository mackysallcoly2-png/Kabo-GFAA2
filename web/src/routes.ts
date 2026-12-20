export type Route =
  | { page: 'generer' }
  | { page: 'bibliotheque' }
  | { page: 'mes-fiches' }
  | { page: 'nouvelle' }
  | { page: 'fiche'; id: string; modifier: boolean }

export function lireRoute(hash: string): Route {
  const h = hash.replace(/^#\/?/, '')
  if (h === 'bibliotheque') return { page: 'bibliotheque' }
  if (h === 'mes-fiches') return { page: 'mes-fiches' }
  if (h === 'nouvelle') return { page: 'nouvelle' }
  const m = h.match(/^fiche\/([^/]+)(\/modifier)?$/)
  if (m) {
    let id = m[1]
    try {
      id = decodeURIComponent(m[1])
    } catch {
      /* identifiant mal encodé : on le garde tel quel */
    }
    return { page: 'fiche', id, modifier: !!m[2] }
  }
  return { page: 'generer' }
}
