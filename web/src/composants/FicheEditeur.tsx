import { useState, type FormEvent } from 'react'
import { NIVEAUX } from '../curriculum'
import type { ElementsPedagogiques, EnTete, FichePedagogique, SectionsFinales } from '../fiches'

interface Props {
  initiale: FichePedagogique
  onEnregistrer: (f: FichePedagogique) => void
  onAnnuler: () => void
  erreur?: string
}

const ENTETE: [keyof EnTete, string][] = [
  ['discipline', 'Discipline'], ['domaine', 'Domaine'], ['sousDomaine', 'Sous-domaine'], ['activite', 'Activité / Titre de la leçon'],
  ['duree', 'Durée'], ['effectif', 'Effectif'], ['semaine', 'Semaine / Séance'],
]
const ELEMENTS: [keyof ElementsPedagogiques, string][] = [
  ['competenceDeBase', 'Compétence de base (CB)'], ['palierDeCompetence', 'Palier de compétence'],
  ['objectifApprentissage', "Objectif d'apprentissage (OA)"], ['objectifSeance', 'Objectif de séance (OS)'],
  ['contenus', 'Contenus'], ['prerequis', 'Prérequis'], ['materiel', 'Matériel'], ['documentation', 'Documentation'],
]
const FINALES: [keyof SectionsFinales, string][] = [
  ['remediation', 'Remédiation'], ['prolongement', 'Prolongement / Devoir'], ['bilan', 'Bilan / Observations'],
]

