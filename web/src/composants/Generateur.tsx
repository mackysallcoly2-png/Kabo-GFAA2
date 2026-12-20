import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { DUREE_PAR_DEFAUT, NIVEAUX, disciplinesDuNiveau, trouverDiscipline, type Niveau } from '../curriculum'
import { ErreurApi, genererFiche, lireEtatServeur, type EtatServeur, type Fournisseur } from '../api'
import { rechercherFiches, titreFiche, type FichePedagogique } from '../fiches'
import { ecrirePreferences, lirePreferences } from '../stockage'

interface Props {
  bibliotheque: FichePedagogique[]
  onFicheGeneree: (f: FichePedagogique) => void
  onOuvrir: (f: FichePedagogique) => void
  onNouvelleVierge: () => void
}

export function Generateur({ bibliotheque, onFicheGeneree, onOuvrir, onNouvelleVierge }: Props) {
  const prefs = useMemo(() => lirePreferences(), [])
  const [classe, setClasse] = useState<Niveau>('CE1')
  const [discipline, setDiscipline] = useState('Français')
  const [sousDomaine, setSousDomaine] = useState('')
  const [theme, setTheme] = useState('')
  const [duree, setDuree] = useState(DUREE_PAR_DEFAUT.CE1)
  const [effectif, setEffectif] = useState(prefs.effectif ?? '')
  const [semaine, setSemaine] = useState('')
  const [consignes, setConsignes] = useState('')
  const [fournisseur, setFournisseur] = useState<Fournisseur>(prefs.fournisseur ?? 'gemini')
  const [code, setCode] = useState(prefs.codeAcces ?? '')

  const [serveur, setServeur] = useState<EtatServeur | null | 'chargement'>('chargement')
  const [enCours, setEnCours] = useState(false)
  const [secondes, setSecondes] = useState(0)
  const [erreur, setErreur] = useState('')
  const annulation = useRef<AbortController | null>(null)

  useEffect(() => {
    let actif = true
    void lireEtatServeur().then((etat) => {
      if (actif) setServeur(etat)
    })
    return () => {
      actif = false
      annulation.current?.abort()
    }
  }, [])

  useEffect(() => {
    if (!enCours) return
    const t = setInterval(() => setSecondes((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [enCours])

  const disciplines = disciplinesDuNiveau(classe)
  const infoDiscipline = trouverDiscipline(discipline)
  const dispo = serveur && serveur !== 'chargement' ? serveur.fournisseurs : null
  const fournisseurEffectif: Fournisseur | null = dispo
    ? dispo[fournisseur] ? fournisseur : dispo.gemini ? 'gemini' : dispo.claude ? 'claude' : null
    : null
  const dejaDansLaBase = useMemo(
    () => (theme.trim().length > 2 ? rechercherFiches(discipline, classe, theme, bibliotheque).slice(0, 6) : []),
    [discipline, classe, theme, bibliotheque],
  )

  const changerClasse = (n: Niveau) => {
    setClasse(n)
    setDuree(DUREE_PAR_DEFAUT[n])
    if (!disciplinesDuNiveau(n).some((d) => d.nom === discipline)) {
      setDiscipline('Français')
      setSousDomaine('')
    }
  }

  const soumettre = async (ev: FormEvent) => {
    ev.preventDefault()
    if (!theme.trim()) {
      setErreur('Indiquez le thème ou le titre de la leçon.')
      return
    }
    setErreur('')
    setSecondes(0)
    setEnCours(true)
    ecrirePreferences({ fournisseur, codeAcces: code.trim() || undefined, effectif: effectif.trim() || undefined })
    const controle = new AbortController()
    annulation.current = controle
    try {
      const fiche = await genererFiche(
        {
          fournisseur: fournisseurEffectif ?? undefined,
          classe, discipline,
          domaine: infoDiscipline?.domaine,
          sousDomaine, theme: theme.trim(), duree, effectif, semaine,
          langue: infoDiscipline?.langue ?? 'fr',
          consignes: consignes.trim(),
        },
        code.trim() || undefined,
        controle.signal,
      )
      onFicheGeneree(fiche)
    } catch (err) {
      if ((err as Error).name === 'AbortError') return
      setErreur(err instanceof ErreurApi ? err.message : 'Une erreur inattendue est survenue. Réessayez.')
      if (err instanceof ErreurApi && err.codeRequis && serveur && serveur !== 'chargement') {
        setServeur({ ...serveur, codeRequis: true })
      }
    } finally {
      setEnCours(false)
      annulation.current = null
    }
  }

  const indisponible = serveur === null || (dispo && !dispo.gemini && !dispo.claude)

  return (
    <>
      <form className="recherche" onSubmit={soumettre}>
        <h2>Générer une fiche avec l'IA</h2>
        <p className="aide">Choisissez la classe, la discipline et le thème : l'IA rédige une fiche complète au format APC du CEB, que vous pourrez relire, modifier, imprimer ou télécharger en Word.</p>

        {serveur === 'chargement' && <p className="info">Vérification du service de génération…</p>}
        {indisponible && (
          <p className="avertissement">
            La génération par IA n'est pas disponible (pas de connexion ou clé API non configurée).
            Saisissez un thème : les fiches correspondantes de la bibliothèque hors ligne s'affichent ci-dessous. Vous pouvez aussi parcourir la <a href="#/bibliotheque">bibliothèque</a> ou <button type="button" className="lien en-ligne" onClick={onNouvelleVierge}>rédiger une fiche vierge</button>.
          </p>
        )}

        <div className="champs">
          <label>
            Classe
            <select value={classe} onChange={(ev) => changerClasse(ev.target.value as Niveau)} disabled={enCours}>
              {NIVEAUX.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <label>
            Discipline
            <select value={discipline} onChange={(ev) => { setDiscipline(ev.target.value); setSousDomaine('') }} disabled={enCours}>
              {disciplines.map((d) => <option key={d.nom} value={d.nom}>{d.nom}</option>)}
            </select>
          </label>
          <label>
            Sous-domaine / activité
            <select value={sousDomaine} onChange={(ev) => setSousDomaine(ev.target.value)} disabled={enCours} dir="auto">
              <option value="">(laisser l'IA choisir)</option>
              {infoDiscipline?.sousDomaines.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <label>
            Durée
            <input value={duree} onChange={(ev) => setDuree(ev.target.value)} disabled={enCours} />
          </label>
          <label className="large">
            Thème / titre de la leçon *
            <input
              dir="auto"
              value={theme}
              onChange={(ev) => setTheme(ev.target.value)}
              placeholder={infoDiscipline?.langue === 'ar' ? 'مثال: حرف التاء' : 'ex. : La multiplication par 10, le son [on], les saisons au Sénégal…'}
              disabled={enCours}
              required
            />
          </label>
          <label>
            Effectif
            <input value={effectif} onChange={(ev) => setEffectif(ev.target.value)} placeholder="ex. : 52 élèves" disabled={enCours} />
          </label>
          <label>
            Semaine / séance
            <input value={semaine} onChange={(ev) => setSemaine(ev.target.value)} placeholder="ex. : Semaine N°12" disabled={enCours} />
          </label>
          <label className="large">
            Consignes particulières (facultatif)
            <textarea
              rows={2}
              value={consignes}
              onChange={(ev) => setConsignes(ev.target.value)}
              placeholder="ex. : classe multigrade, travail de groupe, prévoir une situation avec le marché local…"
              disabled={enCours}
            />
          </label>
        </div>

        {dispo && dispo.gemini && dispo.claude && (
          <fieldset className="choix-ia" disabled={enCours}>
            <legend>Moteur d'IA</legend>
            <label className="radio"><input type="radio" checked={fournisseur === 'gemini'} onChange={() => setFournisseur('gemini')} /> Google Gemini</label>
            <label className="radio"><input type="radio" checked={fournisseur === 'claude'} onChange={() => setFournisseur('claude')} /> Claude (Anthropic)</label>
          </fieldset>
        )}

        {serveur && serveur !== 'chargement' && serveur.codeRequis && (
          <label className="code-acces">
            Code d'accès de l'école
            <input type="password" autoComplete="off" value={code} onChange={(ev) => setCode(ev.target.value)} disabled={enCours} />
          </label>
        )}

        {erreur && <p className="alerte" role="alert">{erreur}</p>}

        <div className="actions bas">
          {enCours ? (
            <>
              <span className="progression" role="status"><span className="roue" aria-hidden="true" /> Rédaction de la fiche en cours… {secondes} s</span>
              <button type="button" className="secondaire" onClick={() => annulation.current?.abort()}>Annuler</button>
            </>
          ) : (
            <>
              <button type="button" className="secondaire" onClick={onNouvelleVierge}>Fiche vierge</button>
              <button type="submit" disabled={!!indisponible || serveur === 'chargement'}>Générer la fiche</button>
            </>
          )}
        </div>
      </form>

      {dejaDansLaBase.length > 0 && !enCours && (
        <section className="resultats">
          <h2>Déjà disponible dans la bibliothèque (sans internet)</h2>
          <ul className="cartes">
            {dejaDansLaBase.map((f) => (
              <li key={f.id}>
                <button className="carte" onClick={() => onOuvrir(f)}>
                  <span className="carte-titre" dir="auto">{titreFiche(f)}</span>
                  <span className="carte-domaine">{f.enTete.classe} · {f.enTete.discipline}{f.enTete.sousDomaine ? ` · ${f.enTete.sousDomaine}` : ''}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
