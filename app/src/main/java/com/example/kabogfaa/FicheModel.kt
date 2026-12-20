package com.example.kabogfaa

// Même structure que web/src/fiches.ts. Les champs facultatifs gardent les anciennes fiches valides.

// 1. STRUCTURE DE L'EN-TÊTE
data class EnTete(
    val discipline: String,
    val domaine: String,
    val sousDomaine: String? = null,
    /** Activité ou titre de la leçon. */
    val activite: String? = null,
    val classe: String,
    val duree: String,
    val effectif: String,
    val semaine: String,
    /** "fr" (défaut), "ar" (affichage de droite à gauche) ou "en". */
    val langue: String = "fr"
)

// 2. STRUCTURE DES ÉLÉMENTS PÉDAGOGIQUES
data class ElementsPedagogiques(
    val competenceDeBase: String,
    val palierDeCompetence: String,
    val objectifApprentissage: String,
    val objectifSeance: String,
    val contenus: String? = null,
    val prerequis: String,
    val materiel: String,
    val documentation: String
)

// 3. STRUCTURE DU DÉROULEMENT (UNE PHASE)
data class PhaseDeroulement(
    val nom: String,
    val duree: String,
    val description: String
)

// 4. STRUCTURE DES SECTIONS FINALES
data class SectionsFinales(
    val remediation: String,
    val prolongement: String,
    val bilan: String
)

// 5. EXERCICE D'ÉVALUATION AVEC SON CORRIGÉ
data class Exercice(
    val enonce: String,
    val corrige: String = ""
)

// 6. STRUCTURE COMPLÈTE DE LA FICHE PÉDAGOGIQUE
data class FichePedagogique(
    val enTete: EnTete,
    val elements: ElementsPedagogiques,
    val deroulement: List<PhaseDeroulement>,
    val sectionsFinales: SectionsFinales,
    /** Identifiant stable (fiches de la base et fiches enregistrées). */
    val id: String? = null,
    /** "base", "ia" ou "perso". */
    val source: String = "base",
    /** Fournisseur d'IA ayant produit la fiche, le cas échéant. */
    val generePar: String? = null,
    /** Date ISO de création (fiches enregistrées). */
    val creeLe: String? = null,
    /** Situation de départ / situation significative. */
    val situationDepart: String? = null,
    /** Synthèse / trace écrite. */
    val synthese: String? = null,
    val exercices: List<Exercice> = emptyList(),
    val vocabulaire: List<String> = emptyList()
) {
    val titre: String get() = enTete.activite?.takeIf { it.isNotBlank() } ?: elements.objectifApprentissage
    val estArabe: Boolean get() = enTete.langue == "ar"
}