export function FicheEditeur({ initiale, onEnregistrer, onAnnuler, erreur }: Props) {
  const [f, setF] = useState<FichePedagogique>(() => structuredClone(initiale))
  const [manque, setManque] = useState(false)
  const dir = f.enTete.langue === 'ar' ? 'rtl' : 'ltr'

  const majEnTete = (cle: keyof EnTete, v: string) => setF((x) => ({ ...x, enTete: { ...x.enTete, [cle]: v } }))
  const majElements = (cle: keyof ElementsPedagogiques, v: string) => setF((x) => ({ ...x, elements: { ...x.elements, [cle]: v } }))
  const majFinales = (cle: keyof SectionsFinales, v: string) => setF((x) => ({ ...x, sectionsFinales: { ...x.sectionsFinales, [cle]: v } }))
  const majPhase = (i: number, cle: 'nom' | 'duree' | 'description', v: string) =>
    setF((x) => ({ ...x, deroulement: x.deroulement.map((p, j) => (j === i ? { ...p, [cle]: v } : p)) }))
  const majExercice = (i: number, cle: 'enonce' | 'corrige', v: string) =>
    setF((x) => ({ ...x, exercices: (x.exercices ?? []).map((e, j) => (j === i ? { ...e, [cle]: v } : e)) }))
  const deplacer = (i: number, sens: -1 | 1) =>
    setF((x) => {
      const d = [...x.deroulement]
      const j = i + sens
      if (j < 0 || j >= d.length) return x
      ;[d[i], d[j]] = [d[j], d[i]]
      return { ...x, deroulement: d }
    })

  const soumettre = (ev: FormEvent) => {
    ev.preventDefault()
    if (!f.enTete.discipline.trim() || !f.elements.objectifApprentissage.trim() || f.deroulement.length === 0) {
      setManque(true)
      return
    }
    onEnregistrer({
      ...f,
      deroulement: f.deroulement.filter((p) => p.nom.trim() || p.description.trim()),
      exercices: (f.exercices ?? []).filter((e) => e.enonce.trim()),
    })
  }

  return (
    <form className="fiche editeur" onSubmit={soumettre}>
      <div className="actions">
        <button type="button" className="secondaire" onClick={onAnnuler}>Annuler</button>
        <button type="submit">Enregistrer dans Mes fiches</button>
      </div>
      {initiale.source === 'base' && (
        <p className="info">Vous adaptez une fiche de la bibliothèque : une copie sera enregistrée dans « Mes fiches », l'original reste intact.</p>
      )}
      {manque && <p className="alerte">Renseignez au minimum la discipline, l'objectif d'apprentissage et une phase du déroulement.</p>}
      {erreur && <p className="alerte">{erreur}</p>}

      <section>
        <h3>En-tête</h3>
        <div className="champs">
          <label>
            Classe
            <select value={f.enTete.classe} onChange={(ev) => majEnTete('classe', ev.target.value)}>
              {[...new Set([...NIVEAUX, f.enTete.classe])].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <label>
            Langue du contenu
            <select value={f.enTete.langue ?? 'fr'} onChange={(ev) => majEnTete('langue', ev.target.value)}>
              <option value="fr">Français</option>
              <option value="ar">Arabe (de droite à gauche)</option>
              <option value="en">Anglais</option>
              <option value="wo">Wolof</option>
              <option value="ff">Pulaar</option>
              <option value="srr">Seereer</option>
            </select>
          </label>
          {ENTETE.map(([cle, label]) => (
            <label key={cle} className={cle === 'activite' ? 'large' : undefined}>
              {label}
              <input dir="auto" value={(f.enTete[cle] as string | undefined) ?? ''} onChange={(ev) => majEnTete(cle, ev.target.value)} />
            </label>
          ))}
        </div>
      </section>

      <section>
        <h3>Éléments pédagogiques</h3>
        <div className="champs une-colonne">
          {ELEMENTS.map(([cle, label]) => (
            <label key={cle}>
              {label}
              <textarea dir={dir} rows={2} value={f.elements[cle] ?? ''} onChange={(ev) => majElements(cle, ev.target.value)} />
            </label>
          ))}
        </div>
      </section>

      <section>
        <h3>Situation de départ</h3>
        <textarea dir={dir} rows={3} value={f.situationDepart ?? ''} onChange={(ev) => setF((x) => ({ ...x, situationDepart: ev.target.value }))} aria-label="Situation de départ" />
      </section>

      <section>
        <h3>Déroulement</h3>
        <p className="aide">Astuce : écrivez « **Enseignant** : … » puis « **Élèves** : … » sur deux lignes ; le texte entre ** ** apparaît en gras.</p>
        {f.deroulement.map((p, i) => (
          <fieldset key={i} className="phase-edition">
            <legend>Phase {i + 1}</legend>
            <div className="champs">
              <label>Nom de la phase<input dir="auto" value={p.nom} onChange={(ev) => majPhase(i, 'nom', ev.target.value)} /></label>
              <label>Durée<input dir="auto" value={p.duree} onChange={(ev) => majPhase(i, 'duree', ev.target.value)} /></label>
              <label className="large">
                Activités
                <textarea dir={dir} rows={5} value={p.description} onChange={(ev) => majPhase(i, 'description', ev.target.value)} />
              </label>
            </div>
            <div className="boutons-phase">
              <button type="button" className="secondaire petit" onClick={() => deplacer(i, -1)} disabled={i === 0}>↑ Monter</button>
              <button type="button" className="secondaire petit" onClick={() => deplacer(i, 1)} disabled={i === f.deroulement.length - 1}>↓ Descendre</button>
              <button
                type="button"
                className="secondaire petit"
                onClick={() => setF((x) => ({ ...x, deroulement: x.deroulement.filter((_, j) => j !== i) }))}
                disabled={f.deroulement.length <= 1}
              >
                Retirer
              </button>
            </div>
          </fieldset>
        ))}
        <button
          type="button"
          className="secondaire"
          onClick={() => setF((x) => ({ ...x, deroulement: [...x.deroulement, { nom: '', duree: '', description: '**Enseignant** : \n**Élèves** : ' }] }))}
        >
          + Ajouter une phase
        </button>
      </section>

      <section>
        <h3>Synthèse / trace écrite</h3>
        <textarea dir={dir} rows={3} value={f.synthese ?? ''} onChange={(ev) => setF((x) => ({ ...x, synthese: ev.target.value }))} aria-label="Synthèse" />
      </section>

      <section>
        <h3>Exercices d'évaluation</h3>
        {(f.exercices ?? []).map((ex, i) => (
          <fieldset key={i} className="phase-edition">
            <legend>Exercice {i + 1}</legend>
            <div className="champs une-colonne">
              <label>Énoncé<textarea dir={dir} rows={2} value={ex.enonce} onChange={(ev) => majExercice(i, 'enonce', ev.target.value)} /></label>
              <label>Corrigé<textarea dir={dir} rows={2} value={ex.corrige ?? ''} onChange={(ev) => majExercice(i, 'corrige', ev.target.value)} /></label>
            </div>
            <div className="boutons-phase">
              <button type="button" className="secondaire petit" onClick={() => setF((x) => ({ ...x, exercices: (x.exercices ?? []).filter((_, j) => j !== i) }))}>Retirer</button>
            </div>
          </fieldset>
        ))}
        <button type="button" className="secondaire" onClick={() => setF((x) => ({ ...x, exercices: [...(x.exercices ?? []), { enonce: '', corrige: '' }] }))}>
          + Ajouter un exercice
        </button>
      </section>

      <section>
        <h3>Sections finales</h3>
        <div className="champs une-colonne">
          {FINALES.map(([cle, label]) => (
            <label key={cle}>
              {label}
              <textarea dir={dir} rows={2} value={f.sectionsFinales[cle]} onChange={(ev) => majFinales(cle, ev.target.value)} />
            </label>
          ))}
        </div>
      </section>

      <div className="actions bas">
        <button type="button" className="secondaire" onClick={onAnnuler}>Annuler</button>
        <button type="submit">Enregistrer dans Mes fiches</button>
      </div>
    </form>
  )
}
