import { describe, expect, it } from 'vitest'
import { fichesDatabase } from './fiches'
import { ecrirePreferences, enregistrerFiche, lirePreferences, lireMesFiches, supprimerFiche, type Stockage } from './stockage'
import { ficheEnHtml, nomDeFichier, echapper } from './export'
import { lireRoute } from './routes'

function fauxStockage(plein = false): Stockage & { donnees: Map<string, string> } {
  const donnees = new Map<string, string>()
  return {
    donnees,
    getItem: (c) => donnees.get(c) ?? null,
    setItem: (c, v) => {
      if (plein) throw new Error('QuotaExceededError')
      donnees.set(c, v)
    },
    removeItem: (c) => void donnees.delete(c),
  }
}

describe('Mes fiches', () => {
  it('enregistre une copie quand on adapte une fiche de la base', () => {
    const s = fauxStockage()
    const base = fichesDatabase[5]
    const copie = enregistrerFiche({ ...base, enTete: { ...base.enTete, effectif: '60 élèves' } }, s)!
    expect(copie.id).not.toBe(base.id)
    expect(copie.source).toBe('perso')
    expect(lireMesFiches(s)).toHaveLength(1)
    expect(fichesDatabase[5].enTete.effectif).not.toBe('60 élèves')
  })

  it('met à jour une fiche existante au lieu de la dupliquer', () => {
    const s = fauxStockage()
    const f = enregistrerFiche({ ...fichesDatabase[0], source: 'ia', id: undefined }, s)!
    const maj = enregistrerFiche({ ...f, enTete: { ...f.enTete, semaine: 'N°30' } }, s)!
    expect(maj.id).toBe(f.id)
    expect(maj.source).toBe('ia')
    expect(lireMesFiches(s)).toHaveLength(1)
    expect(lireMesFiches(s)[0].enTete.semaine).toBe('N°30')
  })

  it('supprime une fiche', () => {
    const s = fauxStockage()
    const f = enregistrerFiche(fichesDatabase[1], s)!
    supprimerFiche(f.id!, s)
    expect(lireMesFiches(s)).toHaveLength(0)
  })

  it('résiste à un stockage corrompu, plein ou absent', () => {
    const s = fauxStockage()
    s.setItem('kabo-gfaa:mes-fiches', '{pas du json')
    expect(lireMesFiches(s)).toEqual([])
    s.setItem('kabo-gfaa:mes-fiches', JSON.stringify([{ bidon: true }, fichesDatabase[2]]))
    expect(lireMesFiches(s)).toHaveLength(1)
    expect(enregistrerFiche(fichesDatabase[0], fauxStockage(true))).toBeNull()
    expect(lireMesFiches(null)).toEqual([])
  })

  it('conserve les préférences', () => {
    const s = fauxStockage()
    ecrirePreferences({ fournisseur: 'claude' }, s)
    ecrirePreferences({ effectif: '45 élèves' }, s)
    expect(lirePreferences(s)).toEqual({ fournisseur: 'claude', effectif: '45 élèves' })
  })
})

describe('export Word', () => {
  it('échappe le HTML et met le gras en forme', () => {
    expect(echapper('<script>&')).toBe('&lt;script&gt;&amp;')
    const f = { ...fichesDatabase[0], elements: { ...fichesDatabase[0].elements, materiel: '<img src=x onerror=alert(1)>' } }
    const html = ficheEnHtml(f)
    expect(html).not.toContain('<img')
    expect(html).toContain('<b>Enseignant</b>')
    expect(html).toContain('size: 21cm 29.7cm')
  })

  it('écrit les fiches en arabe de droite à gauche', () => {
    const arabe = fichesDatabase.find((f) => f.enTete.langue === 'ar')!
    expect(ficheEnHtml(arabe)).toContain('dir="rtl"')
  })

  it('produit un nom de fichier sûr', () => {
    const nom = nomDeFichier(fichesDatabase.find((f) => f.id === 'cm1-maths-fractions')!, 'doc')
    expect(nom).toBe('fiche-cm1-mathematiques-les-fractions-simples.doc')
  })
})

describe('navigation', () => {
  it('lit les adresses de l\'application', () => {
    expect(lireRoute('')).toEqual({ page: 'generer' })
    expect(lireRoute('#/bibliotheque')).toEqual({ page: 'bibliotheque' })
    expect(lireRoute('#/fiche/ci-maths-nombre-5')).toEqual({ page: 'fiche', id: 'ci-maths-nombre-5', modifier: false })
    expect(lireRoute('#/fiche/abc/modifier')).toEqual({ page: 'fiche', id: 'abc', modifier: true })
    expect(lireRoute('#/fiche/%E0%A4%A')).toMatchObject({ page: 'fiche' })
    expect(lireRoute('#/inconnu')).toEqual({ page: 'generer' })
  })
})
