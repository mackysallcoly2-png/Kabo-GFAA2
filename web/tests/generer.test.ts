import { afterEach, describe, expect, it, vi } from 'vitest'
import { construireConsigne, extraireJson, lireDemande, traiterGeneration, validerFiche, type DemandeGeneration } from '../api/generer.ts'

const demande: DemandeGeneration = { classe: 'CE2', discipline: 'Mathématiques', theme: 'La monnaie', duree: '40 minutes', effectif: '48 élèves' }

const ficheIa = {
  enTete: { discipline: 'Mathématiques', domaine: 'Mathématiques', sousDomaine: 'Activités de mesure', activite: 'La monnaie', classe: 'CE2', duree: '40 minutes', effectif: '… élèves', semaine: '…', langue: 'fr' },
  elements: {
    competenceDeBase: 'CB', palierDeCompetence: 'Palier', objectifApprentissage: 'Utiliser la monnaie',
    objectifSeance: "À la fin de la séance, l'élève doit être capable de rendre la monnaie.", contenus: 'Pièces', prerequis: 'Addition',
    materiel: 'Pièces', documentation: 'Guide',
  },
  deroulement: [
    { nom: 'Mise en situation', duree: '5 min', description: '**Enseignant** : …<br>**Élèves** : …' },
    { nom: 'Analyse', duree: '15 min', description: '**Enseignant** : …\n**Élèves** : …' },
    { nom: 'Synthèse', duree: '5 min', description: '…' },
    { nom: 'Évaluation', duree: '15 min', description: '…' },
  ],
  sectionsFinales: { remediation: 'R', prolongement: 'P', bilan: 'B' },
}

const requete = (corps: unknown, entetes: Record<string, string> = {}) =>
  new Request('http://test/api/generer', { method: 'POST', headers: { 'content-type': 'application/json', ...entetes }, body: JSON.stringify(corps) })

afterEach(() => vi.unstubAllGlobals())

describe('lecture de la demande', () => {
  it('exige classe, discipline et thème', () => {
    expect(() => lireDemande({ classe: 'CE1' })).toThrow(/minimum/)
    expect(() => lireDemande(null)).toThrow()
  })

  it('tronque les champs trop longs et normalise langue et fournisseur', () => {
    const d = lireDemande({ classe: 'CM1', discipline: 'Arabe', theme: 'x'.repeat(1000), langue: 'xx', fournisseur: 'autre' })
    expect(d.theme.length).toBe(200)
    expect(d.langue).toBe('fr')
    expect(d.fournisseur).toBeUndefined()
  })
})

describe('consigne envoyée à l\'IA', () => {
  it('contient les données de la leçon et la démarche APC', () => {
    const c = construireConsigne(demande)
    expect(c).toContain('CE2')
    expect(c).toContain('La monnaie')
    expect(c).toContain('Mise en situation')
    expect(c).toContain('francs CFA')
  })

  it('demande un contenu en arabe pour la discipline Arabe', () => {
    expect(construireConsigne({ ...demande, discipline: 'Arabe', langue: 'ar' })).toMatch(/en arabe/)
  })
})

describe('lecture de la réponse', () => {
  it('extrait le JSON entouré de texte ou de balises Markdown', () => {
    expect(extraireJson('Voici :\n```json\n{"a":1}\n```')).toEqual({ a: 1 })
    expect(() => extraireJson('pas de json')).toThrow()
    expect(() => extraireJson('{"a":')).toThrow()
  })

  it('complète la fiche avec la demande et nettoie les <br>', () => {
    const f = validerFiche(ficheIa, demande)
    expect(f.enTete.effectif).toBe('48 élèves')
    expect(f.enTete.classe).toBe('CE2')
    expect(f.deroulement[0].description).not.toContain('<br>')
  })

  it('rejette une fiche sans objectifs ou sans déroulement', () => {
    expect(() => validerFiche({ ...ficheIa, elements: {} }, demande)).toThrow(/objectifs/)
    expect(() => validerFiche({ ...ficheIa, deroulement: [] }, demande)).toThrow(/déroulement/)
  })
})

