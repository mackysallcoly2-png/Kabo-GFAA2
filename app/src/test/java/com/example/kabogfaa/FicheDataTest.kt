package com.example.kabogfaa

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Test

class FicheDataTest {

    @Test
    fun classe_ecritures_equivalentes() {
        assertEquals("4e", normaliserClasse("4ème"))
        assertEquals("4e", normaliserClasse("4eme"))
        assertEquals("4e", normaliserClasse(" 4 e "))
    }

    @Test
    fun recherche_tolerante_aux_accents_et_alias() {
        assertNotNull(findFiche("maths", "4e", "Théorème de Pythagore"))
        assertNotNull(findFiche("francais", "3eme", "subordonnées complétives"))
        assertNotNull(findFiche("English", "5 ème", "chemin"))
    }

    @Test
    fun recherche_sans_resultat() {
        assertNull(findFiche("Anglais", "5ème", "poésie"))
    }

    @Test
    fun formatage_sans_balises_html() {
        val texte = formatFiche(fichesDatabase.first())
        assertFalse(texte.contains("<br>"))
        assertFalse(texte.contains("|---"))
    }
}
