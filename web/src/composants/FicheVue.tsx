import { useState } from 'react'
import { directionFiche, ficheEnTexte, titreFiche, type FichePedagogique } from '../fiches'
import { telechargerWord } from '../export'

/** Rend les segments **texte** en gras et les retours à la ligne en paragraphes. */
export function TexteRiche({ texte }: { texte: string }) {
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

interface Props {
  fiche: FichePedagogique
  onRetour: () => void
  onModifier: () => void
  onSupprimer?: () => void
  message?: string
}

export function FicheVue({ fiche, onRetour, onModifier, onSupprimer, message }: Props) {
  const [copie, setCopie] = useState<'ok' | 'echec' | null>(null)
  const [confirmer, setConfirmer] = useState(false)
  const [corriges, setCorriges] = useState(false)
  const { enTete: e, elements: el, deroulement, sectionsFinales: sf } = fiche
  const dir = directionFiche(fiche)

  const copier = async () => {
    try {
      await navigator.clipboard.writeText(ficheEnTexte(fiche))
      setCopie('ok')
    } catch {
      setCopie('echec')
    }
    setTimeout(() => setCopie(null), 2500)
  }

  return (
    <article className="fiche">
      <div className="actions no-print">
        <button className="secondaire" onClick={onRetour}>← Retour</button>
        <div className="actions-droite">
          <button className="secondaire" onClick={onModifier}>
            {fiche.source === 'base' ? 'Adapter cette fiche' : 'Modifier'}
          </button>
          <button className="secondaire" onClick={copier}>
            {copie === 'ok' ? '✓ Copiée' : copie === 'echec' ? 'Copie impossible' : 'Copier le texte'}
          </button>
          <button className="secondaire" onClick={() => telechargerWord(fiche)}>Word</button>
          <button onClick={() => window.print()}>Imprimer / PDF</button>
        </div>
      </div>

      {message && <p className="info no-print" role="status">{message}</p>}
      {fiche.generePar && (
        <p className="avertissement no-print">
          Fiche proposée par l'IA ({fiche.generePar}). Relisez-la et adaptez-la à votre classe avant de l'utiliser.
        </p>
      )}

      <header className="fiche-titre">
        <p className="surtitre">Fiche pédagogique · {e.classe} · {e.discipline}</p>
        <h2 dir={dir}>{titreFiche(fiche)}</h2>
      </header>

      <div dir={dir} className={dir === 'rtl' ? 'rtl' : undefined}>
        <section>
          <h3>En-tête</h3>
          <dl className="entete">
            <div><dt>Classe</dt><dd dir="auto">{e.classe}</dd></div>
            <div><dt>Discipline</dt><dd dir="auto">{e.discipline}</dd></div>
            <div><dt>Domaine</dt><dd dir="auto">{e.domaine}</dd></div>
            {e.sousDomaine && <div><dt>Sous-domaine</dt><dd dir="auto">{e.sousDomaine}</dd></div>}
            {e.activite && <div><dt>Activité / Titre</dt><dd dir="auto">{e.activite}</dd></div>}
            <div><dt>Durée</dt><dd dir="auto">{e.duree}</dd></div>
            <div><dt>Effectif</dt><dd dir="auto">{e.effectif}</dd></div>
            <div><dt>Semaine/Séance</dt><dd dir="auto">{e.semaine}</dd></div>
          </dl>
        </section>

        <section>
          <h3>Éléments pédagogiques</h3>
          <ol className="elements">
            <li><strong><bdi>Compétence de base (CB) :</bdi></strong> <bdi>{el.competenceDeBase}</bdi></li>
            <li><strong><bdi>Palier de compétence :</bdi></strong> <bdi>{el.palierDeCompetence}</bdi></li>
            <li><strong><bdi>Objectif d'apprentissage (OA) :</bdi></strong> <bdi>{el.objectifApprentissage}</bdi></li>
            <li><strong><bdi>Objectif de séance (OS) :</bdi></strong> <bdi>{el.objectifSeance}</bdi></li>
            {el.contenus && <li><strong><bdi>Contenus :</bdi></strong> <bdi>{el.contenus}</bdi></li>}
            <li><strong><bdi>Prérequis :</bdi></strong> <bdi>{el.prerequis}</bdi></li>
            <li>
              <strong><bdi>Moyens :</bdi></strong>
              <ul>
                <li><bdi>Matériel :</bdi> <bdi>{el.materiel}</bdi></li>
                <li><bdi>Documentation :</bdi> <bdi>{el.documentation}</bdi></li>
              </ul>
            </li>
          </ol>
        </section>

        {fiche.vocabulaire && fiche.vocabulaire.length > 0 && (
          <section>
            <h3>Vocabulaire</h3>
            <p className="vocabulaire">{fiche.vocabulaire.map((v) => <span key={v} className="etiquette claire" dir="auto">{v}</span>)}</p>
          </section>
        )}

        {fiche.situationDepart && (
          <section>
            <h3>Situation de départ</h3>
            <div className="encadre"><TexteRiche texte={fiche.situationDepart} /></div>
          </section>
        )}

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
                    <td className="duree" dir="auto">{p.duree}</td>
                    <td><TexteRiche texte={p.description} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {fiche.synthese && (
          <section>
            <h3>Synthèse / trace écrite</h3>
            <div className="encadre synthese"><TexteRiche texte={fiche.synthese} /></div>
          </section>
        )}

        {fiche.exercices && fiche.exercices.length > 0 && (
          <section>
            <div className="titre-section">
              <h3>Exercices d'évaluation</h3>
              <button className="lien no-print" onClick={() => setCorriges((c) => !c)}>
                {corriges ? 'Masquer les corrigés' : 'Afficher les corrigés'}
              </button>
            </div>
            <ol className="exercices">
              {fiche.exercices.map((ex, i) => (
                <li key={i}>
                  <TexteRiche texte={ex.enonce} />
                  {corriges && ex.corrige && <div className="corrige"><strong>Corrigé :</strong> <TexteRiche texte={ex.corrige} /></div>}
                </li>
              ))}
            </ol>
          </section>
        )}

        <section>
          <h3>Sections finales</h3>
          <ul className="finales">
            <li><strong><bdi>Remédiation :</bdi></strong> <bdi>{sf.remediation}</bdi></li>
            <li><strong><bdi>Prolongement/Devoir :</bdi></strong> <bdi>{sf.prolongement}</bdi></li>
            <li><strong><bdi>Bilan/Observations :</bdi></strong> <TexteRiche texte={sf.bilan} /></li>
          </ul>
        </section>
      </div>

      {onSupprimer && (
        <div className="zone-suppression no-print">
          {confirmer ? (
            <>
              <span>Supprimer définitivement cette fiche de « Mes fiches » ?</span>
              <button className="danger" onClick={onSupprimer}>Oui, supprimer</button>
              <button className="secondaire" onClick={() => setConfirmer(false)}>Annuler</button>
            </>
          ) : (
            <button className="lien danger-lien" onClick={() => setConfirmer(true)}>Supprimer cette fiche</button>
          )}
        </div>
      )}
    </article>
  )
}
