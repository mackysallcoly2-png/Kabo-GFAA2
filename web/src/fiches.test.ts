import { describe, expect, it } from 'vitest'
import { ficheEnTexte, fichesDatabase, normaliserClasse, rechercherFiches } from './fiches'

describe('recherche de fiches', () => {
  it('ramène les écritures de classe à une forme unique', () => {
    expect(normaliserClasse('4ème')).toBe('4e')
    expect(normaliserClasse('4eme')).toBe('4e')
    expect(normaliserClasse(' 4 e ')).toBe('4e')
  })

  it('tolère accents, alias et pluriels', () => {
    expect(rechercherFiches('maths', '4e', 'Théorème de Pythagore')).toHaveLength(1)
    expect(rechercherFiches('francais', '3eme', 'subordonnées complétives')).toHaveLength(1)
    expect(rechercherFiches('English', '5 ème', 'chemin')).toHaveLength(1)
  })

  it('ne renvoie rien pour un thème absent', () => {
    expect(rechercherFiches('Anglais', '5ème', 'poésie')).toHaveLength(0)
  })

  it('renvoie toute la base quand aucun critère', () => {
    expect(rechercherFiches('', '', '')).toHaveLength(fichesDatabase.length)
  })

  it('produit un texte sans marqueurs Markdown', () => {
    expect(ficheEnTexte(fichesDatabase[0])).not.toContain('**')
  })
})
