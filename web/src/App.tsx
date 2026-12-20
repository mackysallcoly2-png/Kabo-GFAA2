import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { fichesDatabase, ficheVide, type FichePedagogique } from './fiches'
import { enregistrerFiche, lireMesFiches, supprimerFiche } from './stockage'
import { bibliothequeComplete, chargerReferentiel } from './bibliotheque'
import { FicheVue } from './composants/FicheVue'
import { FicheEditeur } from './composants/FicheEditeur'
import { Generateur } from './composants/Generateur'
import { ListeFiches } from './composants/ListeFiches'
import { lireRoute, type Route } from './routes'

const aller = (chemin: string) => {
  window.location.hash = chemin
  window.scrollTo(0, 0)
}
const cheminFiche = (f: FichePedagogique) => `#/fiche/${encodeURIComponent(f.id ?? '')}`

export default function App() {
  const [route, setRoute] = useState<Route>(() => lireRoute(window.location.hash))
  const [mesFiches, setMesFiches] = useState<FichePedagogique[]>(() => lireMesFiches())
  const [message, setMessage] = useState('')
  const [erreurEnregistrement, setErreurEnregistrement] = useState('')
  // Référentiel CEB complet, chargé par défaut au démarrage puis disponible hors ligne.
  const [referentiel, setReferentiel] = useState<FichePedagogique[]>([])
  const [versionRef, setVersionRef] = useState('')
  const [etatRef, setEtatRef] = useState<'chargement' | 'ok' | 'erreur'>('chargement')

  const chargerRef = useCallback(() => {
    setEtatRef('chargement')
    chargerReferentiel()
      .then((r) => {
        setReferentiel(r.fiches)
        setVersionRef(r.version)
        setEtatRef('ok')
      })
      .catch(() => setEtatRef('erreur'))
  }, [])

  useEffect(() => {
    let actif = true
    chargerReferentiel()
      .then((r) => {
        if (!actif) return
        setReferentiel(r.fiches)
        setVersionRef(r.version)
        setEtatRef('ok')
      })
      .catch(() => actif && setEtatRef('erreur'))
    return () => {
      actif = false
    }
  }, [])

  const bibliotheque = useMemo(() => bibliothequeComplete(referentiel), [referentiel])

  useEffect(() => {
    const surChangement = () => {
      setRoute(lireRoute(window.location.hash))
      setMessage('')
      setErreurEnregistrement('')
    }
    // Une autre fenêtre de l'application a modifié « Mes fiches ».
    const surStockage = () => setMesFiches(lireMesFiches())
    window.addEventListener('hashchange', surChangement)
    window.addEventListener('storage', surStockage)
    return () => {
      window.removeEventListener('hashchange', surChangement)
      window.removeEventListener('storage', surStockage)
    }
  }, [])

  const enregistrer = useCallback((f: FichePedagogique, messageApres: string): boolean => {
    const sauvee = enregistrerFiche(f)
    if (!sauvee) {
      setErreurEnregistrement("Impossible d'enregistrer sur cet appareil (stockage plein ou désactivé). Téléchargez la fiche en Word pour la conserver.")
      return false
    }
    setMesFiches(lireMesFiches())
    aller(cheminFiche(sauvee))
    // Le message est posé après le changement de page (qui efface les messages).
    setTimeout(() => setMessage(messageApres), 0)
    return true
  }, [])

  const trouver = (id: string) => mesFiches.find((f) => f.id === id) ?? bibliotheque.find((f) => f.id === id)

  const etatBibliotheque =
    etatRef === 'chargement' ? (
      <p className="info" role="status">Chargement du référentiel CEB (environ 2 000 fiches)…</p>
    ) : etatRef === 'erreur' ? (
      <p className="avertissement">
        Le référentiel complet n'a pas pu être chargé (connexion ?). Seules les {fichesDatabase.length} fiches de base sont affichées.{' '}
        <button type="button" className="lien en-ligne" onClick={chargerRef}>Réessayer</button>
      </p>
    ) : null

  let contenu: ReactNode
  switch (route.page) {
    case 'bibliotheque':
      contenu = (
        <ListeFiches
          titre="Bibliothèque de fiches"
          entete={
            <>
              <p className="aide">
                {bibliotheque.length} fiches prêtes à l'emploi, du CI au CM2 : {fichesDatabase.length} fiches rédigées
                {etatRef === 'ok' && ` et ${referentiel.length} fiches du référentiel CEB et MOHEBS (${versionRef})`}.
                Elles fonctionnent sans IA et restent disponibles hors connexion après la première visite.
              </p>
              {etatBibliotheque}
            </>
          }
          fiches={bibliotheque}
          onOuvrir={(f) => aller(cheminFiche(f))}
          vide={<p className="vide">La bibliothèque est vide.</p>}
        />
      )
      break
    case 'mes-fiches':
      contenu = (
        <ListeFiches
          titre="Mes fiches"
          entete={
            <p className="aide">
              Fiches générées, adaptées ou rédigées par vous. Elles sont conservées dans ce navigateur, sur cet appareil :
              téléchargez-les en Word pour les garder ailleurs.
            </p>
          }
          fiches={mesFiches}
          onOuvrir={(f) => aller(cheminFiche(f))}
          vide={
            <div className="vide">
              <p>Vous n'avez pas encore de fiche enregistrée.</p>
              <p><a href="#/">Générer une fiche</a> · <a href="#/bibliotheque">Parcourir la bibliothèque</a> · <a href="#/nouvelle">Rédiger une fiche vierge</a></p>
            </div>
          }
        />
      )
      break
    case 'nouvelle':
      contenu = (
        <FicheEditeur
          initiale={ficheVide()}
          onEnregistrer={(f) => enregistrer(f, 'Fiche enregistrée dans « Mes fiches ».')}
          onAnnuler={() => history.back()}
          erreur={erreurEnregistrement}
        />
      )
      break
    case 'fiche': {
      const fiche = trouver(route.id)
      if (!fiche && etatRef === 'chargement') {
        contenu = <p className="info" role="status">Chargement de la fiche…</p>
      } else if (!fiche) {
        contenu = (
          <p className="alerte">
            Cette fiche n'existe pas ou n'est plus enregistrée sur cet appareil. <a href="#/bibliotheque">Voir la bibliothèque</a>
          </p>
        )
      } else if (route.modifier) {
        contenu = (
          <FicheEditeur
            key={fiche.id}
            initiale={fiche}
            onEnregistrer={(f) => enregistrer(f, 'Modifications enregistrées dans « Mes fiches ».')}
            onAnnuler={() => aller(cheminFiche(fiche))}
            erreur={erreurEnregistrement}
          />
        )
      } else {
        const estPerso = fiche.source !== 'base'
        contenu = (
          <FicheVue
            fiche={fiche}
            message={message || erreurEnregistrement}
            onRetour={() => aller(estPerso ? '#/mes-fiches' : '#/bibliotheque')}
            onModifier={() => aller(`${cheminFiche(fiche)}/modifier`)}
            onSupprimer={
              estPerso
                ? () => {
                    supprimerFiche(fiche.id ?? '')
                    setMesFiches(lireMesFiches())
                    aller('#/mes-fiches')
                  }
                : undefined
            }
          />
        )
      }
      break
    }
    default:
      contenu = (
        <>
          {erreurEnregistrement && <p className="alerte">{erreurEnregistrement}</p>}
          <Generateur
            bibliotheque={bibliotheque}
            onFicheGeneree={(f) => enregistrer(f, 'Fiche générée et enregistrée dans « Mes fiches ». Relisez-la avant utilisation.')}
            onOuvrir={(f) => aller(cheminFiche(f))}
            onNouvelleVierge={() => aller('#/nouvelle')}
          />
        </>
      )
  }

  const onglet = route.page === 'fiche' ? (trouver(route.id)?.source === 'base' ? 'bibliotheque' : 'mes-fiches') : route.page

  return (
    <div className="page">
      <header className="bandeau no-print">
        <div className="drapeau" aria-hidden="true"><span /><span /><span /></div>
        <div>
          <h1>Kabo GFAA</h1>
          <p>Générateur de fiches pédagogiques · Élémentaire CEB · Sénégal</p>
        </div>
      </header>

      <nav className="onglets no-print" aria-label="Navigation principale">
        <a href="#/" aria-current={onglet === 'generer' || onglet === 'nouvelle' ? 'page' : undefined}>Générer</a>
        <a href="#/bibliotheque" aria-current={onglet === 'bibliotheque' ? 'page' : undefined}>Bibliothèque</a>
        <a href="#/mes-fiches" aria-current={onglet === 'mes-fiches' ? 'page' : undefined}>
          Mes fiches{mesFiches.length > 0 && <span className="compteur">{mesFiches.length}</span>}
        </a>
      </nav>

      <main>{contenu}</main>

      <footer className="no-print">Kabo GFAA · {bibliotheque.length} fiches dans la bibliothèque · {mesFiches.length} dans Mes fiches</footer>
    </div>
  )
}
