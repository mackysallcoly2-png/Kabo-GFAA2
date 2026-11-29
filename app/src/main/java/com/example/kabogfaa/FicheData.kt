package com.example.kabogfaa

import java.text.Normalizer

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
 * "4ème", "4eme", "4e", "4 ème", "4è" -> "4e"
 */
internal fun normaliserClasse(classe: String): String {
    val c = normaliser(classe).replace(" ", "")
    val niveau = Regex("^(\\d)(eme|e|ieme|è)?$").find(c)
    return if (niveau != null) "${niveau.groupValues[1]}e" else c
}

/** Alias courants des disciplines (saisie libre de l'enseignant). */
private val aliasDisciplines = mapOf(
    "maths" to "mathematiques",
    "math" to "mathematiques",
    "mathematique" to "mathematiques",
    "francais" to "francais",
    "english" to "anglais"
)

internal fun normaliserDiscipline(discipline: String): String {
    val d = normaliser(discipline)
    return aliasDisciplines[d] ?: d
}

/** Mots trop fréquents pour servir à reconnaître un thème. */
private val motsVides = setOf("les", "des", "une", "sur", "par", "pour", "avec", "dans", "aux", "the", "and")

/**
 * Cherche une fiche dans la base de données.
 * La recherche ignore la casse et les accents, accepte "4e"/"4ème",
 * et compare le thème à l'objectif, au domaine et au sous-domaine.
 */
fun findFiche(discipline: String, classe: String, theme: String): FichePedagogique? {
    val d = normaliserDiscipline(discipline)
    val c = normaliserClasse(classe)
    // Mots significatifs du thème, sans la marque du pluriel ("complétives" -> "completive")
    val motsTheme = normaliser(theme).split(Regex("[^a-z0-9]+"))
        .filter { it.length > 2 && it !in motsVides }
        .map { if (it.length > 4 && (it.endsWith("s") || it.endsWith("x"))) it.dropLast(1) else it }

    return fichesDatabase.find { fiche ->
        val champs = listOfNotNull(
            fiche.elements.objectifApprentissage,
            fiche.elements.objectifSeance,
            fiche.enTete.domaine,
            fiche.enTete.sousDomaine
        ).joinToString(" ") { normaliser(it) }

        normaliserDiscipline(fiche.enTete.discipline) == d &&
            normaliserClasse(fiche.enTete.classe) == c &&
            (motsTheme.isEmpty() || motsTheme.any { champs.contains(it) })
    }
}

/**
 * Cherche une fiche et la formate pour l'affichage.
 */
fun findAndFormatFiche(discipline: String, classe: String, theme: String): String {
    val foundFiche = findFiche(discipline, classe, theme)
    return if (foundFiche != null) {
        formatFiche(foundFiche)
    } else {
        "Aucune fiche trouvée pour la discipline « $discipline », la classe « $classe » " +
            "et le thème « $theme ».\n\nFiches disponibles :\n" +
            fichesDatabase.joinToString("\n") {
                "• ${it.enTete.discipline} ${it.enTete.classe} : ${it.elements.objectifApprentissage}"
            }
    }
}

/**
 * Met en forme une FichePedagogique en texte lisible sur mobile.
 * Seul le gras (**texte**) est conservé : il est rendu par l'écran d'affichage.
 * Les tableaux Markdown et les balises <br> (affichés tels quels par Text) sont supprimés.
 */
internal fun formatFiche(fiche: FichePedagogique): String {
    val builder = StringBuilder()

    // En-tête
    builder.append("**FICHE PÉDAGOGIQUE**\n\n")
    builder.append("**EN-TÊTE**\n")
    builder.append("Discipline : ${fiche.enTete.discipline}\n")
    builder.append("Domaine : ${fiche.enTete.domaine}\n")
    fiche.enTete.sousDomaine?.let { builder.append("Sous-domaine : $it\n") }
    builder.append("Classe : ${fiche.enTete.classe}\n")
    builder.append("Durée : ${fiche.enTete.duree}\n")
    builder.append("Effectif : ${fiche.enTete.effectif}\n")
    builder.append("Semaine/Séance : ${fiche.enTete.semaine}\n\n")

    // Éléments pédagogiques
    builder.append("**ÉLÉMENTS PÉDAGOGIQUES**\n")
    builder.append("1. **Compétence de base (CB)** : ${fiche.elements.competenceDeBase}\n")
    builder.append("2. **Palier de compétence** : ${fiche.elements.palierDeCompetence}\n")
    builder.append("3. **Objectif d'apprentissage (OA)** : ${fiche.elements.objectifApprentissage}\n")
    builder.append("4. **Objectif de séance (OS)** : ${fiche.elements.objectifSeance}\n")
    builder.append("5. **Prérequis** : ${fiche.elements.prerequis}\n")
    builder.append("6. **Moyens**\n")
    builder.append("   – Matériel : ${fiche.elements.materiel}\n")
    builder.append("   – Documentation : ${fiche.elements.documentation}\n\n")

    // Déroulement
    builder.append("**DÉROULEMENT**\n")
    fiche.deroulement.forEachIndexed { index, phase ->
        builder.append("\n**Phase ${index + 1} – ${phase.nom}** (${phase.duree})\n")
        builder.append("${phase.description}\n")
    }
    builder.append("\n")

    // Sections finales
    builder.append("**SECTIONS FINALES**\n")
    builder.append("• **Remédiation** : ${fiche.sectionsFinales.remediation}\n")
    builder.append("• **Prolongement/Devoir** : ${fiche.sectionsFinales.prolongement}\n")
    builder.append("• **Bilan/Observations** : ${fiche.sectionsFinales.bilan}\n")

    return builder.toString()
}
