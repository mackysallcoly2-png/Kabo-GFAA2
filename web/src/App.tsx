import { useEffect, useMemo, useState } from 'react'
import type { FichePedagogique } from './fiches'
import { ficheEnTexte, fichesDatabase, identifiant, rechercherFiches } from './fiches'

/** Rend les segments **texte** en gras et les retours à la ligne en paragraphes. */
function TexteRiche({ texte }: { texte: string }) {
  return (
    <>
      {texte.split('\n').map((ligne, i) => (
        <p key={i}>
          {ligne.split('**').map((morceau, j) => (j % 2 === 1 ? <strong key={j}>{morceau}</strong> : morceau))}
        </p>
      ))}
    </>
  )
}

function lireHash(): string | null {
  const m = window.location.hash.match(/^#\/fiche\/(.+)$/)
  return m ? decodeURIComponent(m[1]) : null
}

function FicheVue({ fiche, onRetour }: { fiche: FichePedagogique; onRetour: () => void }) {
  const [copie, setCopie] = useState(false)
  const { enTete: e, elements: el, deroulement, sectionsFinales: sf } = fiche

  const copier = async () => {
    try {
      await navigator.clipboard.writeText(ficheEnTexte(fiche))
      setCopie(true)
      setTimeout(() => setCopie(false), 2000)
    } catch {
      setCopie(false)
    }
  }

  return (
    <article className="fiche">
      <div className="actions no-print">
        <button className="secondaire" onClick={onRetour}>← Retour</button>
        <div className="actions-droite">
          <button className="secondaire" onClick={copier}>{copie ? '✓ Copiée' : 'Copier le texte'}</button>
          <button onClick={() => window.print()}>Imprimer / PDF</button>
        </div>
      </div>

      <header className="fiche-titre">
        <p className="surtitre">Fiche pédagogique</p>
        <h2>{el.objectifApprentissage}</h2>
      </header>

      <section>
        <h3>En-tête</h3>
        <dl className="entete">
          <div><dt>Discipline</dt><dd>{e.discipline}</dd></div>
          <div><dt>Domaine</dt><dd>{e.domaine}</dd></div>
          {e.sousDomaine && <div><dt>Sous-domaine</dt><dd>{e.sousDomaine}</dd></div>}
          <div><dt>Classe</dt><dd>{e.classe}</dd></div>
          <div><dt>Durée</dt><dd>{e.duree}</dd></div>
          <div><dt>Effectif</dt><dd>{e.effectif}</dd></div>
          <div><dt>Semaine/Séance</dt><dd>{e.semaine}</dd></div>
        </dl>
      </section>

      <section>
        <h3>Éléments pédagogiques</h3>
        <ol className="elements">
          <li><strong>Compétence de base (CB) :</strong> {el.competenceDeBase}</li>
          <li><strong>Palier de compétence :</strong> {el.palierDeCompetence}</li>
          <li><strong>Objectif d'apprentissage (OA) :</strong> {el.objectifApprentissage}</li>
          <li><strong>Objectif de séance (OS) :</strong> {el.objectifSeance}</li>
          <li><strong>Prérequis :</strong> {el.prerequis}</li>
          <li>
            <strong>Moyens :</strong>
            <ul>
              <li>Matériel : {el.materiel}</li>
              <li>Documentation : {el.documentation}</li>
            </ul>
          </li>
        </ol>
      </section>

      <section>
        <h3>Déroulement</h3>
        <div className="table-defilante">
          <table>
            <thead>
              <tr><th>Phase</th><th>Durée</th><th>Activités : rôle de l'enseignant / rôle de l'élève</th></tr>
            </thead>
            <tbody>
              {deroulement.map((p, i) => (
                <tr key={i}>
                  <td className="phase">{p.nom}</td>
                  <td className="duree">{p.duree}</td>
                  <td><TexteRiche texte={p.description} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h3>Sections finales</h3>
        <ul className="finales">
          <li><strong>Remédiation :</strong> {sf.remediation}</li>
          <li><strong>Prolongement/Devoir :</strong> {sf.prolongement}</li>
          <li><strong>Bilan/Observations :</strong> {sf.bilan}</li>
        </ul>
      </section>
    </article>
  )
}

export default function App() {
  const [discipline, setDiscipline] = useState('')
  const [classe, setClasse] = useState('')
  const [theme, setTheme] = useState('')
  const [ficheId, setFicheId] = useState<string | null>(lireHash())

  useEffect(() => {
    const surChangement = () => setFicheId(lireHash())
    window.addEventListener('hashchange', surChangement)
    return () => window.removeEventListener('hashchange', surChangement)
  }, [])

  const disciplines = useMemo(() => [...new Set(fichesDatabase.map((f) => f.enTete.discipline))], [])
  const classes = useMemo(() => [...new Set(fichesDatabase.map((f) => f.enTete.classe))], [])
  const resultats = rechercherFiches(discipline, classe, theme)
  const ficheOuverte = ficheId ? fichesDatabase.find((f) => identifiant(f) === ficheId) : undefined

  const ouvrir = (f: FichePedagogique) => {
    window.location.hash = `#/fiche/${encodeURIComponent(identifiant(f))}`
    window.scrollTo(0, 0)
  }
  const retour = () => {
    window.location.hash = ''
  }

  return (
    <div className="page">
      <header className="bandeau no-print">
        <div className="drapeau" aria-hidden="true"><span /><span /><span /></div>
        <div>
          <h1>Kabo GFAA</h1>
          <p>Agent pédagogique sénégalais · Générateur de fiches</p>
        </div>
      </header>

      <main>
        {ficheOuverte ? (
          <FicheVue fiche={ficheOuverte} onRetour={retour} />
        ) : (
          <>
            {ficheId && <p className="alerte">Cette fiche n'existe pas ou a été retirée.</p>}
            <form className="recherche" onSubmit={(ev) => ev.preventDefault()}>
              <h2>Nouvelle fiche</h2>
              <div className="champs">
                <label>
                  Discipline
                  <input list="liste-disciplines" value={discipline} onChange={(ev) => setDiscipline(ev.target.value)} placeholder="ex. : Mathématiques" />
                  <datalist id="liste-disciplines">{disciplines.map((d) => <option key={d} value={d} />)}</datalist>
                </label>
                <label>
                  Classe
                  <input list="liste-classes" value={classe} onChange={(ev) => setClasse(ev.target.value)} placeholder="ex. : 4ème" />
                  <datalist id="liste-classes">{classes.map((c) => <option key={c} value={c} />)}</datalist>
                </label>
                <label className="large">
                  Thème
                  <input value={theme} onChange={(ev) => setTheme(ev.target.value)} placeholder="ex. : Pythagore" />
                </label>
              </div>
              {(discipline || classe || theme) && (
                <button type="button" className="lien" onClick={() => { setDiscipline(''); setClasse(''); setTheme('') }}>
                  Effacer les critères
                </button>
              )}
            </form>

            <section className="resultats">
              <h2>
                {resultats.length === 0
                  ? 'Aucune fiche trouvée'
                  : `${resultats.length} fiche${resultats.length > 1 ? 's' : ''} disponible${resultats.length > 1 ? 's' : ''}`}
              </h2>
              {resultats.length === 0 && (
                <p className="vide">Aucune fiche ne correspond à ces critères. Essayez un autre mot du thème ou effacez un critère.</p>
              )}
              <ul className="cartes">
                {resultats.map((f) => (
                  <li key={identifiant(f)}>
                    <button className="carte" onClick={() => ouvrir(f)}>
                      <span className="etiquettes">
                        <span className="etiquette">{f.enTete.discipline}</span>
                        <span className="etiquette claire">{f.enTete.classe}</span>
                        <span className="etiquette claire">{f.enTete.duree}</span>
                      </span>
                      <span className="carte-titre">{f.elements.objectifApprentissage}</span>
                      <span className="carte-domaine">{f.enTete.domaine} · Semaine {f.enTete.semaine}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </main>

      <footer className="no-print">Kabo GFAA · {fichesDatabase.length} fiches dans la base</footer>
    </div>
  )
}
