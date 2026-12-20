package com.example.kabogfaa

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Assert.fail
import org.junit.Test
import java.io.File

class FicheDataTest {

    /** Même fichier que celui embarqué dans l'APK (app/src/main/assets/fiches.json). */
    private val base: List<FichePedagogique> by lazy {
        FicheJson.lireListe(File("src/main/assets/fiches.json").readText(Charsets.UTF_8))
            .map { it.copy(id = FicheJson.identifiant(it)) }
    }

    private val referentiel: List<FichePedagogique> by lazy {
        FicheJson.lireReferentiel(File("src/main/assets/referentiel-ceb.json").readText(Charsets.UTF_8))
    }

    @Test
    fun referentiel_ceb_complet() {
        assertEquals(1957, referentiel.size)
        assertEquals(referentiel.size, referentiel.map { it.id }.toSet().size)
        assertTrue(referentiel.all { it.exercices.isNotEmpty() && !it.synthese.isNullOrBlank() })
        assertTrue(rechercherFiches(referentiel, "Langues nationales", "CI").size > 10)
        val f = referentiel.first()
        assertEquals(f, FicheJson.lireListe(FicheJson.ecrireListe(listOf(f))).single())
        assertTrue(formatFiche(f).contains("CORRIGÉS"))
    }

    @Test
    fun classe_ecritures_equivalentes() {
        assertEquals("4e", normaliserClasse("4ème"))
        assertEquals("4e", normaliserClasse("4eme"))
        assertEquals("4e", normaliserClasse(" 4 e "))
        assertEquals("ce1", normaliserClasse("CE 1"))
    }

    @Test
    fun base_complete_du_ci_au_cm2() {
        assertTrue(base.size >= 35)
        NIVEAUX.forEach { n -> assertTrue(n, base.count { it.enTete.classe == n } >= 5) }
        assertEquals(base.size, base.map { it.id }.toSet().size)
    }

    @Test
    fun recherche_tolerante_aux_accents_et_alias() {
        assertNotNull(findFiche(base, "maths", "4e", "Théorème de Pythagore"))
        assertNotNull(findFiche(base, "francais", "3eme", "subordonnées complétives"))
        assertNotNull(findFiche(base, "English", "5 ème", "chemin"))
        assertNotNull(findFiche(base, "maths", "CM1", "fractions"))
        assertNotNull(findFiche(base, "Arabe", "CI", "الباء"))
    }

    @Test
    fun recherche_sans_resultat() {
        assertNull(findFiche(base, "Anglais", "5ème", "poésie"))
    }

    @Test
    fun identifiant_compatible_avec_le_web() {
        val pythagore = findFiche(base, "maths", "4e", "Pythagore")!!
        assertEquals("mathematiques-4eme-n-17", pythagore.id)
    }

    @Test
    fun json_aller_retour_sans_perte() {
        val f = base.first { it.estArabe }
        val relue = FicheJson.lireListe(FicheJson.ecrireListe(listOf(f))).single()
        assertEquals(f, relue)
    }

    @Test
    fun json_illisible_ignore() {
        assertTrue(FicheJson.lireListe("pas du json").isEmpty())
        assertTrue(FicheJson.lireListe("[{\"bidon\":true}]").isEmpty())
    }

    @Test
    fun formatage_sans_balises_html() {
        base.forEach { f ->
            val texte = formatFiche(f)
            assertFalse(texte.contains("<br>"))
            assertFalse(texte.contains("|---"))
            assertFalse(ficheEnTexte(f).contains("**"))
        }
    }

    @Test
    fun reponse_serveur_interpretee() {
        val o = FicheJson.ecrireFiche(base.first())
        val corps = "{\"fiche\":$o,\"fournisseur\":\"claude\"}"
        val fiche = GenerateurApi.lireReponse(200, corps)
        assertEquals("ia", fiche.source)
        assertEquals("Claude", fiche.generePar)
        assertNull(fiche.id)
        try {
            GenerateurApi.lireReponse(429, "{\"erreur\":\"Quota Gemini atteint.\"}")
            fail("une erreur était attendue")
        } catch (e: ErreurGeneration) {
            assertEquals("Quota Gemini atteint.", e.message)
        }
    }

    @Test
    fun adresse_api_normalisee() {
        assertEquals("https://kabo.vercel.app/api/generer", GenerateurApi.adresseApi("kabo.vercel.app/"))
        assertEquals("http://10.0.2.2:5173/api/generer", GenerateurApi.adresseApi("http://10.0.2.2:5173"))
    }
}
