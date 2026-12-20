package com.example.kabogfaa

import java.text.Normalizer

/** Niveaux de l'élémentaire (CEB). */
val NIVEAUX = listOf("CI", "CP", "CE1", "CE2", "CM1", "CM2")

/** Durée habituelle d'une séance selon l'étape. */
fun dureeParDefaut(niveau: String): String = when (niveau.uppercase()) {
    "CI", "CP" -> "30 minutes"
    "CE1", "CE2" -> "40 minutes"
    else -> "45 minutes"
}

/** Discipline du CEB : même liste que web/src/curriculum.ts. */
data class DisciplineCEB(
    val nom: String,
    val domaine: String,
    val langue: String,
    val niveaux: List<String>,
    val sousDomaines: List<String>
)

private val CE_CM = listOf("CE1", "CE2", "CM1", "CM2")
private const val LC = "Langue et Communication"
private const val ESVS = "Éducation à la Science et à la Vie Sociale (ESVS)"
private const val EPSA = "Éducation Physique, Sportive et Artistique (EPSA)"

/** Disciplines alignées sur le référentiel des guides CEB (2026) et MOHEBS. */
val DISCIPLINES = listOf(
    DisciplineCEB("Français", LC, "fr", NIVEAUX, listOf("Langage", "Expression orale", "Lecture", "Production d'écrits", "Récitation", "Grammaire", "Conjugaison", "Orthographe", "Vocabulaire")),
    DisciplineCEB("Langues nationales", LC, "fr", NIVEAUX, listOf("Wolof", "Pulaar", "Seereer")),
    DisciplineCEB("Mathématiques", "Mathématiques", "fr", NIVEAUX, listOf("Activités numériques", "Activités géométriques", "Activités de mesure", "Résolution de problèmes")),
    DisciplineCEB("Histoire", ESVS, "fr", NIVEAUX, listOf("Histoire du Sénégal", "Histoire de l'Afrique")),
    DisciplineCEB("Géographie", ESVS, "fr", NIVEAUX, listOf("Géographie du Sénégal", "Géographie de l'Afrique")),
    DisciplineCEB("Initiation scientifique et technologique", ESVS, "fr", NIVEAUX, listOf("Sciences de la vie", "Sciences physiques", "Technologie", "Éducation à la santé")),
    DisciplineCEB("Vivre dans son milieu", ESVS, "fr", NIVEAUX, listOf("Environnement", "Éducation au développement durable (EDD)", "Hygiène et santé")),
    DisciplineCEB("Vivre ensemble", ESVS, "fr", NIVEAUX, listOf("Éducation civique", "Éducation à la citoyenneté", "Règles de vie")),
    DisciplineCEB("Éducation physique et sportive", EPSA, "fr", NIVEAUX, listOf("Activités athlétiques", "Jeux collectifs", "Gymnastique", "Jeux traditionnels")),
    DisciplineCEB("Arts plastiques", EPSA, "fr", NIVEAUX, listOf("Dessin", "Peinture", "Modelage", "Collage")),
    DisciplineCEB("Arts scéniques", EPSA, "fr", NIVEAUX, listOf("Théâtre", "Danse", "Conte")),
    DisciplineCEB("Éducation musicale", EPSA, "fr", NIVEAUX, listOf("Chant", "Écoute musicale", "Rythme")),
    DisciplineCEB("Arabe", LC, "ar", NIVEAUX, listOf("التعبير الشفهي", "القراءة", "الكتابة", "القواعد", "التربية الإسلامية")),
    DisciplineCEB("Anglais", LC, "en", CE_CM, listOf("Oral communication", "Reading", "Writing", "Vocabulary"))
)

fun disciplinesDuNiveau(niveau: String): List<DisciplineCEB> =
    DISCIPLINES.filter { niveau.uppercase() in it.niveaux }

/**
 * Normalise une saisie : minuscules, sans accents, espaces réduits.
 * Exemple : "  Mathématiques " -> "mathematiques"
 */
