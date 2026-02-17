package com.example.kabogfaa

// 1. STRUCTURE DE L'EN-TÊTE
data class EnTete(
    val discipline: String,
    val domaine: String,
    val sousDomaine: String? = null, // Optionnel
    val classe: String,
    val duree: String,
    val effectif: String,
    val semaine: String
)

// 2. STRUCTURE DES ÉLÉMENTS PÉDAGOGIQUES
data class ElementsPedagogiques(
    val competenceDeBase: String,
    val palierDeCompetence: String,
    val objectifApprentissage: String,
    val objectifSeance: String,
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

// 5. STRUCTURE COMPLÈTE DE LA FICHE PÉDAGOGIQUE
data class FichePedagogique(
    val enTete: EnTete,
    val elements: ElementsPedagogiques,
    val deroulement: List<PhaseDeroulement>,
    val sectionsFinales: SectionsFinales
)
