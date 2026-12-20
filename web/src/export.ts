import { directionFiche, normaliser, titreFiche, type FichePedagogique } from './fiches'

export function echapper(t: string): string {
  return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/** **gras** -> <b>, retours à la ligne -> <br>, le reste échappé. */
function enrichir(t: string): string {
  return echapper(t)
    .split('**')
    .map((m, i) => (i % 2 === 1 ? `<b>${m}</b>` : m))
    .join('')
    .replace(/\n/g, '<br>')
}

/** Nom de fichier sûr : lettres, chiffres, tirets. */
export function nomDeFichier(f: FichePedagogique, extension: string): string {
  const base = normaliser(`fiche ${f.enTete.classe} ${f.enTete.discipline} ${titreFiche(f)}`)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
  return `${base || 'fiche'}.${extension}`
}

/**
 * Document HTML autonome au format A4, lisible par Word (enregistré en .doc)
 * et par n'importe quel navigateur.
 */
export function ficheEnHtml(f: FichePedagogique): string {
  const { enTete: e, elements: el, deroulement, sectionsFinales: sf } = f
  const dir = directionFiche(f)
  const ligne = (label: string, valeur?: string) =>
    valeur ? `<tr><td class="lbl">${echapper(label)}</td><td>${enrichir(valeur)}</td></tr>` : ''

  return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="${e.langue ?? 'fr'}">
<head>
<meta charset="utf-8">
<title>${echapper(titreFiche(f))}</title>
<!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom></w:WordDocument></xml><![endif]-->
<style>
  @page { size: 21cm 29.7cm; margin: 1.8cm 1.6cm; }
  body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; color: #1c2421; }
  h1 { font-size: 15pt; color: #00612d; margin: 0 0 4pt; }
  h2 { font-size: 11.5pt; color: #00612d; text-transform: uppercase; border-bottom: 1.5pt solid #00843d; margin: 14pt 0 6pt; }
  table { width: 100%; border-collapse: collapse; }
  td, th { border: 1pt solid #b9c4bd; padding: 4pt 6pt; vertical-align: top; text-align: ${dir === 'rtl' ? 'right' : 'left'}; }
  th { background: #e6efe8; color: #00612d; }
  td.lbl { width: 32%; font-weight: bold; background: #f3f7f4; }
  .contenu { direction: ${dir}; }
  .sur { font-size: 9pt; text-transform: uppercase; letter-spacing: 1pt; color: #00612d; margin: 0; }
  .pied { margin-top: 16pt; font-size: 8.5pt; color: #5d6964; }
</style>
</head>
<body>
<p class="sur">République du Sénégal · Ministère de l'Éducation nationale · Fiche pédagogique</p>
<h1 dir="${dir}">${echapper(titreFiche(f))}</h1>

<h2>En-tête</h2>
<table class="contenu" dir="${dir}">
${ligne('Classe', e.classe)}
${ligne('Discipline', e.discipline)}
${ligne('Domaine', e.domaine)}
${ligne('Sous-domaine', e.sousDomaine)}
${ligne('Activité / Titre', e.activite)}
${ligne('Durée', e.duree)}
${ligne('Effectif', e.effectif)}
${ligne('Semaine / Séance', e.semaine)}
</table>

<h2>Éléments pédagogiques</h2>
<table class="contenu" dir="${dir}">
${ligne('Compétence de base (CB)', el.competenceDeBase)}
${ligne('Palier de compétence', el.palierDeCompetence)}
${ligne("Objectif d'apprentissage (OA)", el.objectifApprentissage)}
${ligne('Objectif de séance (OS)', el.objectifSeance)}
${ligne('Contenus', el.contenus)}
${ligne('Prérequis', el.prerequis)}
${ligne('Matériel', el.materiel)}
${ligne('Documentation', el.documentation)}
</table>

${f.vocabulaire?.length ? `<h2>Vocabulaire</h2><p dir="${dir}">${echapper(f.vocabulaire.join(' · '))}</p>` : ''}
${f.situationDepart ? `<h2>Situation de départ</h2><p dir="${dir}">${enrichir(f.situationDepart)}</p>` : ''}

<h2>Déroulement</h2>
<table class="contenu" dir="${dir}">
<tr><th style="width:22%">Phase</th><th style="width:10%">Durée</th><th>Activités : enseignant / élèves</th></tr>
${deroulement.map((p) => `<tr><td><b>${echapper(p.nom)}</b></td><td>${echapper(p.duree)}</td><td>${enrichir(p.description)}</td></tr>`).join('\n')}
</table>

${f.synthese ? `<h2>Synthèse / trace écrite</h2><p dir="${dir}">${enrichir(f.synthese)}</p>` : ''}
${f.exercices?.length ? `<h2>Exercices d'évaluation</h2><ol dir="${dir}">${f.exercices.map((x) => `<li>${enrichir(x.enonce)}</li>`).join('')}</ol>
<h2>Corrigés</h2><ol dir="${dir}">${f.exercices.map((x) => `<li>${enrichir(x.corrige ?? '')}</li>`).join('')}</ol>` : ''}

<h2>Sections finales</h2>
<table class="contenu" dir="${dir}">
${ligne('Remédiation', sf.remediation)}
${ligne('Prolongement / Devoir', sf.prolongement)}
${ligne('Bilan / Observations', sf.bilan)}
</table>

<p class="pied">Généré avec Kabo GFAA${f.generePar ? ` (proposition ${echapper(f.generePar)}, à relire par l'enseignant)` : ''}.</p>
</body>
</html>`
}

/** Télécharge la fiche en .doc (ouvert directement par Word, LibreOffice, WPS). */
export function telechargerWord(f: FichePedagogique): void {
  // Le BOM UTF-8 garantit l'affichage correct des accents et de l'arabe dans Word.
  const blob = new Blob(['\ufeff', ficheEnHtml(f)], { type: 'application/msword' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nomDeFichier(f, 'doc')
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