internal fun normaliser(texte: String): String {
    val sansAccents = Normalizer.normalize(texte.trim().lowercase(), Normalizer.Form.NFD)
        .replace(Regex("\\p{Mn}+"), "")
    return sansAccents.replace(Regex("\\s+"), " ")
}

/**
 * Ramène les différentes écritures d'une classe à une forme unique.
 * "4ème", "4eme", "4e", "4 ème" -> "4e" ; "CE 1" -> "ce1"
 */
internal fun normaliserClasse(classe: String): String {
    val c = normaliser(classe).replace(" ", "")
    val niveau = Regex("^(\\d)(eme|e|ieme)?$").find(c)
    return if (niveau != null) "${niveau.groupValues[1]}e" else c
}

/** Alias courants des disciplines (saisie libre de l'enseignant). */
private val aliasDisciplines = mapOf(
    "maths" to "mathematiques",
    "math" to "mathematiques",
    "mathematique" to "mathematiques",
    "english" to "anglais",
    "arabic" to "arabe",
    "eps" to "education physique et sportive",
    "ist" to "initiation scientifique et technologique",
    "sciences" to "initiation scientifique et technologique",
    "ln" to "langues nationales",
    "wolof" to "langues nationales",
    "pulaar" to "langues nationales",
    "seereer" to "langues nationales"
)

internal fun normaliserDiscipline(discipline: String): String {
    val d = normaliser(discipline)
    return aliasDisciplines[d] ?: d
}

/** Mots trop fréquents pour servir à reconnaître un thème. */
private val motsVides = setOf("les", "des", "une", "sur", "par", "pour", "avec", "dans", "aux", "the", "and")

internal fun motsDuTheme(theme: String): List<String> =
    normaliser(theme).split(Regex("[^\\p{L}0-9]+"))
        .filter { it.length > 2 && it !in motsVides }
        .map { if (it.length > 4 && (it.endsWith("s") || it.endsWith("x"))) it.dropLast(1) else it }

/**
 * Recherche tolérante (même logique que rechercherFiches() côté web) :
 * casse, accents, 4e/4ème, alias de discipline, pluriels. Un critère vide ne filtre pas.
 */
fun rechercherFiches(
    base: List<FichePedagogique>,
    discipline: String = "",
    classe: String = "",
    theme: String = ""
): List<FichePedagogique> {
    val d = discipline.takeIf { it.isNotBlank() }?.let { normaliserDiscipline(it) }
    val c = classe.takeIf { it.isNotBlank() }?.let { normaliserClasse(it) }
    val mots = motsDuTheme(theme)
    return base.filter { fiche ->
        val champs = listOfNotNull(
            fiche.elements.objectifApprentissage,
            fiche.elements.objectifSeance,
            fiche.elements.contenus,
            fiche.enTete.domaine,
            fiche.enTete.sousDomaine,
            fiche.enTete.activite
        ).joinToString(" ") { normaliser(it) }
        (d == null || normaliserDiscipline(fiche.enTete.discipline) == d) &&
            (c == null || normaliserClasse(fiche.enTete.classe) == c) &&
            (mots.isEmpty() || mots.any { champs.contains(it) })
    }
}

/** Première fiche correspondante (compatibilité avec l'ancienne recherche). */
fun findFiche(base: List<FichePedagogique>, discipline: String, classe: String, theme: String): FichePedagogique? =
    rechercherFiches(base, discipline, classe, theme).firstOrNull()

/** Tri d'affichage : CI → CM2, puis les autres classes, puis par discipline. */
fun trierFiches(fiches: List<FichePedagogique>): List<FichePedagogique> {
    fun rang(classe: String): Int = NIVEAUX.indexOfFirst { normaliserClasse(it) == normaliserClasse(classe) }.let { if (it < 0) 100 else it }
    return fiches.sortedWith(compareBy<FichePedagogique> { rang(it.enTete.classe) }.thenBy { it.enTete.discipline })
}

