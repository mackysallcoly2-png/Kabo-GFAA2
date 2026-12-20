import { useMemo, useState, type ReactNode } from 'react'
import { rechercherFiches, titreFiche, trierFiches, type FichePedagogique } from '../fiches'

const PAGE = 50

export function CarteFiche({ fiche, onOuvrir }: { fiche: FichePedagogique; onOuvrir: (f: FichePedagogique) => void }) {
  return (
    <button className="carte" onClick={() => onOuvrir(fiche)}>
      <span className="etiquettes">
        <span className="etiquette">{fiche.enTete.classe}</span>
        <span className="etiquette claire">{fiche.enTete.discipline}</span>
        {fiche.enTete.sousDomaine && <span className="etiquette claire" dir="auto">{fiche.enTete.sousDomaine}</span>}
        {fiche.generePar && <span className="etiquette ia">IA · {fiche.generePar}</span>}
      </span>
      <span className="carte-titre" dir="auto">{titreFiche(fiche)}</span>
      <span className="carte-domaine">
        {fiche.enTete.duree} · {fiche.enTete.semaine}
        {fiche.creeLe && ` · enregistrée le ${new Date(fiche.creeLe).toLocaleDateString('fr-FR')}`}
      </span>
    </button>
  )
}

interface Props {
  titre: string
  fiches: FichePedagogique[]
  onOuvrir: (f: FichePedagogique) => void
  vide: ReactNode
  entete?: ReactNode
}

/** Liste filtrable (classe, discipline, thème) utilisée par la bibliothèque et « Mes fiches ». */
export function ListeFiches({ titre, fiches, onOuvrir, vide, entete }: Props) {
  const [classe, setClasse] = useState('')
  const [discipline, setDiscipline] = useState('')
  const [theme, setTheme] = useState('')
  const [nombre, setNombre] = useState(PAGE)
  const [sousDomaine, setSousDomaine] = useState('')

  const classes = useMemo(() => [...new Set(trierFiches(fiches).map((f) => f.enTete.classe))], [fiches])
  const disciplines = useMemo(() => [...new Set(fiches.map((f) => f.enTete.discipline))].sort((a, b) => a.localeCompare(b, 'fr')), [fiches])
  const sousDomaines = useMemo(
    () => (discipline ? [...new Set(fiches.filter((f) => f.enTete.discipline === discipline).map((f) => f.enTete.sousDomaine ?? '').filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fr')) : []),
    [fiches, discipline],
  )
  const resultats = useMemo(
    () => trierFiches(rechercherFiches(discipline, classe, theme, fiches).filter((f) => !sousDomaine || f.enTete.sousDomaine === sousDomaine)),
    [discipline, classe, theme, fiches, sousDomaine],
  )
  const filtre = !!(classe || discipline || theme || sousDomaine)
  const changer = (fn: () => void) => {
    fn()
    setNombre(PAGE)
  }

  return (
    <>
      <div className="recherche">
        <h2>{titre}</h2>
        {entete}
        {fiches.length > 0 && (
          <div className="champs trois">
            <label>
              Classe
              <select value={classe} onChange={(ev) => changer(() => setClasse(ev.target.value))}>
                <option value="">Toutes</option>
                {classes.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <label>
              Discipline
              <select value={discipline} onChange={(ev) => changer(() => { setDiscipline(ev.target.value); setSousDomaine('') })}>
                <option value="">Toutes</option>
                {disciplines.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </label>
            <label>
              Mot du thème
              <input dir="auto" value={theme} onChange={(ev) => changer(() => setTheme(ev.target.value))} placeholder="ex. : fractions, son, paludisme" />
            </label>
            {sousDomaines.length > 1 && (
              <label>
                Sous-domaine
                <select value={sousDomaine} onChange={(ev) => changer(() => setSousDomaine(ev.target.value))}>
                  <option value="">Tous</option>
                  {sousDomaines.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </label>
            )}
          </div>
        )}
        {filtre && (
          <button type="button" className="lien" onClick={() => changer(() => { setClasse(''); setDiscipline(''); setTheme(''); setSousDomaine('') })}>
            Effacer les critères
          </button>
        )}
      </div>

      <section className="resultats">
        {fiches.length === 0 ? (
          vide
        ) : (
          <>
            <h2>
              {resultats.length === 0
                ? 'Aucune fiche trouvée'
                : `${resultats.length} fiche${resultats.length > 1 ? 's' : ''}`}
            </h2>
            {resultats.length === 0 && <p className="vide">Aucune fiche ne correspond à ces critères. Essayez un autre mot ou effacez un critère.</p>}
            <ul className="cartes">
              {resultats.slice(0, nombre).map((f) => (
                <li key={f.id}><CarteFiche fiche={f} onOuvrir={onOuvrir} /></li>
              ))}
            </ul>
            {resultats.length > nombre && (
              <div className="actions bas">
                <button type="button" className="secondaire" onClick={() => setNombre((n) => n + PAGE)}>
                  Afficher {Math.min(PAGE, resultats.length - nombre)} fiches de plus ({resultats.length - nombre} restantes)
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </>
  )
}
