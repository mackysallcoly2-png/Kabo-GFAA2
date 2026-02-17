package com.example.kabogfaa

/**
 * Cherche une fiche dans la base de données et la formate pour l'affichage.
 */
fun findAndFormatFiche(discipline: String, classe: String, theme: String): String {
    val foundFiche = fichesDatabase.find {
        it.enTete.discipline.equals(discipline, ignoreCase = true) &&
        it.enTete.classe.equals(classe, ignoreCase = true) &&
        (it.elements.objectifApprentissage.contains(theme, ignoreCase = true) || 
         it.elements.objectifSeance.contains(theme, ignoreCase = true) || 
         it.enTete.sousDomaine?.contains(theme, ignoreCase = true) == true) // Recherche simplifiée par thème
    }

    return if (foundFiche != null) {
        formatFiche(foundFiche)
    } else {
        "La génération de fiche pour la discipline '$discipline', la classe '$classe' et le thème '$theme' n'est pas encore implémentée."
    }
}

/**
 * Met en forme une FichePedagogique en un String lisible.
 */
private fun formatFiche(fiche: FichePedagogique): String {
    val builder = StringBuilder()

    // En-tête
    builder.append("### FICHE PÉDAGOGIQUE\n\n")
    builder.append("**EN-TÊTE**\n")
    builder.append("DISCIPLINE : ${fiche.enTete.discipline}\n")
    builder.append("DOMAINE : ${fiche.enTete.domaine}\n")
    fiche.enTete.sousDomaine?.let { builder.append("SOUS-DOMAINE : $it\n") }
    builder.append("CLASSE : ${fiche.enTete.classe}\n")
    builder.append("DURÉE : ${fiche.enTete.duree}\n")
    builder.append("EFFECTIF : ${fiche.enTete.effectif}\n")
    builder.append("SEMAINE/SÉANCE : ${fiche.enTete.semaine}\n\n")

    // Éléments Pédagogiques
    builder.append("---\n\n### ÉLÉMENTS PÉDAGOGIQUES\n\n")
    builder.append("1.  **Compétence de Base (CB)** : ${fiche.elements.competenceDeBase}\n")
    builder.append("2.  **Palier de compétence** : ${fiche.elements.palierDeCompetence}\n")
    builder.append("3.  **Objectif d'Apprentissage (OA)** : ${fiche.elements.objectifApprentissage}\n")
    builder.append("4.  **Objectif de Séance (OS)** : ${fiche.elements.objectifSeance}\n")
    builder.append("5.  **Prérequis** : ${fiche.elements.prerequis}\n")
    builder.append("6.  **Moyens** :\n    *   **Matériel** : ${fiche.elements.materiel}\n    *   **Documentation** : ${fiche.elements.documentation}\n\n")

    // Déroulement
    builder.append("---\n\n### DÉROULEMENT\n\n")
    builder.append("| PHASE | DURÉE | ACTIVITÉS : RÔLE DE L'ENSEIGNANT / RÔLE DE L'ÉLÈVE |\n")
    builder.append("|-------|-------|-------------------------------------------------------|\n")
    fiche.deroulement.forEach {
        builder.append("| **${it.nom}** | ${it.duree} | ${it.description.replace("\n", "<br>")} |\n")
    }
    builder.append("\n")

    // Sections Finales
    builder.append("---\n\n### SECTIONS FINALES\n\n")
    builder.append("-   **Remédiation** : ${fiche.sectionsFinales.remediation}\n")
    builder.append("-   **Prolongement/Devoir** : ${fiche.sectionsFinales.prolongement}\n")
    builder.append("-   **Bilan/Observations** : ${fiche.sectionsFinales.bilan}\n")

    return builder.toString()
}