/**
 * Met en forme une FichePedagogique en texte lisible sur mobile.
 * Seul le gras (**texte**) est conservé : il est rendu par l'écran d'affichage.
 */
internal fun formatFiche(fiche: FichePedagogique): String {
    val builder = StringBuilder()

    builder.append("**EN-TÊTE**\n")
    builder.append("Classe : ${fiche.enTete.classe}\n")
    builder.append("Discipline : ${fiche.enTete.discipline}\n")
    builder.append("Domaine : ${fiche.enTete.domaine}\n")
    fiche.enTete.sousDomaine?.let { builder.append("Sous-domaine : $it\n") }
    fiche.enTete.activite?.let { builder.append("Activité / Titre : $it\n") }
    builder.append("Durée : ${fiche.enTete.duree}\n")
    builder.append("Effectif : ${fiche.enTete.effectif}\n")
    builder.append("Semaine/Séance : ${fiche.enTete.semaine}\n\n")

    builder.append("**ÉLÉMENTS PÉDAGOGIQUES**\n")
    builder.append("1. **Compétence de base (CB)** : ${fiche.elements.competenceDeBase}\n")
    builder.append("2. **Palier de compétence** : ${fiche.elements.palierDeCompetence}\n")
    builder.append("3. **Objectif d'apprentissage (OA)** : ${fiche.elements.objectifApprentissage}\n")
    builder.append("4. **Objectif de séance (OS)** : ${fiche.elements.objectifSeance}\n")
    fiche.elements.contenus?.let { builder.append("   **Contenus** : $it\n") }
    builder.append("5. **Prérequis** : ${fiche.elements.prerequis}\n")
    builder.append("6. **Moyens**\n")
    builder.append("   – Matériel : ${fiche.elements.materiel}\n")
    builder.append("   – Documentation : ${fiche.elements.documentation}\n\n")

    if (fiche.vocabulaire.isNotEmpty()) builder.append("**Vocabulaire** : ${fiche.vocabulaire.joinToString(", ")}\n\n")
    fiche.situationDepart?.let { builder.append("**SITUATION DE DÉPART**\n$it\n\n") }

    builder.append("**DÉROULEMENT**\n")
    fiche.deroulement.forEachIndexed { index, phase ->
        builder.append("\n**Phase ${index + 1} – ${phase.nom}** (${phase.duree})\n")
        builder.append("${phase.description.replace(Regex("<br\\s*/?>", RegexOption.IGNORE_CASE), "\n")}\n")
    }
    builder.append("\n")

    fiche.synthese?.let { builder.append("**SYNTHÈSE / TRACE ÉCRITE**\n$it\n\n") }
    if (fiche.exercices.isNotEmpty()) {
        builder.append("**EXERCICES D'ÉVALUATION**\n")
        fiche.exercices.forEachIndexed { i, e -> builder.append("${i + 1}. ${e.enonce}\n") }
        builder.append("\n**CORRIGÉS**\n")
        fiche.exercices.forEachIndexed { i, e -> if (e.corrige.isNotBlank()) builder.append("${i + 1}. ${e.corrige}\n") }
        builder.append("\n")
    }

    builder.append("**SECTIONS FINALES**\n")
    builder.append("• **Remédiation** : ${fiche.sectionsFinales.remediation}\n")
    builder.append("• **Prolongement/Devoir** : ${fiche.sectionsFinales.prolongement}\n")
    builder.append("• **Bilan/Observations** : ${fiche.sectionsFinales.bilan}\n")

    return builder.toString()
}

/** Texte brut (sans **) pour le partage vers WhatsApp, e-mail, etc. */
internal fun ficheEnTexte(fiche: FichePedagogique): String =
    "FICHE PÉDAGOGIQUE – ${fiche.titre}\n\n" + formatFiche(fiche).replace("**", "")