describe('point d\'entrée POST', () => {
  it('répond 503 sans aucune clé configurée', async () => {
    const rep = await traiterGeneration(requete(demande), {})
    expect(rep.status).toBe(503)
  })

  it('exige le code d\'accès quand il est configuré', async () => {
    const env = { GEMINI_API_KEY: 'k', KABO_CODE_ACCES: 'keur-massar' }
    expect((await traiterGeneration(requete(demande), env)).status).toBe(401)
    expect((await traiterGeneration(requete(demande, { 'x-kabo-code': 'faux' }), env)).status).toBe(401)
  })

  it('répond 400 pour une demande incomplète', async () => {
    const rep = await traiterGeneration(requete({ classe: 'CE1' }), { GEMINI_API_KEY: 'k' })
    expect(rep.status).toBe(400)
  })

  it('génère avec Gemini sans exposer la clé dans l\'URL', async () => {
    const fetchMock = vi.fn(async () =>
      Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(ficheIa) }] } }] }),
    )
    vi.stubGlobal('fetch', fetchMock)
    const rep = await traiterGeneration(requete(demande), { GEMINI_API_KEY: 'cle-secrete' })
    const json = (await rep.json()) as { fournisseur: string; fiche: typeof ficheIa }
    expect(rep.status).toBe(200)
    expect(json.fournisseur).toBe('gemini')
    expect(json.fiche.elements.objectifApprentissage).toBe('Utiliser la monnaie')
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).not.toContain('cle-secrete')
    expect((init.headers as Record<string, string>)['x-goog-api-key']).toBe('cle-secrete')
  })

  it('utilise Claude quand il est demandé et configuré', async () => {
    const fetchMock = vi.fn(async () => Response.json({ content: [{ type: 'text', text: JSON.stringify(ficheIa) }], stop_reason: 'end_turn' }))
    vi.stubGlobal('fetch', fetchMock)
    const rep = await traiterGeneration(requete({ ...demande, fournisseur: 'claude' }), { GEMINI_API_KEY: 'g', ANTHROPIC_API_KEY: 'a' })
    expect(rep.status).toBe(200)
    expect(((await rep.json()) as { fournisseur: string }).fournisseur).toBe('claude')
    expect((fetchMock.mock.calls[0] as unknown as [string])[0]).toBe('https://api.anthropic.com/v1/messages')
  })

  it('se rabat sur le fournisseur configuré', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ content: [{ type: 'text', text: JSON.stringify(ficheIa) }] })))
    const rep = await traiterGeneration(requete({ ...demande, fournisseur: 'gemini' }), { ANTHROPIC_API_KEY: 'a' })
    expect(((await rep.json()) as { fournisseur: string }).fournisseur).toBe('claude')
  })

  it('traduit les erreurs du fournisseur en message clair', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: { message: 'quota' } }, { status: 429 })))
    const rep = await traiterGeneration(requete(demande), { GEMINI_API_KEY: 'k' })
    expect(rep.status).toBe(429)
    expect(((await rep.json()) as { erreur: string }).erreur).toMatch(/Quota/)
  })
})

describe('clés API', () => {
  it('nettoie les clés collées avec espaces ou guillemets', async () => {
    const { nettoyerCle } = await import('../api/generer.ts')
    expect(nettoyerCle('  "AIzaXYZ"\n')).toBe('AIzaXYZ')
    expect(nettoyerCle(undefined)).toBe('')
    expect(nettoyerCle('GEMINI_API_KEY="AIzaXYZ"')).toBe('AIzaXYZ')
    expect(nettoyerCle('ANTHROPIC_API_KEY = sk-ant-abc')).toBe('sk-ant-abc')
    expect(nettoyerCle('Bearer sk-ant-abc')).toBe('sk-ant-abc')
  })

  it('explique une clé refusée sans la révéler', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ error: { message: 'API key not valid. Please pass a valid API key.' } }, { status: 400 })))
    const rep = await traiterGeneration(requete(demande), { GEMINI_API_KEY: 'sk-ant-secret123' })
    const { erreur } = (await rep.json()) as { erreur: string }
    expect(rep.status).toBe(500)
    expect(erreur).toMatch(/inversées/)
    expect(erreur).not.toContain('secret123')
    expect(erreur).not.toMatch(/sur Vercel/)
  })

  it('envoie la clé nettoyée au fournisseur', async () => {
    const fetchMock = vi.fn(async () => Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(ficheIa) }] } }] }))
    vi.stubGlobal('fetch', fetchMock)
    await traiterGeneration(requete(demande), { GEMINI_API_KEY: ' "AIzaPropre" ' })
    const init = (fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1]
    expect((init.headers as Record<string, string>)['x-goog-api-key']).toBe('AIzaPropre')
  })
})

describe('noms de variables des clés', () => {
  it('préfère la valeur au bon format, quel que soit le nom', async () => {
    const { cleDe, fournisseursDisponibles } = await import('../api/generer.ts')
    const env = { GEMINI_API_KEY: 'mauvaise', kabo_gfaa2_gemini_key: 'AIzaBonne', ANTHROPIC_API_KEY: 'x', kabo_gfaa2_claude_key: 'sk-ant-bonne' }
    expect(cleDe('gemini', env)).toBe('AIzaBonne')
    expect(cleDe('claude', env)).toBe('sk-ant-bonne')
    expect(cleDe('gemini', { kabo_gfaa2_gemini_key: 'AIzaSeule' })).toBe('AIzaSeule')
    expect(fournisseursDisponibles({})).toEqual({ gemini: false, claude: false })
  })
})
