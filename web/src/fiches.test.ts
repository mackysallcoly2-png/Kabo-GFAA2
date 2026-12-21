import { describe, expect, it } from 'vitest'
import { NIVEAUX, disciplinesDuNiveau } from './curriculum'
import {
  directionFiche, estFiche, ficheEnTexte, fichesDatabase, ficheVide, normaliserClasse, preparerEnregistrement, rechercherFiches, titreFiche, trierFiches,
} from './fiches'

describe('recherche de fiches', () => {
  it('ramène les écritures de classe à une forme unique', () => {
    expect(normaliserClasse('4ème')).toBe('4e')
    expect(normaliserClasse('4eme')).toBe('4e')
    expect(normaliserClasse(' 4 e ')).toBe('4e')
    expect(normaliserClasse('CE 1')).toBe('ce1')
    expect(normaliserClasse('cm2')).toBe('cm2')
  })

  it('retrouve toujours les fiches du moyen (compatibilité)', () => {
    expect(rechercherFiches('maths', '4e', 'Théorème de Pythagore')).toHaveLength(1)
    expect(rechercherFiches('francais', '3eme', 'subordonnées complétives')).toHaveLength(1)
    expect(rechercherFiches('English', '5 ème', 'chemin')).toHaveLength(1)
  })

  it('retrouve les fiches élémentaires (accents, alias, pluriels, arabe)', () => {
    expect(rechercherFiches('maths', 'CM1', 'fractions')).toHaveLength(1)
    expect(rechercherFiches('', 'cm2', 'régions')).toHaveLength(1)
    expect(rechercherFiches('IST', '', 'paludisme')).toHaveLength(1)
    expect(rechercherFiches('Arabe', 'CI', 'الباء')).toHaveLength(1)
  })

  it('ne renvoie rien pour un thème absent', () => {
    expect(rechercherFiches('Anglais', '5ème', 'poésie')).toHaveLength(0)
  })

  it('renvoie toute la base quand aucun critère', () => {
    expect(rechercherFiches('', '', '')).toHaveLength(fichesDatabase.length)
  })
})

describe('base de fiches', () => {
  it('couvre chaque niveau de l\'élémentaire', () => {
    for (const n of NIVEAUX) {
      expect(fichesDatabase.filter((f) => f.enTete.classe === n).length, n).toBeGreaterThanOrEqual(5)
    }
  })

  it('a des identifiants uniques et des fiches complètes', () => {
    const ids = fichesDatabase.map((f) => f.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const f of fichesDatabase) {
      expect(estFiche(f), f.id).toBe(true)
      expect(f.deroulement.length, f.id).toBeGreaterThanOrEqual(3)
      expect(f.elements.objectifSeance.length, f.id).toBeGreaterThan(20)
    }
  })

  it('a des durées de phases cohérentes avec la durée de la séance', () => {
    const minutes = (t: string) => Number(t.match(/\d+/)?.[0] ?? 0)
    for (const f of fichesDatabase) {
      const total = f.deroulement.reduce((s, p) => s + minutes(p.duree), 0)
      expect(total, f.id).toBe(minutes(f.enTete.duree))
    }
  })

  it('utilise des disciplines enseignées au niveau concerné', () => {
    for (const f of fichesDatabase.filter((x) => NIVEAUX.includes(x.enTete.classe as (typeof NIVEAUX)[number]))) {
      expect(disciplinesDuNiveau(f.enTete.classe).map((d) => d.nom), f.id).toContain(f.enTete.discipline)
    }
  })

  it('affiche les fiches en arabe de droite à gauche', () => {
    const arabes = fichesDatabase.filter((f) => f.enTete.discipline === 'Arabe')
    expect(arabes.length).toBeGreaterThan(0)
    for (const f of arabes) expect(directionFiche(f)).toBe('rtl')
    expect(directionFiche(fichesDatabase[0])).toBe('ltr')
  })

  it('trie du CI au CM2 puis les autres classes', () => {
    const classes = trierFiches(fichesDatabase).map((f) => f.enTete.classe)
    expect(classes[0]).toBe('CI')
    expect(classes.indexOf('CM2')).toBeLessThan(classes.indexOf('4ème'))
  })
})

describe('mise en forme', () => {
  it('produit un texte sans marqueurs Markdown', () => {
    for (const f of fichesDatabase) expect(ficheEnTexte(f)).not.toContain('**')
  })

  it('prend l\'activité comme titre, sinon l\'objectif', () => {
    expect(titreFiche(fichesDatabase.find((f) => f.id === 'cm1-maths-fractions')!)).toBe('Les fractions simples')
    expect(titreFiche(fichesDatabase[0])).toBe(fichesDatabase[0].elements.objectifApprentissage)
  })

  it('propose une fiche vierge au format APC', () => {
    const v = ficheVide('CM1')
    expect(v.enTete.classe).toBe('CM1')
    expect(v.deroulement.map((p) => p.nom)).toContain('Synthèse')
    expect(estFiche(v)).toBe(true)
  })

  it('rejette les objets qui ne sont pas des fiches', () => {
    expect(estFiche(null)).toBe(false)
    expect(estFiche({ enTete: {} })).toBe(false)
    expect(estFiche('fiche')).toBe(false)
  })
})

describe('enregistrement d\'une fiche saisie', () => {
  const remplie = () => {
    const f = ficheVide('CM1')
    f.enTete.discipline = 'Mathématiques'
    f.elements.objectifApprentissage = 'Additionner des fractions'
    return f
  }

  it('refuse une fiche dont toutes les phases ont été vidées', () => {
    const f = remplie()
    f.deroulement = f.deroulement.map((p) => ({ ...p, nom: '  ', description: '' }))
    expect(preparerEnregistrement(f)).toBeNull()
  })

  it('garde les phases remplies et retire les vides', () => {
    const f = remplie()
    f.deroulement[1] = { nom: '', duree: '', description: '' }
    f.exercices = [{ enonce: 'Calcule 1/2 + 1/4' }, { enonce: ' ' }]
    const r = preparerEnregistrement(f)
    expect(r?.deroulement).toHaveLength(3)
    expect(r?.exercices).toHaveLength(1)
  })

  it('refuse toujours une fiche sans discipline', () => {
    const f = remplie()
    f.enTete.discipline = ''
    expect(preparerEnregistrement(f)).toBeNull()
  })
})
