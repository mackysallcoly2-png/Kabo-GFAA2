import { describe, expect, it } from 'vitest'
import texte from '../public/data/referentiel-ceb.json?raw'
import { lireReferentiel } from './bibliotheque'
import { DISCIPLINES, NIVEAUX } from './curriculum'
import { estFiche, ficheEnTexte, rechercherFiches } from './fiches'
import { ficheEnHtml } from './export'

const ref = lireReferentiel(JSON.parse(texte))

describe('référentiel CEB hors ligne', () => {
  it('contient les 1 957 objectifs du référentiel CEB et MOHEBS', () => {
    expect(ref.version).toMatch(/CEB/)
    expect(ref.fiches).toHaveLength(1957)
    expect(ref.fiches.filter((f) => f.id?.startsWith('ref-moh_')).length).toBe(169)
  })

  it('a des fiches complètes et des identifiants uniques', () => {
    const ids = new Set(ref.fiches.map((f) => f.id))
    expect(ids.size).toBe(ref.fiches.length)
    for (const f of ref.fiches) {
      expect(estFiche(f), f.id).toBe(true)
      expect(f.situationDepart, f.id).toBeTruthy()
      expect(f.synthese, f.id).toBeTruthy()
      expect(f.exercices?.length, f.id).toBeGreaterThan(0)
    }
  })

  it('couvre chaque niveau et utilise les disciplines du formulaire', () => {
    const noms = new Set(DISCIPLINES.map((d) => d.nom))
    for (const n of NIVEAUX) expect(ref.fiches.filter((f) => f.enTete.classe === n).length, n).toBeGreaterThan(250)
    for (const f of ref.fiches) expect(noms.has(f.enTete.discipline), `${f.id} ${f.enTete.discipline}`).toBe(true)
  })

  it('a des durées de phases cohérentes', () => {
    const minutes = (t: string) => Number(t.match(/\d+/)?.[0] ?? 0)
    for (const f of ref.fiches) {
      expect(f.deroulement.reduce((s, p) => s + minutes(p.duree), 0), f.id).toBe(minutes(f.enTete.duree))
    }
  })

  it('se recherche, se copie et s\'exporte', () => {
    expect(rechercherFiches('Langues nationales', 'CI', '', ref.fiches).length).toBeGreaterThan(10)
    expect(rechercherFiches('maths', 'CM2', 'pourcentage', ref.fiches).length).toBeGreaterThan(0)
    const f = ref.fiches[0]
    expect(ficheEnTexte(f)).toContain('CORRIGÉS')
    expect(ficheEnHtml(f)).toContain('Situation de départ')
  })
})
