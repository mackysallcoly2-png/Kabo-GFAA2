import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const lire = (chemin: string) => readFileSync(fileURLToPath(new URL(chemin, import.meta.url)), 'utf-8')

describe('synchronisation web / Android', () => {
  it('utilise exactement la même base de fiches', () => {
    // Après modification de web/src/data/fiches.json, copiez-le dans app/src/main/assets/
    // (ou lancez : python3 scripts/fiches_ceb.py).
    expect(lire('../../app/src/main/assets/fiches.json')).toBe(lire('../src/data/fiches.json'))
  })

  it('utilise exactement le même référentiel CEB', () => {
    // Régénéré par : python3 scripts/referentiel_ceb.py <KABO_FICHES_local_CEB_MOHEBS.html>
    expect(lire('../../app/src/main/assets/referentiel-ceb.json')).toBe(lire('../public/data/referentiel-ceb.json'))
  })
})
